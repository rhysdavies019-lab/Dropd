import Link from "next/link";
import type { PublicProduct } from "@/lib/shop";
import { ProductCard } from "./ProductCard";
import { Reveal } from "@/components/motion/Reveal";
import { SITE } from "@/lib/site";

export function ShopGrid({ products }: { products: PublicProduct[] }) {
  if (!products.length) {
    return (
      <div className="border border-line p-10 text-center rounded-2xl">
        <p className="font-display text-[36px] leading-none">Nothing here right now</p>
        <p className="mx-auto mt-3 max-w-md text-[14px] text-muted">New stock is checked in hand and photographed before it lists. Follow {SITE.instagramHandle} to see it first — or ask us to find it.</p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <a href={SITE.instagramUrl} target="_blank" rel="noopener" className="btn">Follow {SITE.instagramHandle}</a>
          <Link href="/sourcing" className="btn btn-ghost">Sourcing request</Link>
        </div>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
      {products.map((p, i) => (
        <Reveal key={p.id} delay={Math.min(i % 4, 3) * 0.06}>
          <ProductCard product={p} priority={i < 4} />
        </Reveal>
      ))}
    </div>
  );
}
