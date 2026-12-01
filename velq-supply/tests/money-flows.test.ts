import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { answerSkillAttempt, assertCanEnter, createSkillAttempt, EntryError } from "@/lib/entries";
import { createShopCheckout, createTicketCheckout, CartError } from "@/lib/checkout";
import { handleStripeEvent } from "@/lib/webhook";
import { fulfilTicketOrder, logPostalEntry } from "@/lib/fulfilment";
import { enterGiveaway, GiveawayError } from "@/lib/giveaway";
import { listShopProducts, getPublicProduct, liveBrands, under50 } from "@/lib/shop";
import { completedEvent, fakeCheckout, fakePayments, makeCompetition, makeUser, mailer, resetDb } from "./helpers";

beforeEach(resetDb);

/** Creates a PENDING ticket order the way the real flow does (correct skill answer → checkout). */
async function pendingTicketOrder(userId: string, competitionId: string, qty: number) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const competition = await prisma.competition.findUniqueOrThrow({ where: { id: competitionId } });
  const attempt = await createSkillAttempt(prisma, user, competition);
  await answerSkillAttempt(prisma, { attemptId: attempt.id, userId, answer: competition.skillCorrectAnswer });
  const { order } = await createTicketCheckout(prisma, fakeCheckout(), { user, competition, qty, attemptId: attempt.id });
  return order;
}

/** Bypasses pre-checks to simulate many checkouts that all passed before the pool ran out. */
async function rawPendingOrder(userId: string, competitionId: string, qty: number) {
  return prisma.order.create({
    data: { kind: "TICKETS", userId, email: "x@example.com", competitionId, ticketQty: qty, subtotalPence: qty * 249, totalPence: qty * 249 },
  });
}

