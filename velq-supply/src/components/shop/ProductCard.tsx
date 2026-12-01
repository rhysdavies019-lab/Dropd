import Image from "next/image";
import Link from "next/link";
import { HoloCard } from "@/components/fx/HoloCard";
import { gbp } from "@/lib/format";
import { fromPrice, isSoldOut, type PublicProduct } from "@/lib/shop";
import { cn } from "@/lib/cn";

/** Product as a slim collectible: product shot on white, foil edge and sheen on hover. */
export function ProductCard({ product, className, priority }: { product: PublicProduct; className?: string; priority?: boolean }) {
  const soldOut = isSoldOut(product);
  const price = fromPrice(product);
  const varied = new Set(product.variants.map((v) => v.pricePence ?? product.pricePence)).size > 1;
  return (
    <Link href={`/products/${product.slug}`} className={cn("group block", className)}>
      <HoloCard className="rounded-[20px]" max={10}>
        <div className="rounded-[20px] bg-gradient-to-br from-line via-line to-line p-[2px] transition-colors group-hover:from-gold group-hover:via-gold-soft group-hover:to-gold-deep">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[18px] bg-white">
            {product.images[0] && (
              <Image src={product.images[0]} alt={`${product.name}${product.colour ? ` in ${product.colour}` : ""}`} fill sizes="(max-width: 640px) 70vw, (max-width: 1024px) 40vw, 25vw" className={cn("object-cover transition-opacity duration-500", product.images[1] && "group-hover:opacity-0")} priority={priority} />
            )}
            {product.images[1] && <Image src={product.images[1]} alt="" aria-hidden fill sizes="25vw" className="object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100" />}
            <span className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-base/85 px-2 py-1 font-display text-[9px] font-extrabold uppercase tracking-wider text-gold backdrop-blur">
              <span className="h-1.5 w-1.5 rotate-45 bg-gold" aria-hidden /> Checked in hand
            </span>
            {soldOut && (
              <span className="absolute inset-0 flex items-center justify-center bg-base/60">
                <span className="font-mega rotate-[-8deg] border-2 border-fg px-3 py-1 text-[28px] text-fg">Sold out</span>
              </span>
            )}
          </div>
        </div>
      </HoloCard>
      <div className="mt-3 flex items-start justify-between gap-3 px-1">
        <div className="min-w-0">
          <p className="truncate text-[12px] text-muted">{product.collab ? `${product.brand} x ${product.collab}` : product.brand} · {product.condition === "BRAND_NEW" ? "New" : "Pre-owned"}</p>
          <p className="truncate font-display text-[15px] font-bold">{product.name}</p>
        </div>
        <p className={cn("font-mega shrink-0 text-[22px] leading-none", soldOut ? "text-dim line-through" : "text-gold")}>
          {varied && <span className="mr-1 font-sans text-[10px] font-bold normal-case text-muted">from</span>}
          {gbp(price, { trim: true })}
        </p>
      </div>
    </Link>
  );
}
