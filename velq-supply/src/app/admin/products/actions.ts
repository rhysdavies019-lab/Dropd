"use server";
import type { Condition, ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { adminAction, PUBLIC_PATHS } from "@/lib/admin/action";
import { addVariant, archiveProduct, createProduct, deleteProductPermanently, removeVariant, setVariantStock, updateProduct, type ProductInput } from "@/lib/admin/products";
import { AdminError, intField, optStr, poundsToPence, requiredPence, str } from "@/lib/admin/util";

function parse(fd: FormData): ProductInput {
  const status = str(fd.get("status")) as ProductStatus;
  if (!["DRAFT", "LIVE", "SOLD", "ARCHIVED"].includes(status)) throw new AdminError("Pick a status.");
  const condition = str(fd.get("condition")) as Condition;
  const authDate = str(fd.get("authDate"));
  return {
    name: str(fd.get("name")),
    slug: optStr(fd.get("slug")),
    brand: str(fd.get("brand")),
    collab: optStr(fd.get("collab")),
    model: optStr(fd.get("model")),
    colour: optStr(fd.get("colour")),
    material: optStr(fd.get("material")),
    condition: condition === "PRE_OWNED" ? "PRE_OWNED" : "BRAND_NEW",
    included: optStr(fd.get("included")),
    description: str(fd.get("description")),
    pricePence: requiredPence(fd.get("price"), "Price"),
    status,
    authChecker: optStr(fd.get("authChecker")),
    authDate: authDate ? new Date(`${authDate}T12:00:00Z`) : null,
    authResult: optStr(fd.get("authResult")),
    showAuthNotes: fd.get("showAuthNotes") === "on",
    recounted: fd.get("recounted") === "on",
  };
}

export async function createProductAction(fd: FormData) {
  return adminAction("/admin/products/new", async () => {
    const p = await createProduct(prisma, parse(fd));
    return { message: "Product created as a draft. Add sizes and photos, then publish.", to: `/admin/products/${p.id}` };
  });
}

export async function updateProductAction(id: string, fd: FormData) {
  const before = await prisma.product.findUniqueOrThrow({ where: { id } });
  return adminAction(`/admin/products/${id}`, async () => {
    const p = await updateProduct(prisma, id, parse(fd));
    return p.status === "LIVE" && before.status !== "LIVE" ? "Published — now live in the shop." : "Saved.";
  }, PUBLIC_PATHS.shop(before.slug));
}

export async function variantAction(productId: string, fd: FormData) {
  const p = await prisma.product.findUniqueOrThrow({ where: { id: productId } });
  const op = str(fd.get("op"));
  return adminAction(`/admin/products/${productId}#sizes`, async (actor) => {
    if (op === "add") {
      await addVariant(prisma, { productId, size: str(fd.get("size")), stock: intField(fd.get("stock"), "Quantity", { min: 0 })!, pricePence: poundsToPence(fd.get("price"), "Size price"), actor });
      return "Size added.";
    }
    const variantId = str(fd.get("variantId"));
    const v = await prisma.productVariant.findUniqueOrThrow({ where: { id: variantId } });
    if (v.productId !== productId) throw new AdminError("Size doesn't belong to this product.");
    if (op === "remove") {
      await removeVariant(prisma, { variantId, actor });
      return `Size ${v.size} removed.`;
    }
    await setVariantStock(prisma, { variantId, stock: intField(fd.get("stock"), "Quantity", { min: 0 })!, pricePence: poundsToPence(fd.get("price"), "Size price"), reason: str(fd.get("reason")) || "Manual edit", actor });
    return `Size ${v.size} updated.`;
  }, PUBLIC_PATHS.shop(p.slug));
}

export async function archiveProductAction(id: string) {
  const p = await prisma.product.findUniqueOrThrow({ where: { id } });
  return adminAction(`/admin/products/${id}`, async () => {
    await archiveProduct(prisma, id);
    return "Archived — hidden everywhere, data kept.";
  }, PUBLIC_PATHS.shop(p.slug));
}

export async function deleteProductAction(id: string, fd: FormData) {
  return adminAction(`/admin/products/${id}#danger`, async () => {
    await deleteProductPermanently(prisma, id, str(fd.get("confirm")));
    return { message: "Product permanently deleted.", to: "/admin/products" };
  }, PUBLIC_PATHS.shop());
}