describe("ticket allocation", () => {
  it("never oversells past the 349 cap, even with concurrent webhooks", async () => {
    const comp = await makeCompetition({ ticketCap: 349, maxPerPerson: 35 });
    const users = await Promise.all(Array.from({ length: 12 }, () => makeUser()));
    // 12 buyers × 30 tickets = 360 requested against 349.
    const orders = await Promise.all(users.map((u) => rawPendingOrder(u.id, comp.id, 30)));
    const payments = fakePayments();
    const results = await Promise.all(orders.map((o) => handleStripeEvent(prisma, payments, completedEvent(o))));

    const tickets = await prisma.ticket.findMany({ where: { competitionId: comp.id } });
    const after = await prisma.competition.findUniqueOrThrow({ where: { id: comp.id } });
    expect(tickets.length).toBeLessThanOrEqual(349);
    expect(after.soldCount).toBe(tickets.length);
    expect(tickets.length).toBe(330); // 11 orders fit, the 12th cannot
    expect(Math.max(...tickets.map((t) => t.number))).toBe(330);
    expect(results.filter((r) => r.status === "refunded")).toHaveLength(1);
    expect(payments.refunds).toHaveLength(1);
  });

  it("never duplicates a ticket number and allocates sequentially", async () => {
    const comp = await makeCompetition();
    const users = await Promise.all(Array.from({ length: 8 }, () => makeUser()));
    const orders = await Promise.all(users.map((u, i) => rawPendingOrder(u.id, comp.id, (i % 5) + 1)));
    await Promise.all(orders.map((o) => handleStripeEvent(prisma, fakePayments(), completedEvent(o))));
    const numbers = (await prisma.ticket.findMany({ where: { competitionId: comp.id } })).map((t) => t.number).sort((a, b) => a - b);
    expect(new Set(numbers).size).toBe(numbers.length);
    expect(numbers).toEqual(Array.from({ length: numbers.length }, (_, i) => i + 1));
  });

  it("refunds automatically when the pool runs out mid-checkout", async () => {
    const comp = await makeCompetition({ ticketCap: 10 });
    const [a, b] = await Promise.all([makeUser(), makeUser()]);
    const o1 = await pendingTicketOrder(a.id, comp.id, 8);
    const o2 = await pendingTicketOrder(b.id, comp.id, 5); // passed checks: 10 left at checkout
    const payments = fakePayments();
    expect((await handleStripeEvent(prisma, payments, completedEvent(o1))).status).toBe("allocated");
    const r2 = await handleStripeEvent(prisma, payments, completedEvent(o2));
    expect(r2.status).toBe("refunded");
    expect(payments.refunds).toEqual([`pi_${o2.id}`]);
    expect((await prisma.order.findUniqueOrThrow({ where: { id: o2.id } })).status).toBe("REFUNDED");
    expect(await prisma.ticket.count({ where: { orderId: o2.id } })).toBe(0);
    expect(mailer.sent.some((m) => m.subject.includes("Refund"))).toBe(true);
  });

  it("enforces 35 per person at checkout and at allocation", async () => {
    const comp = await makeCompetition();
    const user = await makeUser();
    await expect(assertCanEnter(prisma, { user, competition: comp, qty: 36 })).rejects.toThrow(EntryError);
    const o1 = await pendingTicketOrder(user.id, comp.id, 30);
    await handleStripeEvent(prisma, fakePayments(), completedEvent(o1));
    const fresh = await prisma.competition.findUniqueOrThrow({ where: { id: comp.id } });
    await expect(assertCanEnter(prisma, { user, competition: fresh, qty: 6 })).rejects.toThrow(/5 more/);
    // A second order that slipped past checkout is refunded, not allocated.
    const o2 = await rawPendingOrder(user.id, comp.id, 6);
    const payments = fakePayments();
    expect((await handleStripeEvent(prisma, payments, completedEvent(o2))).status).toBe("refunded");
    expect(await prisma.ticket.count({ where: { competitionId: comp.id, userId: user.id } })).toBe(30);
  });

  it("a duplicate webhook changes nothing", async () => {
    const comp = await makeCompetition();
    const user = await makeUser();
    const order = await pendingTicketOrder(user.id, comp.id, 3);
    const event = completedEvent(order, { eventId: "evt_same" });
    const payments = fakePayments();
    expect((await handleStripeEvent(prisma, payments, event)).status).toBe("allocated");
    expect((await handleStripeEvent(prisma, payments, event)).status).toBe("duplicate");
    // A different event id for the same session (Stripe can send both completed + async_succeeded).
    expect((await handleStripeEvent(prisma, payments, completedEvent(order, { eventId: "evt_other" }))).status).toBe("noop");
    // Direct concurrent re-entry into fulfilment also does nothing.
    await Promise.all([1, 2, 3].map(() => fulfilTicketOrder(prisma, payments, { orderId: order.id, paymentIntentId: `pi_${order.id}` })));
    expect(await prisma.ticket.count({ where: { orderId: order.id } })).toBe(3);
    expect((await prisma.competition.findUniqueOrThrow({ where: { id: comp.id } })).soldCount).toBe(3);
    expect(payments.refunds).toHaveLength(0);
    expect(mailer.sent.filter((m) => m.subject.startsWith("Your tickets"))).toHaveLength(1);
  });

  it("allocates nothing on checkout creation — only the webhook allocates", async () => {
    const comp = await makeCompetition();
    const user = await makeUser();
    await pendingTicketOrder(user.id, comp.id, 4);
    expect(await prisma.ticket.count()).toBe(0);
    expect((await prisma.competition.findUniqueOrThrow({ where: { id: comp.id } })).soldCount).toBe(0);
  });
});

