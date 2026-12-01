import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { AdminTitle, Card, Flash, StatusBadge, Submit, Table, type SP } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/ProductForm";
import { PhotoManager } from "@/components/admin/PhotoManager";
import { penceToPounds } from "@/lib/admin/util";
import { dateTime } from "@/lib/format";
import { archiveProductAction, deleteProductAction, updateProductAction, variantAction } from "../actions";

export default async function EditProduct({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const p = await prisma.product.findUnique({
    where: { id },
    include: { variants: { orderBy: { sortOrder: "asc" } }, stockLogs: { orderBy: { createdAt: "desc" }, take: 100 }, _count: { select: { orderItems: true } } },
  });
  if (!p) notFound();
  const vAction = variantAction.bind(null, p.id);
  return (
    <>
      <AdminTitle title={p.name} back={{ href: "/admin/products", label: "Stock" }}>
        <StatusBadge status={p.status} />
        {(p.status === "LIVE" || p.status === "SOLD") && <Link href={`/products/${p.slug}`} className="btn btn-ghost min-h-[42px] px-4 text-[12px]" target="_blank">View live ↗</Link>}
      </AdminTitle>
      <Flash sp={sp} />
      <Card title="DETAILS"><ProductForm action={updateProductAction.bind(null, p.id)} product={p} /></Card>

      <Card title="SIZES & QUANTITIES" id="sizes">
        <p className="mb-3 text-[13px] text-muted">Every change is logged below. Leave size price blank to use the product price.</p>
        <div className="space-y-2">
          {p.variants.map((v) => (
            <form key={v.id} action={vAction} className="grid grid-cols-2 items-end gap-2 border-b border-line pb-3 sm:grid-cols-[80px_110px_120px_1fr_auto_auto]">
              <input type="hidden" name="variantId" value={v.id} />
              <p className="font-display text-[26px] leading-[48px]">{v.size}</p>
              <div><label className="label" htmlFor={`s-${v.id}`}>Qty</label><input id={`s-${v.id}`} name="stock" type="number" min={0} defaultValue={v.stock} className="field" /></div>
              <div><label className="label" htmlFor={`p-${v.id}`}>Size price £</label><input id={`p-${v.id}`} name="price" inputMode="decimal" defaultValue={penceToPounds(v.pricePence)} className="field" /></div>
              <div><label className="label" htmlFor={`r-${v.id}`}>Reason</label><input id={`r-${v.id}`} name="reason" placeholder="Re-count, damaged…" className="field" /></div>
              <Submit name="op" value="update">Save</Submit>
              <Submit name="op" value="remove" variant="ghost">Remove</Submit>
            </form>
          ))}
        </div>
        <form action={vAction} className="mt-4 grid grid-cols-2 items-end gap-2 sm:grid-cols-[120px_110px_120px_auto]">
          <input type="hidden" name="op" value="add" />
          <div><label className="label" htmlFor="new-size">New size</label><input id="new-size" name="size" required placeholder="e.g. 9 or L" className="field" /></div>
          <div><label className="label" htmlFor="new-stock">Qty</label><input id="new-stock" name="stock" type="number" min={0} defaultValue={1} className="field" /></div>
          <div><label className="label" htmlFor="new-price">Size price £</label><input id="new-price" name="price" inputMode="decimal" className="field" /></div>
          <Submit>Add size</Submit>
        </form>
      </Card>

      <PhotoManager kind="product" id={p.id} images={p.images} note="Own photos on plain white. Show labels, tags, stitching and any flaws honestly." />

      <Card title="STOCK LOG">
        <Table head={["When", "Size", "Old", "New", "Reason", "By"]} empty="No quantity changes yet.">
          {p.stockLogs.map((l) => (
            <tr key={l.id}>
              <td className="whitespace-nowrap">{dateTime(l.createdAt)}</td>
              <td>{l.size ?? "—"}</td>
              <td>{l.oldStock}</td>
              <td>{l.newStock}</td>
              <td>{l.reason}</td>
              <td className="break-all">{l.actor}</td>
            </tr>
          ))}
        </Table>
      </Card>

      <Card title="ARCHIVE / DELETE" id="danger">
        {p.status !== "ARCHIVED" ? (
          <form action={archiveProductAction.bind(null, p.id)}>
            <p className="mb-3 text-[13px]">Archiving hides the product everywhere but keeps all data (orders stay intact).</p>
            <Submit variant="ghost">Archive product</Submit>
          </form>
        ) : p._count.orderItems > 0 ? (
          <p className="text-[13px]">This product has {p._count.orderItems} order line(s), so it can be archived but never permanently deleted.</p>
        ) : (
          <form action={deleteProductAction.bind(null, p.id)} className="space-y-3">
            <p className="text-[13px]">Permanent delete can&apos;t be undone. Type <strong>{p.slug}</strong> to confirm.</p>
            <input name="confirm" className="field max-w-md" aria-label="Type the slug to confirm" autoComplete="off" />
            <Submit variant="danger">Permanently delete</Submit>
          </form>
        )}
      </Card>
    </>
  );
}
