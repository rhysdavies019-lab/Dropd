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
    <Link href={`/products/${product.slug}`} className={cn("group card block overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-gold/50 hover:shadow-glow", className)}>
      <div className="relative m-2 aspect-square overflow-hidden rounded-2xl bg-white">
        {product.images[0] && (
          <Image src={product.images[0]} alt={`${product.name}${product.colour ? ` in ${product.colour}` : ""}`} fill sizes="(max-width: 640px) 70vw, (max-width: 1024px) 40vw, 25vw" className={cn("object-cover transition-all duration-500 group-hover:scale-105", product.images[1] && "group-hover:opacity-0")} priority={priority} />
        )}
        {product.images[1] && <Image src={product.images[1]} alt="" aria-hidden fill sizes="25vw" className="object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100" />}
        <CheckedStamp className="absolute left-2 top-2" />
        {soldOut && <span className="absolute right-2 top-2 rounded-full bg-base/90 px-2.5 py-1 font-display text-[10px] font-extrabold uppercase text-fg">Sold out</span>}
      </div>
      <div className="px-4 pb-4 pt-2">
        <p className="text-[12px] font-semibold text-muted">{product.collab ? `${product.brand} x ${product.collab}` : product.brand}</p>
        <p className="mt-0.5 line-clamp-1 font-display text-[15px] font-bold">{product.name}</p>
        <div className="mt-2 flex items-center justify-between">
          <p className={cn("font-display text-[18px] font-extrabold", soldOut ? "text-dim line-through" : "text-gold")}>
            {varied && <span className="mr-1 text-[11px] font-bold text-muted">from</span>}
            {gbp(price, { trim: true })}
          </p>
          <span className="chip">{product.condition === "BRAND_NEW" ? "Brand new" : "Pre-owned"}</span>
        </div>
      </div>
    </Link>
  );
}
