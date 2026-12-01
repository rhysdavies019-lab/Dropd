import type { Condition, ProductStatus } from "@prisma/client";
import type { Db } from "../db";
import { slugify } from "../format";
import { AdminError } from "./util";

export type ProductInput = {
  name: string;
  slug?: string | null;
  brand: string;
  collab?: string | null;
  model?: string | null;
  colour?: string | null;
  material?: string | null;
  condition: Condition;
  included?: string | null;
  description: string;
  pricePence: number;
  status: ProductStatus;
  authChecker?: string | null;
  authDate?: Date | null;
  authResult?: string | null;
  showAuthNotes: boolean;
  recounted?: boolean; // "I have re-counted" — required to publish an UNCONFIRMED product
};

async function uniqueSlug(db: Db, base: string, ignoreId?: string) {
  const root = slugify(base) || "product";
  let slug = root;
  for (let i = 2; ; i++) {
    const hit = await db.product.findUnique({ where: { slug } });
    if (!hit || hit.id === ignoreId) return slug;
    slug = `${root}-${i}`;
  }
}

function validate(input: ProductInput) {
  if (!input.name.trim()) throw new AdminError("Name is required.");
  if (!input.brand.trim()) throw new AdminError("Brand is required.");
  if (!Number.isInteger(input.pricePence) || input.pricePence < 0) throw new AdminError("Price must be zero or more.");
}

export async function createProduct(db: Db, input: ProductInput) {
  validate(input);
  if (input.status === "LIVE") throw new AdminError("Save the product as a draft first, add sizes and photos, then publish.");
  const slug = await uniqueSlug(db, input.slug || input.name);
  const { recounted: _r, ...data } = input;
  void _r;
  return db.product.create({ data: { ...data, slug, quantityConfirmed: true } });
}

export async function updateProduct(db: Db, id: string, input: ProductInput) {
  validate(input);
  const existing = await db.product.findUniqueOrThrow({ where: { id }, include: { variants: true } });
  let quantityConfirmed = existing.quantityConfirmed;
  if (input.status === "LIVE" && existing.status !== "LIVE") {
    if (!existing.quantityConfirmed && !input.recounted) {
      throw new AdminError("Quantities are UNCONFIRMED. Re-count the stock, tick “I have re-counted”, then publish.");
    }
    if (!existing.variants.length) throw new AdminError("Add at least one size before publishing.");
  }
  if (input.recounted) quantityConfirmed = true;
  const slug = input.slug && input.slug !== existing.slug ? await uniqueSlug(db, input.slug, id) : existing.slug;
  const { recounted: _r, ...data } = input;
  void _r;
  return db.product.update({ where: { id }, data: { ...data, slug, quantityConfirmed } });
}

/** Every quantity change is logged: old, new, reason, who, when. */
export async function setVariantStock(db: Db, p: { variantId: string; stock: number; pricePence?: number | null; reason: string; actor: string }) {
  if (!Number.isInteger(p.stock) || p.stock < 0) throw new AdminError("Quantity must be zero or more.");
  return db.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<{ stock: number }[]>`SELECT stock FROM "ProductVariant" WHERE id = ${p.variantId} FOR UPDATE`;
    if (!rows[0]) throw new AdminError("Size not found.");
    const v = await tx.productVariant.update({
      where: { id: p.variantId },
      data: { stock: p.stock, ...(p.pricePence !== undefined ? { pricePence: p.pricePence } : {}) },
    });
    if (rows[0].stock !== p.stock) {
      await tx.stockLog.create({
        data: { productId: v.productId, variantId: v.id, size: v.size, oldStock: rows[0].stock, newStock: p.stock, reason: p.reason || "Manual edit", actor: p.actor },
      });
    }
    return v;
  });
}

export async function addVariant(db: Db, p: { productId: string; size: string; stock: number; pricePence?: number | null; actor: string }) {
  const size = p.size.trim();
  if (!size) throw new AdminError("Size is required.");
  if (!Number.isInteger(p.stock) || p.stock < 0) throw new AdminError("Quantity must be zero or more.");
  const exists = await db.productVariant.findUnique({ where: { productId_size: { productId: p.productId, size } } });
  if (exists) throw new AdminError(`Size ${size} already exists — edit its quantity instead.`);
  const count = await db.productVariant.count({ where: { productId: p.productId } });
  return db.$transaction(async (tx) => {
    const v = await tx.productVariant.create({ data: { productId: p.productId, size, stock: p.stock, pricePence: p.pricePence ?? null, sortOrder: count } });
    await tx.stockLog.create({ data: { productId: p.productId, variantId: v.id, size, oldStock: 0, newStock: p.stock, reason: "Size added", actor: p.actor } });
    return v;
  });
}

export async function removeVariant(db: Db, p: { variantId: string; actor: string }) {
  const v = await db.productVariant.findUniqueOrThrow({ where: { id: p.variantId } });
  await db.$transaction(async (tx) => {
    await tx.stockLog.create({ data: { productId: v.productId, variantId: null, size: v.size, oldStock: v.stock, newStock: 0, reason: `Size ${v.size} removed`, actor: p.actor } });
    await tx.productVariant.delete({ where: { id: v.id } });
  });
}

/** Soft delete: hidden everywhere, data kept for orders. */
export async function archiveProduct(db: Db, id: string) {
  return db.product.update({ where: { id }, data: { status: "ARCHIVED" } });
}

/** Permanent delete: typed slug confirmation, must already be archived, and never if any order references it. */
export async function deleteProductPermanently(db: Db, id: string, typedConfirmation: string) {
  const p = await db.product.findUniqueOrThrow({ where: { id }, include: { _count: { select: { orderItems: true } } } });
  if (p._count.orderItems > 0) throw new AdminError("This product has orders, so it can be archived but never permanently deleted.");
  if (p.status !== "ARCHIVED") throw new AdminError("Archive the product first, then permanently delete it.");
  if (typedConfirmation.trim() !== p.slug) throw new AdminError(`Type the product slug “${p.slug}” exactly to confirm.`);
  await db.$transaction(async (tx) => {
    await tx.competition.updateMany({ where: { stockProductId: id }, data: { stockProductId: null } });
    await tx.product.delete({ where: { id } });
  });
}

export async function setProductImages(db: Db, id: string, images: string[]) {
  return db.product.update({ where: { id }, data: { images } });
}
