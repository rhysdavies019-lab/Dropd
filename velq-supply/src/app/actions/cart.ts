"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { CartError, createShopCheckout, stripeCheckoutGateway } from "@/lib/checkout";
import { stripe } from "@/lib/stripe";
import { devCheckoutGateway, devCompletePayment, devPaymentsEnabled } from "@/lib/dev-payments";

export type CartState = { error?: string };

const schema = z.array(z.object({ variantId: z.string().min(1), qty: z.number().int().min(1).max(20) })).min(1).max(30);

export async function checkoutCart(_prev: CartState, formData: FormData): Promise<CartState> {
  let lines;
  try {
    lines = schema.parse(JSON.parse(String(formData.get("lines") || "[]")));
  } catch {
    return { error: "Your bag is empty." };
  }
  const user = await getCurrentUser().catch(() => null);
  let url: string | null;
  try {
    const dev = devPaymentsEnabled();
    const res = await createShopCheckout(prisma, dev ? devCheckoutGateway : stripeCheckoutGateway(stripe()), { lines, user, useCredit: formData.get("credit") === "on" });
    if (dev) {
      if (!res.order.email) await prisma.order.update({ where: { id: res.order.id }, data: { email: user?.email ?? "dev-buyer@example.com" } });
      await devCompletePayment(res.order.id);
    }
    url = res.url;
  } catch (e) {
    if (e instanceof CartError) return { error: e.message };
    throw e;
  }
  if (!url) return { error: "Couldn't start checkout. Try again." };
  redirect(url);
}
