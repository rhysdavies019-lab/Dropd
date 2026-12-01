import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicProduct, isSoldOut, listShopProducts, fromPrice } from "@/lib/shop";
import { settingsCached } from "@/lib/data";
import { dateOnly, gbp } from "@/lib/format";
import { SITE, absoluteUrl } from "@/lib/site";
import { Gallery } from "@/components/comp/Gallery";
import { CheckedStamp } from "@/components/CheckedStamp";
import { AddToCart } from "@/components/shop/AddToCart";
import { ProductCard } from "@/components/shop/ProductCard";
import { Reveal } from "@/components/motion/Reveal";
import { JsonLd } from "@/components/JsonLd";
import { Track } from "@/components/Track";

export const revalidate = 30;
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getPublicProduct((await params).slug);
  if (!p) return {};
  const description = `${p.name}${p.colour ? `, ${p.colour}` : ""}. ${p.condition === "BRAND_NEW" ? "Brand new" : "Pre-owned"}, checked in hand. ${gbp(fromPrice(p))}. Tracked UK delivery.`;
  return { title: p.name, description, openGraph: { title: p.name, description, images: p.images[0] ? [{ url: p.images[0] }] : undefined } };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const p = await getPublicProduct(slug);
  if (!p) notFound();
  const [settings, others] = await Promise.all([settingsCached(), listShopProducts({ sort: "newest" })]);
  const soldOut = isSoldOut(p);
  const related = others.filter((o) => o.id !== p.id && !isSoldOut(o)).slice(0, 4);
  const price = fromPrice(p);
  const varied = new Set(p.variants.map((v) => v.pricePence ?? p.pricePence)).size > 1;
  const inStock = p.variants.filter((v) => v.stock > 0);
  const sizes = (inStock.length ? inStock : p.variants).map((v) => v.size).join(" / ");

  // Hide any row we don't have data for — never invent.
  const rows: [string, string | null | undefined][] = [
    ["Brand", p.collab ? `${p.brand} x ${p.collab}` : p.brand],
    ["Model", p.model],
    ["Colour", p.colour],
    [inStock.length > 1 ? "Sizes in stock" : "Size", sizes || null],
    ["Material", p.material],
    ["Condition", p.condition === "BRAND_NEW" ? "Brand new" : "Pre-owned"],
    ["Included", p.included],
  ];

  return (
    <>
      <Track event="ViewContent" params={{ content_name: p.name, content_ids: [p.id], content_type: "product", value: price / 100, currency: "GBP" }} />
      <section className="wrap grid gap-8 py-8 lg:grid-cols-[1.15fr_1fr] lg:gap-14 lg:py-12">
        <Gallery images={p.images} alt={`${p.name}${p.colour ? ` — ${p.colour}` : ""}`} />
        <div className="flex flex-col gap-5">
          <nav aria-label="Breadcrumb" className="eyebrow text-muted">
            <Link href="/shop">Shop</Link> / <span>{p.brand}</span>
          </nav>
          <div className="flex flex-wrap items-center gap-2">
            <CheckedStamp large />
            <span className="chip">{p.condition === "BRAND_NEW" ? "Brand new" : "Pre-owned"}</span>
            {soldOut && <span className="chip border-line bg-raised text-fg">Sold out</span>}
          </div>
          <h1 className="text-[clamp(2.2rem,6vw,4rem)] leading-[0.9]">{p.name}</h1>
          <p className="font-display text-[44px] leading-none">
            {varied && <span className="mr-2 font-sans text-[12px] font-bold uppercase tracking-wider">from</span>}
            {gbp(price)}
          </p>
          <p className="-mt-3 text-[12px] text-muted">{SITE.vatNote}</p>
          {soldOut ? (
            <div className="border border-line bg-raised p-5 rounded-2xl">
              <p className="font-display text-[28px] leading-none">This one&apos;s gone</p>
              <p className="mt-2 text-[14px]">Want one like it? Tell us your size and budget and we&apos;ll try to find it.</p>
              <Link href={`/sourcing?item=${encodeURIComponent(p.name)}`} className="btn mt-4">Ask us to source it</Link>
            </div>
          ) : (
            <AddToCart product={{ id: p.id, slug: p.slug, name: p.name, brand: p.brand, pricePence: p.pricePence, image: p.images[0] }} variants={p.variants.map((v) => ({ id: v.id, size: v.size, stock: v.stock, pricePence: v.pricePence }))} />
          )}
          <ul className="space-y-2 border-y border-line py-4 text-[14px]">
            <li><strong>Checked in hand.</strong> Inspected and photographed in detail before listing — what you see is what you get.</li>
            <li><strong>Tracked delivery.</strong> Royal Mail Tracked, {settings.deliveryPricePence ? gbp(settings.deliveryPricePence) : "price shown at checkout"}. UK only.</li>
            <li><strong>Returns.</strong> 14 days to change your mind on shop orders. <Link href="/legal/shop-terms" className="underline">Returns policy</Link></li>
          </ul>
          {p.description && <p className="text-[15px] leading-relaxed">{p.description}</p>}
          <table className="table-spec">
            <tbody>
              {rows.filter(([, v]) => v).map(([k, v]) => (
                <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>
              ))}
            </tbody>
          </table>
          {p.showAuthNotes && (p.authChecker || p.authResult) && (
            <div className="border-2 border-gold p-4 text-[14px] rounded-2xl">
              <p className="eyebrow mb-1">Authenticity notes</p>
              <p>
                {p.authResult}
                {p.authChecker && ` — checked by ${p.authChecker}`}
                {p.authDate && `, ${dateOnly(p.authDate)}`}
              </p>
            </div>
          )}
        </div>
      </section>
      {related.length > 0 && (
        <section className="wrap border-t border-line py-12">
          <Reveal><h2 className="mb-8 text-big">You may also like</h2></Reveal>
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
            {related.map((r) => <ProductCard key={r.id} product={r} />)}
          </div>
        </section>
      )}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: p.name,
          brand: { "@type": "Brand", name: p.brand },
          ...(p.model ? { mpn: p.model } : {}),
          ...(p.colour ? { color: p.colour } : {}),
          image: p.images.map((i) => (i.startsWith("http") ? i : absoluteUrl(i))),
          ...(p.description ? { description: p.description } : {}),
          itemCondition: p.condition === "BRAND_NEW" ? "https://schema.org/NewCondition" : "https://schema.org/UsedCondition",
          offers: {
            "@type": "Offer",
            priceCurrency: "GBP",
            price: (price / 100).toFixed(2),
            availability: soldOut ? "https://schema.org/SoldOut" : "https://schema.org/InStock",
            url: absoluteUrl(`/products/${p.slug}`),
            seller: { "@type": "Organization", name: "Velq Supply" },
          },
        }}
      />
    </>
  );
}
