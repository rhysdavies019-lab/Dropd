import type { Metadata } from "next";
import { getSettings } from "@/lib/settings";
import { getCurrentUser } from "@/lib/auth";
import { CartView } from "./CartView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your bag", robots: { index: false } };

export default async function CartPage() {
  const [settings, user] = await Promise.all([getSettings(), getCurrentUser().catch(() => null)]);
  return (
    <section className="wrap py-10 sm:py-14">
      <h1 className="mb-8 text-huge">Your bag</h1>
      <CartView deliveryPence={settings.deliveryPricePence} creditPence={user?.siteCreditPence ?? 0} />
    </section>
  );
}
