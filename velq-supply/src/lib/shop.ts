import type { Prisma } from "@prisma/client";
import { prisma, type Db } from "./db";

/** The ONLY statuses the public can ever see. Drafts and archived products never leave admin. */
export const PUBLIC_STATUSES = ["LIVE", "SOLD"] as const;
const publicWhere: Prisma.ProductWhereInput = { status: { in: [...PUBLIC_STATUSES] } };

export const productInclude = { variants: { orderBy: { sortOrder: "asc" } } } satisfies Prisma.ProductInclude;
export type PublicProduct = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

export const totalStock = (p: { variants: { stock: number }[] }) => p.variants.reduce((s, v) => s + Math.max(0, v.stock), 0);
export const isSoldOut = (p: PublicProduct) => p.status === "SOLD" || totalStock(p) === 0;

export const brandSlug = (brand: string) => brand.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export type ShopQuery = { brand?: string; size?: string; maxPrice?: number; minPrice?: number; sort?: "newest" | "price-asc" | "price-desc"; q?: string };

export async function listShopProducts(query: ShopQuery = {}, db: Db = prisma) {
  const where: Prisma.ProductWhereInput = { AND: [publicWhere] };
  const and = where.AND as Prisma.ProductWhereInput[];
  if (query.q) {
    const q = query.q.trim();
    and.push({ OR: [{ name: { contains: q, mode: "insensitive" } }, { brand: { contains: q, mode: "insensitive" } }, { model: { contains: q, mode: "insensitive" } }, { colour: { contains: q, mode: "insensitive" } }] });
  }
  if (query.size) and.push({ variants: { some: { size: query.size, stock: { gt: 0 } } } });
  if (query.maxPrice != null) and.push({ pricePence: { lte: query.maxPrice } });
  if (query.minPrice != null) and.push({ pricePence: { gte: query.minPrice } });
  const orderBy: Prisma.ProductOrderByWithRelationInput =
    query.sort === "price-asc" ? { pricePence: "asc" } : query.sort === "price-desc" ? { pricePence: "desc" } : { createdAt: "desc" };
  let products = await db.product.findMany({ where, orderBy, include: productInclude });
  if (query.brand) products = products.filter((p) => productBrandSlugs(p).includes(query.brand!));
  return products;
}

export async function getPublicProduct(slug: string, db: Db = prisma) {
  return db.product.findFirst({ where: { slug, ...publicWhere }, include: productInclude });
}

export const productBrandSlugs = (p: { brand: string; collab: string | null }) => [brandSlug(p.brand), ...(p.collab ? [brandSlug(p.collab)] : [])];

/** Brand tiles only for brands (or collab partners) with a live product in stock. */
export async function liveBrands(db: Db = prisma) {
  const products = await db.product.findMany({ where: { status: "LIVE", variants: { some: { stock: { gt: 0 } } } }, select: { brand: true, collab: true } });
  const seen = new Map<string, string>();
  for (const p of products) {
    seen.set(brandSlug(p.brand), p.brand);
    if (p.collab) seen.set(brandSlug(p.collab), p.collab);
  }
  return [...seen.entries()].map(([slug, name]) => ({ slug, name }));
}

export const unitPrice = (p: { pricePence: number }, v?: { pricePence: number | null } | null) => v?.pricePence ?? p.pricePence;
export const fromPrice = (p: PublicProduct) => {
  const prices = p.variants.filter((v) => v.stock > 0).map((v) => v.pricePence ?? p.pricePence);
  return prices.length ? Math.min(...prices) : p.pricePence;
};

export async function under50(db: Db = prisma) {
  const products = await db.product.findMany({
    where: { status: "LIVE", pricePence: { lt: 5000 }, variants: { some: { stock: { gt: 0 } } } },
    orderBy: { createdAt: "desc" },
    include: productInclude,
  });
  return products;
}

export async function shopSizes(db: Db = prisma) {
  const vs = await db.productVariant.findMany({ where: { stock: { gt: 0 }, product: { status: "LIVE" } }, select: { size: true }, distinct: ["size"] });
  return vs.map((v) => v.size).sort((a, b) => (parseFloat(a) || 99) - (parseFloat(b) || 99) || a.localeCompare(b));
}
