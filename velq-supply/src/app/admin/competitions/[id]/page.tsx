import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { AdminTitle, Card, Flash, StatusBadge, Submit, type SP } from "@/components/admin/ui";
import { CompetitionForm } from "@/components/admin/CompetitionForm";
import { PhotoManager } from "@/components/admin/PhotoManager";
import { archiveCompetitionAction, deleteCompetitionAction, updateCompetitionAction } from "../actions";

export default async function EditCompetition({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const c = await prisma.competition.findUnique({ where: { id }, include: { _count: { select: { tickets: true, orders: true, postalEntries: true } } } });
  if (!c) notFound();
  const [products, settings] = await Promise.all([prisma.product.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }), getSettings()]);
  const deletable = c.status === "DRAFT" && !c._count.tickets && !c._count.orders && !c._count.postalEntries;
  return (
    <>
      <AdminTitle title={c.title} back={{ href: "/admin/competitions", label: "Competitions" }}>
        <StatusBadge status={c.status} />
        <Link href={`/admin/competitions/${c.id}/entries`} className="btn btn-ghost min-h-[42px] px-4 text-[12px]">Entries</Link>
        <Link href={`/admin/competitions/${c.id}/draw`} className="btn btn-ghost min-h-[42px] px-4 text-[12px]">Draw tool</Link>
        <Link href={`/competitions/${c.slug}`} target="_blank" className="btn btn-ghost min-h-[42px] px-4 text-[12px]">View ↗</Link>
      </AdminTitle>
      <Flash sp={sp} />
      <p className="mb-4 text-[13px] text-smoke">{c.soldCount} of {c.ticketCap} tickets allocated · {c._count.orders} orders · {c._count.postalEntries} postcards logged</p>
      <Card title="COMPETITION"><CompetitionForm action={updateCompetitionAction.bind(null, c.id)} c={c} products={products} defaults={{ drawAt: settings.liveDrawAt }} /></Card>
      <PhotoManager kind="competition" id={c.id} images={c.images} note="Own photos only (shell-1.jpg … shell-5.jpg). The first photo is the hero image." />
      <Card title="ARCHIVE / DELETE" id="danger">
        {deletable ? (
          <form action={deleteCompetitionAction.bind(null, c.id)} className="space-y-3">
            <p className="text-[13px]">This draft has no entries, so it can be deleted.</p>
            <label className="check"><input type="checkbox" name="confirm" /> <span>Yes, delete this draft permanently.</span></label>
            <Submit variant="danger">Delete draft</Submit>
          </form>
        ) : (
          <form action={archiveCompetitionAction.bind(null, c.id)} className="space-y-3">
            <p className="text-[13px]">Competitions with entries can never be deleted — entries and draw records stay auditable forever. You can archive it once it is closed.</p>
            <Submit variant="ghost">Archive</Submit>
          </form>
        )}
      </Card>
    </>
  );
}