describe("skill question and eligibility", () => {
  it("a wrong skill answer cannot pay", async () => {
    const comp = await makeCompetition();
    const user = await makeUser();
    const attempt = await createSkillAttempt(prisma, user, comp);
    const wrong = attempt.options.find((o) => o !== comp.skillCorrectAnswer)!;
    const res = await answerSkillAttempt(prisma, { attemptId: attempt.id, userId: user.id, answer: wrong });
    expect(res.correct).toBe(false);
    const checkout = fakeCheckout();
    await expect(createTicketCheckout(prisma, checkout, { user, competition: comp, qty: 1, attemptId: attempt.id })).rejects.toThrow(/skill question/);
    expect(checkout.sessions).toHaveLength(0);
    expect(await prisma.order.count()).toBe(0);
    // Logged, and a retry is blocked during the cooldown.
    const logged = await prisma.skillAttempt.findUniqueOrThrow({ where: { id: attempt.id } });
    expect(logged.correct).toBe(false);
    expect(logged.chosenAnswer).toBe(wrong);
    await expect(createSkillAttempt(prisma, user, comp)).rejects.toThrow(EntryError);
  });

  it("an unanswered question cannot pay, and an answer cannot be reused", async () => {
    const comp = await makeCompetition();
    const user = await makeUser();
    const attempt = await createSkillAttempt(prisma, user, comp);
    await expect(createTicketCheckout(prisma, fakeCheckout(), { user, competition: comp, qty: 1, attemptId: attempt.id })).rejects.toThrow();
    await answerSkillAttempt(prisma, { attemptId: attempt.id, userId: user.id, answer: comp.skillCorrectAnswer });
    await createTicketCheckout(prisma, fakeCheckout(), { user, competition: comp, qty: 1, attemptId: attempt.id });
    await expect(createTicketCheckout(prisma, fakeCheckout(), { user, competition: comp, qty: 1, attemptId: attempt.id })).rejects.toThrow(/already been used/);
  });

  it("randomises option order per entrant but keeps the same set", async () => {
    const comp = await makeCompetition();
    const users = await Promise.all(Array.from({ length: 10 }, () => makeUser()));
    const orders = await Promise.all(users.map((u) => createSkillAttempt(prisma, u, comp)));
    for (const a of orders) expect([...a.options].sort()).toEqual([...comp.skillOptions].sort());
    expect(new Set(orders.map((a) => a.options.join("|"))).size).toBeGreaterThan(1);
  });

  it("rejects under-18 dates of birth", async () => {
    const comp = await makeCompetition();
    const dob = new Date();
    dob.setUTCFullYear(dob.getUTCFullYear() - 17);
    const kid = await makeUser({ dob });
    await expect(assertCanEnter(prisma, { user: kid, competition: comp, qty: 1 })).rejects.toThrow(/18 or over/);
    const noDob = await makeUser({ dob: null });
    await expect(assertCanEnter(prisma, { user: noDob, competition: comp, qty: 1 })).rejects.toThrow(/date of birth/);
  });

  it("blocks entries to a closed or draft competition", async () => {
    const user = await makeUser();
    const closed = await makeCompetition({ closesAt: new Date(Date.now() - 1000) });
    const draft = await makeCompetition({ status: "DRAFT" });
    await expect(assertCanEnter(prisma, { user, competition: closed, qty: 1 })).rejects.toThrow(/closed/);
    await expect(assertCanEnter(prisma, { user, competition: draft, qty: 1 })).rejects.toThrow(/closed/);
  });
});

describe("spend controls (DCMS code)", () => {
  it("caps credit-card entries at £250 a month — over the cap is refunded", async () => {
    const comp = await makeCompetition({ ticketPricePence: 1000, maxPerPerson: 100, ticketCap: 1000 });
    const user = await makeUser();
    const credit = fakePayments("credit");
    const o1 = await rawPendingOrder(user.id, comp.id, 20);
    await prisma.order.update({ where: { id: o1.id }, data: { totalPence: 20_000, subtotalPence: 20_000 } });
    expect((await handleStripeEvent(prisma, credit, completedEvent({ ...o1, totalPence: 20_000 }))).status).toBe("allocated");
    const o2 = await rawPendingOrder(user.id, comp.id, 6);
    await prisma.order.update({ where: { id: o2.id }, data: { totalPence: 6_000, subtotalPence: 6_000 } });
    expect((await handleStripeEvent(prisma, credit, completedEvent({ ...o2, totalPence: 6_000 }))).status).toBe("refunded");
    // Debit is not subject to the credit-card cap.
    const o3 = await rawPendingOrder(user.id, comp.id, 6);
    await prisma.order.update({ where: { id: o3.id }, data: { totalPence: 6_000, subtotalPence: 6_000 } });
    expect((await handleStripeEvent(prisma, fakePayments("debit"), completedEvent({ ...o3, totalPence: 6_000 }))).status).toBe("allocated");
  });

  it("respects the customer's own monthly spend limit", async () => {
    const comp = await makeCompetition();
    const user = await makeUser({ spendLimitPence: 500 });
    await expect(assertCanEnter(prisma, { user, competition: comp, qty: 3 })).rejects.toThrow(/spend limit/);
    await expect(assertCanEnter(prisma, { user, competition: comp, qty: 2 })).resolves.toBeUndefined();
  });
});

