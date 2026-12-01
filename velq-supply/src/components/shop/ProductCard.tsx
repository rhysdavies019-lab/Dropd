import Image from "next/image";
import Link from "next/link";
import { gbp } from "@/lib/format";
import { fromPrice, isSoldOut, type PublicProduct } from "@/lib/shop";
import { cn } from "@/lib/cn";

/** Product shot in a padded tile, yellow badge, name + sub line, price. */
export function ProductCard({ product, className, priority }: { product: PublicProduct; className?: string; priority?: boolean }) {
  const soldOut = isSoldOut(product);
  const price = fromPrice(product);
  const varied = new Set(product.variants.map((v) => v.pricePence ?? product.pricePence)).size > 1;
  return (
    <Link href={`/products/${product.slug}`} className={cn("card group block p-2.5 transition-colors hover:border-fg/20", className)}>
      <div className="relative aspect-square overflow-hidden rounded-xl bg-white">
        {product.images[0] && (
          <Image src={product.images[0]} alt={`${product.name}${product.colour ? ` in ${product.colour}` : ""}`} fill sizes="(max-width: 640px) 60vw, (max-width: 1024px) 33vw, 22vw" className={cn("object-cover transition-opacity duration-300", product.images[1] && "group-hover:opacity-0")} priority={priority} />
        )}
        {product.images[1] && <Image src={product.images[1]} alt="" aria-hidden fill sizes="22vw" className="object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100" />}
        <span className={cn("absolute right-2 top-2 rounded-md px-2 py-1 text-[10px] font-bold", soldOut ? "bg-base text-fg" : "bg-gold text-base")}>
          {soldOut ? "Sold out" : "★ Checked in hand"}
        </span>
      </div>
      <div className="px-1.5 pb-1.5 pt-3">
        <p className="line-clamp-1 font-display text-[15px] font-bold">{product.name}</p>
        <div className="mt-1 flex items-center justify-between gap-2">
          <p className="line-clamp-1 text-[13px] font-medium text-muted">{product.collab ? `${product.brand} x ${product.collab}` : product.brand}</p>
          <p className={cn("shrink-0 font-display text-[15px] font-bold", soldOut ? "text-dim line-through" : "text-gold")}>
            {varied && <span className="mr-1 text-[11px] font-semibold text-muted">from</span>}
            {gbp(price, { trim: true })}
          </p>
        </div>
      </div>
    </Link>
  );
}
