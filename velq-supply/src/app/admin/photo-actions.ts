"use server";
import { prisma } from "@/lib/db";
import { adminAction, PUBLIC_PATHS } from "@/lib/admin/action";
import { moveItem, AdminError } from "@/lib/admin/util";
import { uploadImages } from "@/lib/storage";

type Kind = "product" | "competition" | "giveaway";

async function load(kind: Kind, id: string) {
  if (kind === "product") {
    const p = await prisma.product.findUniqueOrThrow({ where: { id } });
    return { images: p.images, slug: p.slug, back: `/admin/products/${id}#photos`, paths: PUBLIC_PATHS.shop(p.slug) };
  }
  if (kind === "competition") {
    const c = await prisma.competition.findUniqueOrThrow({ where: { id } });
    return { images: c.images, slug: c.slug, back: `/admin/competitions/${id}#photos`, paths: PUBLIC_PATHS.comps(c.slug) };
  }
  const g = await prisma.giveaway.findUniqueOrThrow({ where: { id } });
  return { images: g.images, slug: g.slug, back: `/admin/giveaways/${id}#photos`, paths: PUBLIC_PATHS.giveaway(g.slug) };
}

async function save(kind: Kind, id: string, images: string[]) {
  if (kind === "product") await prisma.product.update({ where: { id }, data: { images } });
  else if (kind === "competition") await prisma.competition.update({ where: { id }, data: { images } });
  else await prisma.giveaway.update({ where: { id }, data: { images } });
}

export async function photoAction(kind: Kind, id: string, formData: FormData) {
  const current = await load(kind, id);
  const op = String(formData.get("op") ?? "");
  return adminAction(
    current.back,
    async () => {
      const fresh = await load(kind, id);
      let images = fresh.images;
      if (op === "upload") {
        const files = formData.getAll("photos").filter((f): f is File => f instanceof File);
        const urls = await uploadImages(files, kind === "product" ? "products" : kind === "competition" ? "competitions" : "giveaways", 20);
        if (!urls.length) throw new AdminError("Choose at least one photo.");
        images = [...images, ...urls];
        await save(kind, id, images);
        return `${urls.length} photo${urls.length > 1 ? "s" : ""} added.`;
      }
      if (op === "path") {
        const path = String(formData.get("path") ?? "").trim();
        if (!/^(\/|https:\/\/)/.test(path)) throw new AdminError("Enter a path starting with / (e.g. /prizes/shell-1.jpg) or an https:// URL.");
        await save(kind, id, [...images, path]);
        return "Photo added.";
      }
      const index = Number(formData.get("index"));
      if (op === "up" || op === "down") images = moveItem(images, index, op === "up" ? -1 : 1);
      else if (op === "delete") images = images.filter((_, i) => i !== index);
      else throw new AdminError("Unknown action.");
      await save(kind, id, images);
      return op === "delete" ? "Photo removed." : "Order updated.";
    },
    current.paths,
  );
}
