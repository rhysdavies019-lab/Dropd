import Image from "next/image";
import Link from "next/link";
import { CheckedStamp } from "@/components/CheckedStamp";
import { gbp } from "@/lib/format";
import { fromPrice, isSoldOut, type PublicProduct } from "@/lib/shop";
import { cn } from "@/lib/cn";

export function ProductCard({ product, className, priority }: { product: PublicProduct; className?: string; priority?: boolean }) {
  const soldOut = isSoldOut(product);
  const price = fromPrice(product);
  const varied = new Set(product.variants.map((v) => v.pricePence ?? product.pricePence)).size > 1;
  return (
    <Link href={`/products/${product.slug}`} className={cn("group block", className)}>
      <div className="relative aspect-[4/5] overflow-hidden border border-line bg-paper">
        {product.images[0] && (
          <Image
            src={product.images[0]}
            alt={`${product.name}${product.colour ? ` in ${product.colour}` : ""}`}
            fill
            sizes="(max-width: 640px) 78vw, (max-width: 1024px) 40vw, 25vw"
            className={cn("object-cover transition-opacity duration-500", product.images[1] && "group-hover:opacity-0")}
            priority={priority}
          />
        )}
        {product.images[1] && <Image src={product.images[1]} alt="" aria-hidden fill sizes="25vw" className="object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100" />}
        <div className="absolute left-2 top-2 flex flex-col items-start gap-1.5">
          <CheckedStamp />
        </div>
        {soldOut && <span className="absolute right-2 top-2 bg-ink px-2 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-paper">Sold out</span>}
      </div>
      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="eyebrow text-smoke">{product.collab ? `${product.brand} x ${product.collab}` : product.brand}</p>
          <p className="mt-1 line-clamp-2 text-[14px] font-semibold leading-snug">{product.name}</p>
          <p className="mt-1.5">
            <span className="chip">{product.condition === "BRAND_NEW" ? "Brand new" : "Pre-owned"}</span>
          </p>
        </div>
        <p className={cn("shrink-0 font-display text-[22px] leading-none", soldOut && "text-smoke line-through")}>
          {varied && <span className="mr-1 align-middle font-sans text-[10px] font-bold uppercase tracking-wider">from</span>}
          {gbp(price, { trim: true })}
        </p>
      </div>
    </Link>
  );
}
