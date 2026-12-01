import type { Metadata } from "next";
import { under50 } from "@/lib/shop";
import { PageHeader } from "@/components/ui";
import { ShopGrid } from "@/components/shop/ShopGrid";

export const revalidate = 30;
export const metadata: Metadata = { title: "Under £50", description: "Checked-in-hand streetwear and sneakers under £50. Tracked UK delivery." };

export default async function Under50Page() {
  const products = await under50();
  return (
    <>
      <PageHeader eyebrow="Price band" title="Under £50" />
      <section className="wrap py-10">
        <ShopGrid products={products} />
      </section>
    </>
  );
}
