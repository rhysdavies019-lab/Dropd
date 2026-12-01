import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { stripe, stripeGateway } from "@/lib/stripe";
import { handleStripeEvent } from "@/lib/webhook";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const signature = req.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signature || !secret) return NextResponse.json({ error: "Missing signature" }, { status: 400 });

  const body = await req.text();
  let event;
  try {
    event = stripe().webhooks.constructEvent(body, signature, secret);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    const result = await handleStripeEvent(prisma, stripeGateway, event);
    return NextResponse.json({ received: true, result: result.status });
  } catch (e) {
    console.error("[stripe webhook] processing failed", e);
    // 500 → Stripe retries. Processing is idempotent so a retry is safe.
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }
}
