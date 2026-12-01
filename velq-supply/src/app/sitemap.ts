import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";
import { SITE } from "@/lib/site";
import { liveBrands } from "@/lib/shop";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const statics = ["", "/competitions", "/shop", "/collections/under-50", "/sell-to-velq", "/sourcing", "/winners", "/how-it-works", "/about", "/faq", "/guides", "/guides/how-we-check-every-piece", "/live", "/legal/terms", "/legal/privacy", "/legal/free-entry", "/legal/giveaway-terms", "/legal/shop-terms"];
  try {
    const [comps, gives, products, brands] = await Promise.all([
      prisma.competition.findMany({ where: { status: { in: ["LIVE", "CLOSED", "DRAWN"] } }, select: { slug: true, updatedAt: true } }),
      prisma.giveaway.findMany({ where: { status: { in: ["LIVE", "CLOSED", "DRAWN"] } }, select: { slug: true, updatedAt: true } }),
      prisma.product.findMany({ where: { status: { in: ["LIVE", "SOLD"] } }, select: { slug: true, updatedAt: true } }),
      liveBrands(),
    ]);
    return [
      ...statics.map((p) => ({ url: `${SITE.url}${p}` })),
      ...comps.map((c) => ({ url: `${SITE.url}/competitions/${c.slug}`, lastModified: c.updatedAt })),
      ...gives.map((g) => ({ url: `${SITE.url}/giveaway/${g.slug}`, lastModified: g.updatedAt })),
      ...products.map((p) => ({ url: `${SITE.url}/products/${p.slug}`, lastModified: p.updatedAt })),
      ...brands.map((b) => ({ url: `${SITE.url}/collections/${b.slug}` })),
    ];
  } catch {
    return statics.map((p) => ({ url: `${SITE.url}${p}` }));
  }
}
