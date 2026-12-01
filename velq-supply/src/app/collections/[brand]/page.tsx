import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { listShopProducts, productBrandSlugs } from "@/lib/shop";
import { PageHeader } from "@/components/ui";
import { ShopGrid } from "@/components/shop/ShopGrid";

export const revalidate = 30;
type Props = { params: Promise<{ brand: string }> };

async function load(slug: string) {
  const products = await listShopProducts({ brand: slug });
  const p = products[0];
  const name = p ? (productBrandSlugs(p)[0] === slug ? p.brand : p.collab ?? p.brand) : null;
  return { products, name };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { name } = await load((await params).brand);
  if (!name) return { title: "Collection" };
  return { title: name, description: `${name} — checked in hand, photographed in detail, tracked UK delivery.` };
}

export default async function BrandCollection({ params }: Props) {
  const { brand } = await params;
  const { products, name } = await load(brand);
  if (!name) notFound();
  return (
    <>
      <PageHeader eyebrow="Shop by brand" title={name} />
      <section className="wrap py-10">
        <ShopGrid products={products} />
      </section>
    </>
  );
}
