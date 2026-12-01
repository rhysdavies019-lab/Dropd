import "server-only";
import type Stripe from "stripe";
import { prisma } from "./db";
import { handleStripeEvent } from "./webhook";
import type { CheckoutGateway } from "./checkout";

/**
 * LOCAL DEVELOPMENT ONLY — when no real Stripe key is set, checkout "pays" instantly by
 * feeding a fake completed event through the real webhook handler. Never active in production.
 */
export const devPaymentsEnabled = () =>
  process.env.NODE_ENV !== "production" && (!process.env.STRIPE_SECRET_KEY || process.env.STRIPE_SECRET_KEY.includes("dummy"));

export const devCheckoutGateway: CheckoutGateway = {
  async createSession(params) {
    const id = `cs_dev_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    return { id, url: params.success_url ?? null };
  },
  async createCoupon() {
    return "coupon_dev";
  },
};

export async function devCompletePayment(orderId: string) {
  const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
  const event = {
    id: `evt_dev_${orderId}`,
    type: "checkout.session.completed",
    created: Math.floor(Date.now() / 1000),
    data: {
      object: {
        id: order.stripeSessionId,
        payment_status: "paid",
        payment_intent: `pi_dev_${orderId}`,
        client_reference_id: orderId,
        metadata: { orderId, kind: order.kind },
        amount_total: order.totalPence,
        customer_details: { email: order.email || "dev-buyer@example.com", name: "Dev Buyer", phone: null },
        collected_information: { shipping_details: { name: "Dev Buyer", address: { line1: "1 Dev Street", city: "Chepstow", postal_code: "NP16 5AA", country: "GB" } } },
      },
    },
  } as unknown as Stripe.Event;
  return handleStripeEvent(prisma, { async refund() {}, async cardFunding() { return "debit"; } }, event);
}