describe("postal entries", () => {
  it("allocates from the same pool with the same per-person cap", async () => {
    const comp = await makeCompetition({ ticketCap: 5 });
    const user = await makeUser();
    const o = await rawPendingOrder(user.id, comp.id, 4);
    await handleStripeEvent(prisma, fakePayments(), completedEvent(o));
    const ok = await logPostalEntry(prisma, { competitionId: comp.id, fullName: "Test Entrant", address: "1 Road", email: user.email, phone: "0770", answer: "vf corporation", receivedAt: new Date(), loggedBy: "admin" });
    expect(ok.number).toBe(5);
    const other = await makeUser();
    const full = await logPostalEntry(prisma, { competitionId: comp.id, fullName: "X", address: "1 Road", email: other.email, phone: "0770", answer: "VF Corporation", receivedAt: new Date(), loggedBy: "admin" });
    expect(full.number).toBeNull();
    expect(full.entry.status).toBe("REJECTED");
    const wrong = await logPostalEntry(prisma, { competitionId: comp.id, fullName: "X", address: "1 Road", email: other.email, phone: "0770", answer: "Nike", receivedAt: new Date(), loggedBy: "admin" });
    expect(wrong.entry.rejectReason).toMatch(/Incorrect/);
  });
});

async function makeProduct(status: "LIVE" | "DRAFT" | "ARCHIVED" | "SOLD", sizes: Record<string, number>, over: { name?: string; brand?: string; pricePence?: number } = {}) {
  const slug = `p-${Math.random().toString(36).slice(2, 8)}`;
  return prisma.product.create({
    data: {
      slug,
      status,
      name: over.name ?? `Product ${slug}`,
      brand: over.brand ?? "adidas / Yeezy",
      pricePence: over.pricePence ?? 3800,
      variants: { create: Object.entries(sizes).map(([size, stock], i) => ({ size, stock, sortOrder: i })) },
    },
    include: { variants: true },
  });
}

describe("shop", () => {
  it("a sold-out size cannot be bought", async () => {
    const p = await makeProduct("LIVE", { "8": 0, "9": 1 });
    const v8 = p.variants.find((v) => v.size === "8")!;
    await expect(createShopCheckout(prisma, fakeCheckout(), { lines: [{ variantId: v8.id, qty: 1 }], user: null })).rejects.toThrow(CartError);
    const v9 = p.variants.find((v) => v.size === "9")!;
    await expect(createShopCheckout(prisma, fakeCheckout(), { lines: [{ variantId: v9.id, qty: 2 }], user: null })).rejects.toThrow(/sold out/);
  });

  it("reduces stock exactly once per paid order", async () => {
    const p = await makeProduct("LIVE", { "9": 3 });
    const v = p.variants[0];
    const { order } = await createShopCheckout(prisma, fakeCheckout(), { lines: [{ variantId: v.id, qty: 2 }], user: null });
    expect((await prisma.productVariant.findUniqueOrThrow({ where: { id: v.id } })).stock).toBe(3); // nothing at checkout
    const event = completedEvent(order);
    await Promise.all([handleStripeEvent(prisma, fakePayments(), event), handleStripeEvent(prisma, fakePayments(), completedEvent(order))]);
    await handleStripeEvent(prisma, fakePayments(), event);
    expect((await prisma.productVariant.findUniqueOrThrow({ where: { id: v.id } })).stock).toBe(1);
    expect(await prisma.stockLog.count({ where: { variantId: v.id } })).toBe(1);
    const paid = await prisma.order.findUniqueOrThrow({ where: { id: order.id } });
    expect(paid.status).toBe("PAID");
    expect(paid.email).toBe("buyer@example.com");
  });

  it("two buyers racing for the last pair: one is paid, one is refunded", async () => {
    const p = await makeProduct("LIVE", { "10": 1 });
    const v = p.variants[0];
    const a = await createShopCheckout(prisma, fakeCheckout(), { lines: [{ variantId: v.id, qty: 1 }], user: null });
    const b = await createShopCheckout(prisma, fakeCheckout(), { lines: [{ variantId: v.id, qty: 1 }], user: null });
    const payments = fakePayments();
    const results = await Promise.all([a.order, b.order].map((o) => handleStripeEvent(prisma, payments, completedEvent(o))));
    expect(results.map((r) => r.status).sort()).toEqual(["paid", "refunded"]);
    expect((await prisma.productVariant.findUniqueOrThrow({ where: { id: v.id } })).stock).toBe(0);
  });

  it("draft products never appear in shop, search, brand collections or product pages", async () => {
    const live = await makeProduct("LIVE", { "9": 2 }, { name: "Yeezy Slide Black", pricePence: 3800 });
    const draft = await makeProduct("DRAFT", { M: 3 }, { name: "MM6 Box Logo Hoodie", brand: "Supreme", pricePence: 3000 });
    const archived = await makeProduct("ARCHIVED", { L: 1 }, { name: "Archived Yeezy Slide", pricePence: 2000 });
    const all = await listShopProducts();
    expect(all.map((p) => p.id)).toEqual([live.id]);
    expect((await listShopProducts({ q: "MM6" })).length).toBe(0);
    expect((await listShopProducts({ q: "Slide" })).map((p) => p.id)).toEqual([live.id]);
    expect((await listShopProducts({ brand: "supreme" })).length).toBe(0);
    expect(await getPublicProduct(draft.slug)).toBeNull();
    expect(await getPublicProduct(archived.slug)).toBeNull();
    expect((await under50()).map((p) => p.id)).toEqual([live.id]);
    expect((await liveBrands()).map((b) => b.slug).sort()).toEqual(["adidas", "yeezy"]);
    await expect(createShopCheckout(prisma, fakeCheckout(), { lines: [{ variantId: draft.variants[0].id, qty: 1 }], user: null })).rejects.toThrow(CartError);
  });
});

