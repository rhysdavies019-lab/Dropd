"use client";
import { useState } from "react";
import Link from "next/link";
import { useCart } from "./CartProvider";
import { track } from "@/lib/analytics";
import { gbp } from "@/lib/format";
import { cn } from "@/lib/cn";

type Variant = { id: string; size: string; stock: number; pricePence: number | null };

export function AddToCart({ product, variants }: { product: { id: string; slug: string; name: string; brand: string; pricePence: number; image?: string }; variants: Variant[] }) {
  const { add } = useCart();
  const inStock = variants.filter((v) => v.stock > 0);
  const [selected, setSelected] = useState<string | null>(inStock.length === 1 ? inStock[0].id : null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const v = variants.find((x) => x.id === selected);
  const price = v?.pricePence ?? product.pricePence;
  const maxQty = v ? v.stock : 1;

  if (!inStock.length) return null;
  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="label mb-2">Size</legend>
        <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-5">
          {variants.map((x) => (
            <button
              key={x.id}
              type="button"
              disabled={x.stock <= 0}
              onClick={() => { setSelected(x.id); setQty(1); setAdded(false); }}
              aria-pressed={selected === x.id}
              aria-label={`Size ${x.size}${x.stock <= 0 ? " — sold out" : ""}`}
              className={cn(
                "relative min-h-[48px] border-2 text-[15px] font-bold rounded-2xl",
                selected === x.id ? "border-gold bg-gold text-base shadow-glow" : "border-line bg-surface hover:border-gold/50",
                x.stock <= 0 && "cursor-not-allowed text-muted line-through opacity-50 hover:border-line",
              )}
            >
              {x.size}
            </button>
          ))}
        </div>
      </fieldset>
      {v && v.stock > 1 && (
        <div className="flex items-center gap-3">
          <span className="label mb-0">Qty</span>
          <div className="flex border border-line rounded-2xl">
            <button type="button" className="w-10 text-xl" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="One fewer">−</button>
            <span className="tabular flex w-10 items-center justify-center font-bold">{qty}</span>
            <button type="button" className="w-10 text-xl" onClick={() => setQty((q) => Math.min(maxQty, q + 1))} aria-label="One more">+</button>
          </div>
        </div>
      )}
      <button
        type="button"
        disabled={!v}
        className="btn w-full"
        onClick={() => {
          if (!v) return;
          add({ variantId: v.id, productId: product.id, slug: product.slug, name: product.name, brand: product.brand, size: v.size, pricePence: price, image: product.image, qty, maxQty: v.stock });
          setAdded(true);
          track("AddToCart", { content_name: product.name, content_ids: [product.id], value: (price * qty) / 100, currency: "GBP" });
        }}
      >
        {v ? `Add to bag — ${gbp(price * qty)}` : "Choose a size"}
      </button>
      {added && (
        <p role="status" className="flex items-center justify-between border border-line bg-raised p-3 text-[14px] font-semibold rounded-2xl">
          Added to your bag. <Link href="/cart" className="underline">View bag →</Link>
        </p>
      )}
    </div>
  );
}
