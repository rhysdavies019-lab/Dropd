"use client";
import Image from "next/image";
import Link from "next/link";
import { useActionState } from "react";
import { useCart } from "@/components/shop/CartProvider";
import { checkoutCart, type CartState } from "@/app/actions/cart";
import { track } from "@/lib/analytics";
import { gbp } from "@/lib/format";

export function CartView({ deliveryPence, creditPence }: { deliveryPence: number; creditPence: number }) {
  const { lines, setQty, remove, subtotal, count, ready } = useCart();
  const [state, action, pending] = useActionState<CartState, FormData>(checkoutCart, {});
  if (!ready) return <p className="py-10 text-muted">Loading your bag…</p>;
  if (!lines.length) {
    return (
      <div className="border border-line p-10 text-center rounded-2xl">
        <p className="font-display text-[40px] leading-none">Your bag is empty</p>
        <Link href="/shop" className="btn mt-6">Shop</Link>
      </div>
    );
  }
  return (
    <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
      <ul className="divide-y-2 divide-line border-y border-line">
        {lines.map((l) => (
          <li key={l.variantId} className="flex gap-4 py-4">
            <Link href={`/products/${l.slug}`} className="relative h-28 w-24 shrink-0 border border-line bg-surface rounded-xl">
              {l.image && <Image src={l.image} alt={l.name} fill sizes="96px" className="object-cover" />}
            </Link>
            <div className="flex min-w-0 flex-1 flex-col justify-between">
              <div>
                <p className="eyebrow text-muted">{l.brand}</p>
                <Link href={`/products/${l.slug}`} className="block text-[15px] font-semibold leading-snug">{l.name}</Link>
                <p className="text-[13px] text-muted">Size {l.size}</p>
              </div>
              <div className="flex items-center justify-between gap-3">
                {l.maxQty > 1 ? (
                  <div className="flex border border-line rounded-2xl">
                    <button type="button" className="w-9" onClick={() => setQty(l.variantId, l.qty - 1)} aria-label="One fewer">−</button>
                    <span className="tabular flex w-8 items-center justify-center text-[14px] font-bold">{l.qty}</span>
                    <button type="button" className="w-9" onClick={() => setQty(l.variantId, l.qty + 1)} aria-label="One more">+</button>
                  </div>
                ) : (
                  <span className="text-[13px] text-muted">One-off · qty 1</span>
                )}
                <button type="button" onClick={() => remove(l.variantId)} className="text-[13px] underline">Remove</button>
              </div>
            </div>
            <p className="font-display text-[22px]">{gbp(l.pricePence * l.qty)}</p>
          </li>
        ))}
      </ul>
      <form action={action} className="h-fit space-y-4 border border-line p-6 rounded-2xl" onSubmit={() => track("InitiateCheckout", { value: subtotal / 100, currency: "GBP", num_items: count })}>
        <input type="hidden" name="lines" value={JSON.stringify(lines.map((l) => ({ variantId: l.variantId, qty: l.qty })))} />
        <h2 className="text-[32px]">Summary</h2>
        <dl className="space-y-2 text-[15px]">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{gbp(subtotal)}</dd></div>
          <div className="flex justify-between"><dt>Royal Mail Tracked</dt><dd>{gbp(deliveryPence)}</dd></div>
          <div className="flex justify-between border-t border-line pt-2 font-display text-[26px]"><dt>Total</dt><dd>{gbp(subtotal + deliveryPence)}</dd></div>
        </dl>
        {creditPence > 0 && (
          <label className="check text-[14px]"><input type="checkbox" name="credit" /> <span>Use my site credit ({gbp(creditPence)})</span></label>
        )}
        {state.error && <p role="alert" className="border border-line bg-raised p-3 text-[14px] font-semibold rounded-2xl">{state.error}</p>}
        <button className="btn w-full" disabled={pending}>{pending ? "Starting checkout…" : "Checkout securely"}</button>
        <p className="text-[12px] text-muted">Card, Apple Pay and Google Pay via Stripe. UK delivery only. Prices are final — not VAT-registered. Discount codes can be added at checkout.</p>
      </form>
    </div>
  );
}
