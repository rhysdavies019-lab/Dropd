import type Stripe from "stripe";
import { prisma } from "@/lib/db";
import { MemoryMailer, setMailer } from "@/lib/email";
import type { PaymentsGateway } from "@/lib/stripe";
import type { CheckoutGateway } from "@/lib/checkout";

export const mailer = new MemoryMailer();
setMailer(mailer);

export async function resetDb() {
  const tables = await prisma.$queryRaw<{ tablename: string }[]>`SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename NOT LIKE '_prisma%'`;
  await prisma.$executeRawUnsafe(`TRUNCATE ${tables.map((t) => `"${t.tablename}"`).join(", ")} RESTART IDENTITY CASCADE`);
  await prisma.setting.create({ data: { id: 1, liveDrawAt: new Date(Date.now() + 5 * 86400_000), defaultSpendLimitPence: 100_000 } });
  mailer.sent = [];
}

let n = 0;
export async function makeUser(over: Partial<Parameters<typeof prisma.user.create>[0]["data"]> = {}) {
  n++;
  return prisma.user.create({
    data: {
      id: `user-${n}-${Math.random().toString(36).slice(2, 8)}`,
      email: `user${n}-${Math.random().toString(36).slice(2, 6)}@example.com`,
      firstName: "Test",
      lastName: "Entrant",
      phone: `07700900${String(n).padStart(3, "0")}`,
      dob: new Date("1995-05-05"),
      referralCode: `R${n}${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
      ...over,
    },
  });
}

export async function makeCompetition(over: Partial<Parameters<typeof prisma.competition.create>[0]["data"]> = {}) {
  return prisma.competition.create({
    data: {
      slug: `comp-${Math.random().toString(36).slice(2, 8)}`,
      status: "LIVE",
      title: "Test Jacket",
      headline: "WIN A TEST JACKET",
      prizeName: "Test Jacket",
      ticketPricePence: 249,
      ticketCap: 349,
      maxPerPerson: 35,
      cashAlternativePence: 40000,
      closesAt: new Date(Date.now() + 3 * 86400_000),
      drawAt: new Date(Date.now() + 3 * 86400_000),
      liveAt: new Date(),
      skillQuestion: "Which company owns The North Face?",
      skillOptions: ["VF Corporation", "Nike", "Adidas", "Puma"],
      skillCorrectAnswer: "VF Corporation",
      ...over,
    },
  });
}

export function fakePayments(funding = "debit") {
  const refunds: string[] = [];
  const gateway: PaymentsGateway & { refunds: string[] } = {
    refunds,
    async refund(pi) {
      refunds.push(pi);
    },
    async cardFunding() {
      return funding;
    },
  };
  return gateway;
}

export function fakeCheckout() {
  const sessions: Stripe.Checkout.SessionCreateParams[] = [];
  let i = 0;
  const gateway: CheckoutGateway & { sessions: typeof sessions } = {
    sessions,
    async createSession(params) {
      sessions.push(params);
      i++;
      return { id: `cs_test_${i}_${Math.random().toString(36).slice(2, 8)}`, url: `https://checkout.stripe.test/${i}` };
    },
    async createCoupon() {
      return "coupon_test";
    },
  };
  return gateway;
}

/** A verified checkout.session.completed event for an order. */
export function completedEvent(order: { id: string; totalPence: number; kind: string }, opts: { eventId?: string; pi?: string } = {}): Stripe.Event {
  return {
    id: opts.eventId ?? `evt_${Math.random().toString(36).slice(2, 12)}`,
    object: "event",
    type: "checkout.session.completed",
    created: Math.floor(Date.now() / 1000),
    data: {
      object: {
        id: `cs_${order.id}`,
        object: "checkout.session",
        payment_status: "paid",
        payment_intent: opts.pi ?? `pi_${order.id}`,
        client_reference_id: order.id,
        metadata: { orderId: order.id, kind: order.kind },
        amount_total: order.totalPence,
        customer_details: { email: "buyer@example.com", name: "Buyer Test", phone: "07700900000" },
        collected_information: { shipping_details: { name: "Buyer Test", address: { line1: "1 Test St", city: "Chepstow", postal_code: "NP16 5AA", country: "GB" } } },
      },
    },
  } as unknown as Stripe.Event;
}
