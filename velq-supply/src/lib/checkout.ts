import type Stripe from "stripe";
import type { Competition, User } from "@prisma/client";
import type { Db } from "./db";
import { assertCanEnter, EntryError } from "./entries";
import { getSettings } from "./settings";
import { absoluteUrl } from "./site";

export const MIN_STRIPE_CHARGE = 30; // pence

/** Minimal Stripe surface used to create sessions — lets tests run without the network. */
export interface CheckoutGateway {
  createSession(params: Stripe.Checkout.SessionCreateParams): Promise<{ id: string; url: string | null }>;
  createCoupon(amountOffPence: number): Promise<string>;
}

export function stripeCheckoutGateway(stripe: Stripe): CheckoutGateway {
  return {
    async createSession(params) {
      const s = await stripe.checkout.sessions.create(params);
      return { id: s.id, url: s.url };
    },
    async createCoupon(amountOff) {
      const c = await stripe.coupons.create({ amount_off: amountOff, currency: "gbp", duration: "once", max_redemptions: 1, name: "Velq site credit" });
      return c.id;
    },
  };
}

async function reserveCredit(db: Db, user: User | null, subtotal: number, use: boolean) {
  if (!use || !user || user.siteCreditPence <= 0) return 0;
  const credit = Math.min(user.siteCreditPence, Math.max(0, subtotal - MIN_STRIPE_CHARGE));
  if (credit <= 0) return 0;
  const res = await db.user.updateMany({ where: { id: user.id, siteCreditPence: { gte: credit } }, data: { siteCreditPence: { decrement: credit } } });
  return res.count ? credit : 0;
}

function sessionExpiry(closesAt?: Date) {
  const now = Date.now();
  const min = now + 31 * 60_000;
  const preferred = now + 60 * 60_000;
  const target = closesAt ? Math.min(preferred, closesAt.getTime()) : preferred;
  return Math.floor(Math.max(min, target) / 1000);
}

/** Creates a PENDING ticket order + Stripe Checkout. Requires a correct, unused skill attempt. Allocates nothing. */
export async function createTicketCheckout(
  db: Db,
  gateway: CheckoutGateway,
  p: { user: User; competition: Competition; qty: number; attemptId: string; useCredit?: boolean },
) {
  const attempt = await db.skillAttempt.findUnique({ where: { id: p.attemptId } });
  if (!attempt || attempt.userId !== p.user.id || attempt.competitionId !== p.competition.id || attempt.correct !== true) {
    throw new EntryError("skill", "Answer the skill question correctly before paying.");
  }
  const used = await db.order.count({ where: { skillAttemptId: attempt.id } });
  if (used) throw new EntryError("attempt-used", "That answer has already been used. Start a new entry.");
  await assertCanEnter(db, { user: p.user, competition: p.competition, qty: p.qty });

  const subtotal = p.qty * p.competition.ticketPricePence;
  const credit = await reserveCredit(db, p.user, subtotal, Boolean(p.useCredit));
  const order = await db.order.create({
    data: {
      kind: "TICKETS",
      userId: p.user.id,
      email: p.user.email,
      competitionId: p.competition.id,
      ticketQty: p.qty,
      skillAttemptId: attempt.id,
      subtotalPence: subtotal,
      creditAppliedPence: credit,
      totalPence: subtotal - credit,
    },
  });
  try {
    const params: Stripe.Checkout.SessionCreateParams = {
      mode: "payment",
      customer_email: p.user.email,
      client_reference_id: order.id,
      metadata: { orderId: order.id, kind: "TICKETS" },
      payment_intent_data: { metadata: { orderId: order.id, kind: "TICKETS" } },
      line_items: [
        {
          quantity: p.qty,
          price_data: {
            currency: "gbp",
            unit_amount: p.competition.ticketPricePence,
            product_data: { name: `Ticket — ${p.competition.title}`, description: `Prize competition. Draw ${p.competition.drawAt.toISOString().slice(0, 10)}.` },
          },
        },
      ],
      expires_at: sessionExpiry(p.competition.closesAt),
      success_url: absoluteUrl(`/checkout/success?order=${order.id}`),
      cancel_url: absoluteUrl(`/competitions/${p.competition.slug}`),
    };
    if (credit > 0) params.discounts = [{ coupon: await gateway.createCoupon(credit) }];
    else params.allow_promotion_codes = true;
    const session = await gateway.createSession(params);
    await db.order.update({ where: { id: order.id }, data: { stripeSessionId: session.id } });
    return { order, url: session.url };
  } catch (e) {
    await db.order.update({ where: { id: order.id }, data: { status: "CANCELLED" } });
    if (credit) await db.user.update({ where: { id: p.user.id }, data: { siteCreditPence: { increment: credit } } });
    throw e;
  }
}

