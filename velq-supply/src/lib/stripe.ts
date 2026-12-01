import Stripe from "stripe";

let client: Stripe | null = null;

export function stripe() {
  if (!process.env.STRIPE_SECRET_KEY) throw new Error("STRIPE_SECRET_KEY is not set");
  client ??= new Stripe(process.env.STRIPE_SECRET_KEY, { typescript: true });
  return client;
}

export const stripeConfigured = () => Boolean(process.env.STRIPE_SECRET_KEY && !process.env.STRIPE_SECRET_KEY.includes("dummy"));

/** The bits of Stripe the fulfilment code needs — swapped for a fake in tests. */
export interface PaymentsGateway {
  refund(paymentIntentId: string, idempotencyKey: string): Promise<void>;
  cardFunding(paymentIntentId: string): Promise<string>;
}

export const stripeGateway: PaymentsGateway = {
  async refund(paymentIntentId, idempotencyKey) {
    await stripe().refunds.create({ payment_intent: paymentIntentId }, { idempotencyKey });
  },
  async cardFunding(paymentIntentId) {
    const pi = await stripe().paymentIntents.retrieve(paymentIntentId, { expand: ["latest_charge"] });
    const charge = pi.latest_charge as Stripe.Charge | null;
    return charge?.payment_method_details?.card?.funding ?? "unknown";
  },
};
