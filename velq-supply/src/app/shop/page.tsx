import type { Metadata } from "next";
import Link from "next/link";
import { listShopProducts, liveBrands, shopSizes, type ShopQuery } from "@/lib/shop";
import { PageHeader } from "@/components/ui";
import { ShopGrid } from "@/components/shop/ShopGrid";
import { CheckedStamp } from "@/components/CheckedStamp";

export const revalidate = 30;
export const metadata: Metadata = {
  title: "Shop",
  description: "Streetwear and sneakers, every piece checked in hand and photographed in detail. Tracked UK delivery.",
};

const PRICE_BANDS = [
  ["", "Any price"],
  ["0-5000", "Under £50"],
  ["5000-15000", "£50–£150"],
  ["15000-", "£150+"],
] as const;

export default async function ShopPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const [min, max] = (sp.price ?? "").split("-");
  const query: ShopQuery = {
    brand: sp.brand || undefined,
    size: sp.size || undefined,
    q: sp.q || undefined,
    sort: (["newest", "price-asc", "price-desc"] as const).find((s) => s === sp.sort) ?? "newest",
    minPrice: min ? Number(min) : undefined,
    maxPrice: max ? Number(max) - 1 : undefined,
  };
  const [products, brands, sizes] = await Promise.all([listShopProducts(query), liveBrands(), shopSizes()]);
  const active = Boolean(sp.brand || sp.size || sp.q || sp.price);

  return (
    <>
      <PageHeader eyebrow="The shop" title="Shop" intro={<span className="flex flex-wrap items-center gap-3"><CheckedStamp /> Every piece checked in hand. Tracked UK delivery on every order.</span>} />
      <section className="wrap py-8">
        <form method="get" className="mb-8 grid grid-cols-2 gap-2 border-b-2 border-ink pb-6 sm:grid-cols-3 lg:grid-cols-6">
          <div className="col-span-2 sm:col-span-3 lg:col-span-2">
            <label htmlFor="q" className="label">Search</label>
            <input id="q" name="q" defaultValue={sp.q} placeholder="Brand, item, colour" className="field" />
          </div>
          <div>
            <label htmlFor="brand" className="label">Brand</label>
            <select id="brand" name="brand" defaultValue={sp.brand ?? ""} className="field">
              <option value="">All brands</option>
              {brands.map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="size" className="label">Size</label>
            <select id="size" name="size" defaultValue={sp.size ?? ""} className="field">
              <option value="">All sizes</option>
              {sizes.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="price" className="label">Price</label>
            <select id="price" name="price" defaultValue={sp.price ?? ""} className="field">
              {PRICE_BANDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="sort" className="label">Sort</label>
            <select id="sort" name="sort" defaultValue={query.sort} className="field">
              <option value="newest">Newest</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
            </select>
          </div>
          <div className="col-span-2 flex gap-2 sm:col-span-3 lg:col-span-6">
            <button className="btn">Apply</button>
            {active && <Link href="/shop" className="btn btn-ghost">Clear</Link>}
            <p className="ml-auto self-center text-[13px] text-smoke">{products.length} piece{products.length === 1 ? "" : "s"}</p>
          </div>
        </form>
        <ShopGrid products={products} />
      </section>
    </>
  );
}
