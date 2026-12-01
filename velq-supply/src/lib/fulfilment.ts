import type { Order } from "@prisma/client";
import type { Db, Tx } from "./db";
import { AllocationRefusal, allocateNumbers } from "./allocation";
import { awardEntryBadges } from "./badges";
import { maybeRewardReferral } from "./referrals";
import { getSettings } from "./settings";
import { effectiveSpendLimit, monthlyCreditCardSpend, monthlyEntrySpend } from "./spend";
import type { PaymentsGateway } from "./stripe";
import { sendOrderConfirmation, sendPostalTicketConfirmation, sendRefundNotice, sendTicketConfirmation } from "./email/templates";
import { ageOn } from "./format";

async function lockOrder(tx: Tx, orderId: string) {
  const rows = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM "Order" WHERE id = ${orderId} FOR UPDATE`;
  if (!rows[0]) return null;
  return tx.order.findUnique({ where: { id: orderId }, include: { user: true, competition: true, items: true } });
}

/** Refund (idempotent at Stripe), then mark the order refunded and put back any site credit used. */
async function refundOrder(db: Db, gateway: PaymentsGateway, order: Order, paymentIntentId: string, reason: string, what: string) {
  await gateway.refund(paymentIntentId, `refund-${order.id}`);
  const claimed = await db.order.updateMany({
    where: { id: order.id, status: "PENDING" },
    data: { status: "REFUNDED", refundReason: reason, stripePaymentIntentId: paymentIntentId },
  });
  if (claimed.count && order.creditAppliedPence > 0 && order.userId) {
    await db.user.update({ where: { id: order.userId }, data: { siteCreditPence: { increment: order.creditAppliedPence } } });
  }
  if (claimed.count) await sendRefundNotice({ to: order.email, what, reason, totalPence: order.totalPence });
}

export type FulfilResult =
  | { status: "allocated"; numbers: number[] }
  | { status: "paid" }
  | { status: "refunded"; reason: string }
  | { status: "noop" };

/**
 * Called ONLY from the verified Stripe webhook. Safe to call any number of times for the same order:
 * the order row is locked and only a PENDING order is ever fulfilled.
 */
export async function fulfilTicketOrder(db: Db, gateway: PaymentsGateway, p: { orderId: string; paymentIntentId: string; at?: Date }): Promise<FulfilResult> {
  const at = p.at ?? new Date();
  const precheck = await db.order.findUnique({ where: { id: p.orderId } });
  if (!precheck || precheck.status !== "PENDING" || precheck.kind !== "TICKETS") return { status: "noop" };

  let funding = "unknown";
  try {
    funding = await gateway.cardFunding(p.paymentIntentId);
  } catch (e) {
    console.error("[fulfil] could not read card funding", e);
  }

  const outcome = await db.$transaction(
    async (tx) => {
      const order = await lockOrder(tx, p.orderId);
      if (!order || order.status !== "PENDING" || !order.competition || !order.user || !order.ticketQty) return { kind: "noop" as const };
      const settings = await getSettings(tx);

      if (funding === "credit") {
        const creditSpent = await monthlyCreditCardSpend(tx, order.user.id, at);
        if (creditSpent + order.totalPence > settings.creditCardMonthlyCapPence) {
          return { kind: "refund" as const, order, reason: "Credit card entries are capped at £250 a month per customer. Please use a debit card." };
        }
      }
      const limit = effectiveSpendLimit(order.user, settings, at);
      const spent = await monthlyEntrySpend(tx, order.user.id, at);
      if (spent + order.totalPence > limit) {
        return { kind: "refund" as const, order, reason: "This order would take you over your monthly spend limit." };
      }

      try {
        const { numbers, comp } = await allocateNumbers(tx, {
          competitionId: order.competition.id,
          userId: order.user.id,
          qty: order.ticketQty,
          source: "PAID",
          orderId: order.id,
          at,
        });
        await tx.order.update({
          where: { id: order.id },
          data: { status: "PAID", paidAt: at, cardFunding: funding, stripePaymentIntentId: p.paymentIntentId },
        });
        await awardEntryBadges(tx, { userId: order.user.id, competitionLiveAt: comp.liveAt, at });
        await maybeRewardReferral(tx, order.user.id);
        return { kind: "allocated" as const, order, numbers };
      } catch (e) {
        if (e instanceof AllocationRefusal) return { kind: "refund" as const, order, reason: e.reason };
        throw e;
      }
    },
    { isolationLevel: "ReadCommitted", timeout: 20_000 },
  );

  if (outcome.kind === "noop") return { status: "noop" };
  if (outcome.kind === "refund") {
    await refundOrder(db, gateway, outcome.order, p.paymentIntentId, outcome.reason, `${outcome.order.ticketQty} ticket(s) — ${outcome.order.competition!.title}`);
    return { status: "refunded", reason: outcome.reason };
  }
  await sendTicketConfirmation({
    to: outcome.order.email,
    firstName: outcome.order.user!.firstName,
    competition: outcome.order.competition!.title,
    numbers: outcome.numbers,
    drawAt: outcome.order.competition!.drawAt,
    totalPence: outcome.order.totalPence,
  });
  return { status: "allocated", numbers: outcome.numbers };
}

class OutOfStock extends Error {}

/** Shop order: stock is reduced exactly once, only here, only for a PENDING order. Oversold → full refund. */
export async function fulfilShopOrder(
  db: Db,
  gateway: PaymentsGateway,
  p: { orderId: string; paymentIntentId: string; email?: string | null; shippingName?: string | null; shippingAddress?: unknown; at?: Date },
): Promise<FulfilResult> {
  const at = p.at ?? new Date();
  let refundOrderRow: Order | null = null;
  let reason = "";
  try {
    const order = await db.$transaction(
      async (tx) => {
        const o = await lockOrder(tx, p.orderId);
        if (!o || o.status !== "PENDING" || o.kind !== "SHOP") return null;
        refundOrderRow = o;
        for (const item of o.items) {
          if (!item.variantId) continue;
          const rows = await tx.$queryRaw<{ stock: number }[]>`
            UPDATE "ProductVariant" SET stock = stock - ${item.quantity}
            WHERE id = ${item.variantId} AND stock >= ${item.quantity}
            RETURNING stock`;
          if (!rows[0]) throw new OutOfStock(`${item.productName}${item.size ? ` (size ${item.size})` : ""} sold out before your payment completed.`);
          await tx.stockLog.create({
            data: {
              productId: item.productId,
              variantId: item.variantId,
              size: item.size,
              oldStock: rows[0].stock + item.quantity,
              newStock: rows[0].stock,
              reason: `Order #${o.number}`,
              actor: "stripe-webhook",
            },
          });
        }
        const updated = await tx.order.update({
          where: { id: o.id },
          data: {
            status: "PAID",
            paidAt: at,
            stripePaymentIntentId: p.paymentIntentId,
            email: p.email || o.email,
            shippingName: p.shippingName ?? o.shippingName,
            shippingAddress: (p.shippingAddress as object) ?? undefined,
          },
          include: { items: true },
        });
        if (o.userId) await maybeRewardReferral(tx, o.userId);
        return updated;
      },
      { isolationLevel: "ReadCommitted", timeout: 20_000 },
    );
    if (!order) return { status: "noop" };
    await sendOrderConfirmation({
      to: order.email,
      number: order.number,
      items: order.items.map((i) => ({ name: i.productName, size: i.size, qty: i.quantity, pricePence: i.unitPricePence })),
      shippingPence: order.shippingPence,
      totalPence: order.totalPence,
    });
    return { status: "paid" };
  } catch (e) {
    if (e instanceof OutOfStock && refundOrderRow) {
      reason = e.message;
      await refundOrder(db, gateway, refundOrderRow, p.paymentIntentId, reason, `Order #${(refundOrderRow as Order).number}`);
      return { status: "refunded", reason };
    }
    throw e;
  }
}

