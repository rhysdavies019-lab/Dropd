import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { dateTime, gbp } from "@/lib/format";
import { PageHeader, Empty } from "@/components/ui";
import { AccountNav } from "@/components/AccountNav";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My orders", robots: { index: false } };

const STATUS = { PENDING: "Awaiting payment", PAID: "Paid — packing", DISPATCHED: "Dispatched", REFUNDED: "Refunded", CANCELLED: "Cancelled" } as const;

export default async function MyOrders() {
  const user = await requireUser("/my-orders");
  const orders = await prisma.order.findMany({
    where: { kind: "SHOP", status: { not: "CANCELLED" }, OR: [{ userId: user.id }, { email: user.email }] },
    include: { items: true },
    orderBy: { createdAt: "desc" },
  });
  return (
    <>
      <PageHeader eyebrow={`Signed in as ${user.email}`} title="My orders" />
      <AccountNav active="/my-orders" />
      <section className="wrap max-w-4xl space-y-5 py-10">
        {orders.length === 0 && (
          <Empty title="No orders yet">
            <Link href="/shop" className="btn mt-4">Shop</Link>
          </Empty>
        )}
        {orders.map((o) => (
          <article key={o.id} className="border border-line rounded-2xl">
            <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line p-4">
              <h2 className="text-[26px] leading-none">Order #{o.number}</h2>
              <span className="eyebrow">{STATUS[o.status]}</span>
            </header>
            <div className="space-y-3 p-4 text-[14px]">
              <p className="text-muted">{dateTime(o.createdAt)}</p>
              <ul className="divide-y divide-line">
                {o.items.map((i) => (
                  <li key={i.id} className="flex justify-between gap-4 py-2">
                    <span>{i.productName}{i.size ? ` — ${i.size}` : ""} × {i.quantity}</span>
                    <span>{gbp(i.unitPricePence * i.quantity)}</span>
                  </li>
                ))}
              </ul>
              <p>Delivery {gbp(o.shippingPence)} · <strong>Total {gbp(o.totalPence)}</strong></p>
              {o.trackingNumber && (
                <p>
                  Royal Mail tracking: <a className="font-semibold underline" target="_blank" rel="noopener" href={`https://www.royalmail.com/track-your-item#/tracking-results/${encodeURIComponent(o.trackingNumber)}`}>{o.trackingNumber}</a>
                </p>
              )}
              {o.refundReason && <p>Refund reason: {o.refundReason}</p>}
            </div>
          </article>
        ))}
        <p className="text-[13px] text-muted">Returns: 14 days to cancel a shop order. <Link href="/legal/shop-terms" className="underline">Shop terms &amp; returns</Link></p>
      </section>
    </>
  );
}
