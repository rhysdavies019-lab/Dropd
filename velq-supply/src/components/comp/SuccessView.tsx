"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PackReveal } from "./PackReveal";
import { useCart } from "@/components/shop/CartProvider";
import { track } from "@/lib/analytics";
import { drawDateLong, gbp } from "@/lib/format";
import { SITE } from "@/lib/site";

type OrderView = {
  kind: "TICKETS" | "SHOP";
  status: "PENDING" | "PAID" | "DISPATCHED" | "REFUNDED" | "CANCELLED";
  number: number;
  totalPence: number;
  refundReason: string | null;
  tickets: number[];
  competition: { title: string; slug: string; soldCount: number; ticketCap: number; drawAt: string } | null;
  items: { name: string; size: string | null; qty: number; pricePence: number }[];
};

const fmt = (iso: string) => drawDateLong(new Date(iso));

export function SuccessView({ orderId }: { orderId: string }) {
  const [order, setOrder] = useState<OrderView | null>(null);
  const [tries, setTries] = useState(0);
  const { clear } = useCart();
  const tracked = useRef(false);

  useEffect(() => {
    let stop = false;
    const poll = async (n: number) => {
      try {
        const res = await fetch(`/api/orders/${orderId}`, { cache: "no-store" });
        if (res.ok) {
          const data: OrderView = await res.json();
          setOrder(data);
          if (data.status !== "PENDING") return;
        }
      } catch {}
      if (!stop && n < 40) setTimeout(() => { setTries(n + 1); poll(n + 1); }, n < 10 ? 1000 : 2500);
    };
    poll(0);
    return () => { stop = true; };
  }, [orderId]);

  useEffect(() => {
    if (!order || tracked.current || order.status === "PENDING" || order.status === "REFUNDED" || order.status === "CANCELLED") return;
    tracked.current = true;
    if (order.kind === "SHOP") clear();
    try {
      const key = `velq_purchase_${orderId}`;
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {}
    track("Purchase", { value: order.totalPence / 100, currency: "GBP", num_items: order.kind === "TICKETS" ? order.tickets.length : order.items.reduce((s, i) => s + i.qty, 0), content_type: order.kind === "TICKETS" ? "competition" : "product" });
  }, [order, orderId, clear]);

  if (!order || order.status === "PENDING") {
    return (
      <div className="py-10 text-center" role="status" aria-live="polite">
        <p className="font-display text-[40px] leading-none">Confirming your payment…</p>
        <p className="mt-3 text-paper/70">This usually takes a few seconds.{tries > 15 ? " Still waiting on Stripe — you'll get an email as soon as it lands." : ""}</p>
      </div>
    );
  }

  if (order.status === "REFUNDED" || order.status === "CANCELLED") {
    return (
      <div className="py-6">
        <p className="font-display text-[44px] leading-none">{order.status === "REFUNDED" ? "Refunded in full" : "Checkout cancelled"}</p>
        {order.refundReason && <p className="mt-3 text-[16px]">{order.refundReason}</p>}
        <p className="mt-3 text-paper/70">{order.status === "REFUNDED" ? "Your money is on its way back to your card. No entry was made." : "You haven't been charged."}</p>
        <Link href="/" className="btn btn-light mt-6">Back to Velq</Link>
      </div>
    );
  }

  if (order.kind === "TICKETS" && order.competition) {
    const c = order.competition;
    const n = order.tickets.length;
    return (
      <div className="space-y-8">
        <div>
          <p className="eyebrow text-paper/60">Payment confirmed</p>
          <h1 className="mt-2 text-[clamp(2.6rem,9vw,5rem)] leading-[0.9]">You&apos;re in the draw</h1>
        </div>
        <PackReveal numbers={order.tickets} title={c.title} />
        <div className="grid gap-4 border-t border-paper/20 pt-6 sm:grid-cols-2">
          <div>
            <p className="eyebrow text-paper/60">Your odds — real figures</p>
            <p className="mt-2 text-[15px]">
              {n} ticket{n === 1 ? "" : "s"} of {c.soldCount} sold so far ({((n / c.soldCount) * 100).toFixed(1)}%). At sell-out: {n} in {c.ticketCap} ({((n / c.ticketCap) * 100).toFixed(1)}%).
            </p>
          </div>
          <div>
            <p className="eyebrow text-paper/60">Live draw</p>
            <p className="mt-2 text-[15px]">{fmt(c.drawAt)} on Instagram {SITE.instagramHandle}. Nothing is won or lost until then.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/my-tickets" className="btn btn-light">My tickets</Link>
          <a href={SITE.instagramUrl} target="_blank" rel="noopener" className="btn btn-ghost-light">Follow {SITE.instagramHandle}</a>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <p className="eyebrow text-paper/60">Order confirmed</p>
      <h1 className="text-[clamp(2.6rem,9vw,5rem)] leading-[0.9]">Order #{order.number}</h1>
      <ul className="divide-y divide-paper/20 border-y border-paper/20">
        {order.items.map((i) => (
          <li key={i.name + i.size} className="flex justify-between gap-4 py-3 text-[15px]">
            <span>{i.name}{i.size ? ` — ${i.size}` : ""} × {i.qty}</span>
            <span>{gbp(i.pricePence * i.qty)}</span>
          </li>
        ))}
      </ul>
      <p className="font-display text-[28px]">Total {gbp(order.totalPence)}</p>
      <p className="text-paper/75">Confirmation is on its way to your inbox. We&apos;ll email your Royal Mail tracking number when it ships.</p>
      <div className="flex flex-wrap gap-2">
        <Link href="/my-orders" className="btn btn-light">My orders</Link>
        <Link href="/shop" className="btn btn-ghost-light">Keep shopping</Link>
      </div>
    </div>
  );
}