/** Checkout abandoned/expired: cancel and hand back any reserved site credit. */
export async function cancelExpiredOrder(db: Db, orderId: string) {
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) return;
  const claimed = await db.order.updateMany({ where: { id: orderId, status: "PENDING" }, data: { status: "CANCELLED" } });
  if (claimed.count && order.creditAppliedPence > 0 && order.userId) {
    await db.user.update({ where: { id: order.userId }, data: { siteCreditPence: { increment: order.creditAppliedPence } } });
  }
}

/** Referral reward: one free entry, still behind a correct skill answer. */
export async function allocateRewardTicket(db: Db, p: { userId: string; competitionId: string; attemptId: string; at?: Date }) {
  const at = p.at ?? new Date();
  const res = await db.$transaction(async (tx) => {
    const attempt = await tx.skillAttempt.findUnique({ where: { id: p.attemptId } });
    if (!attempt || attempt.userId !== p.userId || attempt.competitionId !== p.competitionId || attempt.correct !== true) {
      throw new AllocationRefusal("A correct skill answer is needed for every entry.");
    }
    const used = await tx.ticket.count({ where: { userId: p.userId, competitionId: p.competitionId, source: "REWARD", createdAt: { gte: attempt.answeredAt ?? at } } });
    if (used) throw new AllocationRefusal("That answer has already been used for an entry.");
    const spent = await tx.user.updateMany({ where: { id: p.userId, freeEntryCredits: { gte: 1 } }, data: { freeEntryCredits: { decrement: 1 } } });
    if (!spent.count) throw new AllocationRefusal("You don't have any free entries left.");
    const { numbers, comp } = await allocateNumbers(tx, { competitionId: p.competitionId, userId: p.userId, qty: 1, source: "REWARD", at });
    await awardEntryBadges(tx, { userId: p.userId, competitionLiveAt: comp.liveAt, at });
    return numbers;
  });
  const [user, comp] = await Promise.all([db.user.findUnique({ where: { id: p.userId } }), db.competition.findUnique({ where: { id: p.competitionId } })]);
  if (user && comp) await sendTicketConfirmation({ to: user.email, firstName: user.firstName, competition: comp.title, numbers: res, drawAt: comp.drawAt, totalPence: 0, free: true });
  return res;
}