describe("free giveaway", () => {
  async function makeGiveaway() {
    return prisma.giveaway.create({
      data: {
        slug: `g-${Math.random().toString(36).slice(2, 6)}`,
        status: "LIVE",
        title: "Free Yeezy Slides",
        headline: "WIN A FREE PAIR OF YEEZY SLIDES",
        prizeName: "Yeezy Slides (black)",
        sizesOffered: ["7", "8", "9"],
        closesAt: new Date(Date.now() + 86400_000),
        drawAt: new Date(Date.now() + 86400_000),
      },
    });
  }
  const base = { name: "Sam Jones", instagram: "@Sam.J", size: "8", ageConfirmed: true, ukResident: true, termsAccepted: true, followed: true, marketingOptIn: false };

  it("creates no order, takes no payment and never touches stock", async () => {
    const g = await makeGiveaway();
    const p = await makeProduct("LIVE", { "8": 2 });
    const checkout = fakeCheckout();
    await enterGiveaway(prisma, { ...base, giveawayId: g.id, email: "sam@example.com" });
    expect(await prisma.giveawayEntry.count()).toBe(1);
    expect(await prisma.order.count()).toBe(0);
    expect(await prisma.ticket.count()).toBe(0);
    expect(checkout.sessions).toHaveLength(0);
    expect((await prisma.productVariant.findFirstOrThrow({ where: { productId: p.id } })).stock).toBe(2);
    expect(await prisma.stockLog.count()).toBe(0);
    expect(mailer.sent.some((m) => m.subject.includes("You're entered"))).toBe(true);
  });

  it("one entry per person, enforced on email AND Instagram handle", async () => {
    const g = await makeGiveaway();
    await enterGiveaway(prisma, { ...base, giveawayId: g.id, email: "sam@example.com" });
    await expect(enterGiveaway(prisma, { ...base, giveawayId: g.id, email: "SAM@example.com ", instagram: "other" })).rejects.toThrow("You are already entered.");
    await expect(enterGiveaway(prisma, { ...base, giveawayId: g.id, email: "new@example.com", instagram: "sam.j" })).rejects.toThrow(GiveawayError);
    expect(await prisma.giveawayEntry.count()).toBe(1);
  });

  it("marketing opt-in is separate: entry works without it and only adds to the list when ticked", async () => {
    const g = await makeGiveaway();
    await enterGiveaway(prisma, { ...base, giveawayId: g.id, email: "a@example.com", instagram: "a1" });
    expect(await prisma.emailSubscriber.count()).toBe(0);
    await enterGiveaway(prisma, { ...base, giveawayId: g.id, email: "b@example.com", instagram: "b1", marketingOptIn: true });
    expect(await prisma.emailSubscriber.count({ where: { list: "GIVEAWAY" } })).toBe(1);
  });

  it("rejects entries without the eligibility ticks", async () => {
    const g = await makeGiveaway();
    await expect(enterGiveaway(prisma, { ...base, giveawayId: g.id, email: "c@example.com", ukResident: false })).rejects.toThrow(/Tick/);
  });
});
