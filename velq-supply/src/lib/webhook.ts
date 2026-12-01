import type Stripe from "stripe";
import { Prisma } from "@prisma/client";
import type { Db } from "./db";
import type { PaymentsGateway } from "./stripe";
import { cancelExpiredOrder, fulfilShopOrder, fulfilTicketOrder, type FulfilResult } from "./fulfilment";

/**
 * Processes one VERIFIED Stripe event. Idempotent twice over:
 *  1. each event id is recorded once in StripeEvent (replays are skipped), and
 *  2. fulfilment only ever acts on a PENDING order under a row lock.
 */
export async function handleStripeEvent(db: Db, gateway: PaymentsGateway, event: Stripe.Event): Promise<FulfilResult | { status: "duplicate" | "ignored" }> {
  const seen = await db.stripeEvent.findUnique({ where: { id: event.id } });
  if (seen) return { status: "duplicate" };

  let result: FulfilResult | { status: "ignored" } = { status: "ignored" };
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.payment_status !== "paid") break;
      const orderId = session.metadata?.orderId || session.client_reference_id;
      const paymentIntentId = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
      if (!orderId || !paymentIntentId) break;
      const order = await db.order.findUnique({ where: { id: orderId } });
      if (!order) break;
      // Promotion codes change the total — record what was actually paid.
      if (order.status === "PENDING" && typeof session.amount_total === "number" && session.amount_total !== order.totalPence) {
        await db.order.update({ where: { id: order.id }, data: { totalPence: session.amount_total } });
      }
      const at = new Date(event.created * 1000);
      if (order.kind === "TICKETS") {
        result = await fulfilTicketOrder(db, gateway, { orderId, paymentIntentId, at });
      } else {
        const shipping =
          (session as unknown as { collected_information?: { shipping_details?: { name?: string; address?: unknown } } }).collected_information?.shipping_details ??
          (session as unknown as { shipping_details?: { name?: string; address?: unknown } }).shipping_details;
        result = await fulfilShopOrder(db, gateway, {
          orderId,
          paymentIntentId,
          at,
          email: session.customer_details?.email,
          shippingName: shipping?.name ?? session.customer_details?.name,
          shippingAddress: { ...(shipping?.address as object), phone: session.customer_details?.phone ?? null },
        });
      }
      break;
    }
    case "checkout.session.expired": {
      const session = event.data.object as Stripe.Checkout.Session;
      const orderId = session.metadata?.orderId || session.client_reference_id;
      if (orderId) await cancelExpiredOrder(db, orderId);
      break;
    }
  }

  try {
    await db.stripeEvent.create({ data: { id: event.id, type: event.type } });
  } catch (e) {
    if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")) throw e;
  }
  return result;
}