/** Admin logs a postcard. Same pool, same odds, same per-person cap. */
export async function logPostalEntry(
  db: Db,
  p: { competitionId: string; fullName: string; address: string; email: string; phone: string; answer: string; receivedAt: Date; loggedBy: string; notes?: string },
) {
  const comp = await db.competition.findUniqueOrThrow({ where: { id: p.competitionId } });
  const user = await db.user.findUnique({ where: { email: p.email.trim().toLowerCase() } });
  const correct = p.answer.trim().toLowerCase() === comp.skillCorrectAnswer.trim().toLowerCase();

  let rejectReason: string | null = null;
  if (!["LIVE", "CLOSED"].includes(comp.status)) rejectReason = "Competition is not open for entries.";
  else if (p.receivedAt >= comp.closesAt) rejectReason = "Arrived after the competition closed.";
  else if (!correct) rejectReason = "Incorrect skill answer.";
  else if (!user) rejectReason = "No registered account with this email.";
  else if (!user.dob || ageOn(user.dob, p.receivedAt) < 18) rejectReason = "Account is not verified as 18+ (date of birth missing or under 18).";

  const base = {
    competitionId: comp.id,
    userId: user?.id ?? null,
    fullName: p.fullName,
    address: p.address,
    email: p.email.trim().toLowerCase(),
    phone: p.phone,
    answer: p.answer,
    correct,
    receivedAt: p.receivedAt,
    loggedBy: p.loggedBy,
    notes: p.notes,
  };

  if (rejectReason) {
    return { entry: await db.postalEntry.create({ data: { ...base, status: "REJECTED", rejectReason } }), number: null };
  }
  try {
    const result = await db.$transaction(async (tx) => {
      const entry = await tx.postalEntry.create({ data: { ...base, status: "ACCEPTED" } });
      // Status may already be CLOSED when a postcard that arrived in time is logged — allow that.
      const locked = await tx.$queryRaw<{ status: string }[]>`SELECT status::text AS status FROM "Competition" WHERE id = ${comp.id} FOR UPDATE`;
      if (locked[0]?.status === "CLOSED") await tx.competition.update({ where: { id: comp.id }, data: { status: "LIVE" } });
      try {
        const { numbers } = await allocateNumbers(tx, { competitionId: comp.id, userId: user!.id, qty: 1, source: "POSTAL", postalEntryId: entry.id, at: p.receivedAt });
        await awardEntryBadges(tx, { userId: user!.id, competitionLiveAt: comp.liveAt, at: p.receivedAt });
        return { entry, number: numbers[0] };
      } finally {
        if (locked[0]?.status === "CLOSED") await tx.competition.update({ where: { id: comp.id }, data: { status: "CLOSED" } });
      }
    });
    await sendPostalTicketConfirmation({ to: base.email, competition: comp.title, number: result.number, drawAt: comp.drawAt });
    return result;
  } catch (e) {
    if (e instanceof AllocationRefusal) {
      return { entry: await db.postalEntry.create({ data: { ...base, status: "REJECTED", rejectReason: e.reason } }), number: null };
    }
    throw e;
  }
}