export class CartError extends Error {}

/** Creates a PENDING shop order + Stripe Checkout. Validates live status and stock; reduces nothing. */
export async function createShopCheckout(
  db: Db,
  gateway: CheckoutGateway,
  p: { lines: { variantId: string; qty: number }[]; user: User | null; useCredit?: boolean },
) {
  if (!p.lines.length) throw new CartError("Your bag is empty.");
  const settings = await getSettings(db);
  const variants = await db.productVariant.findMany({ where: { id: { in: p.lines.map((l) => l.variantId) } }, include: { product: true } });
  const items = p.lines.map((line) => {
    const v = variants.find((x) => x.id === line.variantId);
    if (!v || v.product.status !== "LIVE") throw new CartError("Something in your bag is no longer available.");
    if (!Number.isInteger(line.qty) || line.qty < 1) throw new CartError("Invalid quantity.");
    if (v.stock < line.qty) throw new CartError(`${v.product.name} — size ${v.size} is sold out.`);
    return { v, qty: line.qty };
  });
  const unit = (v: (typeof items)[number]["v"]) => v.pricePence ?? v.product.pricePence;
  const subtotal = items.reduce((s, i) => s + unit(i.v) * i.qty, 0);
  const credit = await reserveCredit(db, p.user, subtotal, Boolean(p.useCredit));
  const shipping = settings.deliveryPricePence;
  const order = await db.order.create({
    data: {
      kind: "SHOP",
      userId: p.user?.id,
      email: p.user?.email ?? "",
      subtotalPence: subtotal,
      shippingPence: shipping,
      creditAppliedPence: credit,
      totalPence: subtotal + shipping - credit,
      items: {
        create: items.map((i) => ({
          productId: i.v.productId,
          variantId: i.v.id,
          productName: i.v.product.name,
          size: i.v.size,
          unitPricePence: unit(i.v),
          quantity: i.qty,
        })),
      },
    },
  });
  try {
    const params: Stripe.Checkout.SessionCreateParams = {
      mode: "payment",
      client_reference_id: order.id,
      metadata: { orderId: order.id, kind: "SHOP" },
      payment_intent_data: { metadata: { orderId: order.id, kind: "SHOP" } },
      ...(p.user ? { customer_email: p.user.email } : {}),
      line_items: items.map((i) => ({
        quantity: i.qty,
        price_data: {
          currency: "gbp",
          unit_amount: unit(i.v),
          product_data: { name: `${i.v.product.name}${i.v.size && i.v.size !== "One size" ? ` — ${i.v.size}` : ""}` },
        },
      })),
      shipping_address_collection: { allowed_countries: ["GB"] },
      shipping_options: [
        {
          shipping_rate_data: {
            display_name: "Royal Mail Tracked",
            type: "fixed_amount",
            fixed_amount: { amount: shipping, currency: "gbp" },
          },
        },
      ],
      phone_number_collection: { enabled: true },
      expires_at: sessionExpiry(),
      success_url: absoluteUrl(`/checkout/success?order=${order.id}`),
      cancel_url: absoluteUrl("/cart"),
    };
    if (credit > 0) params.discounts = [{ coupon: await gateway.createCoupon(credit) }];
    else params.allow_promotion_codes = true;
    const session = await gateway.createSession(params);
    await db.order.update({ where: { id: order.id }, data: { stripeSessionId: session.id } });
    return { order, url: session.url };
  } catch (e) {
    await db.order.update({ where: { id: order.id }, data: { status: "CANCELLED" } });
    if (credit && p.user) await db.user.update({ where: { id: p.user.id }, data: { siteCreditPence: { increment: credit } } });
    throw e;
  }
}
