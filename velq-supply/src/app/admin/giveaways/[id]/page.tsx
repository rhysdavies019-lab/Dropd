import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { AdminTitle, Card, Flash, StatusBadge, Submit, type SP } from "@/components/admin/ui";
import { GiveawayForm } from "@/components/admin/GiveawayForm";
import { PhotoManager } from "@/components/admin/PhotoManager";
import { archiveGiveawayAction, deleteGiveawayAction, updateGiveawayAction } from "../actions";

export default async function EditGiveaway({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const g = await prisma.giveaway.findUnique({ where: { id }, include: { _count: { select: { entries: true } } } });
  if (!g) notFound();
  const settings = await getSettings();
  return (
    <>
      <AdminTitle title={g.title} back={{ href: "/admin/giveaways", label: "Giveaways" }}>
        <StatusBadge status={g.status} />
        <Link href={`/admin/giveaways/${g.id}/entries`} className="btn btn-ghost min-h-[42px] px-4 text-[12px]">Entries ({g._count.entries})</Link>
        <Link href={`/admin/giveaways/${g.id}/draw`} className="btn btn-ghost min-h-[42px] px-4 text-[12px]">Draw tool</Link>
        <Link href={`/giveaway/${g.slug}`} target="_blank" className="btn btn-ghost min-h-[42px] px-4 text-[12px]">View ↗</Link>
      </AdminTitle>
      <Flash sp={sp} />
      <Card title="GIVEAWAY"><GiveawayForm action={updateGiveawayAction.bind(null, g.id)} g={g} defaults={{ drawAt: settings.liveDrawAt }} /></Card>
      <PhotoManager kind="giveaway" id={g.id} images={g.images} note="Own photos only (slides-1.jpg … slides-3.jpg). Never a stock photo or a different product." />
      <Card title="ARCHIVE / DELETE" id="danger">
        {g._count.entries === 0 ? (
          <form action={deleteGiveawayAction.bind(null, g.id)} className="space-y-3">
            <label className="check"><input type="checkbox" name="confirm" /> <span>Yes, delete this giveaway (no entries yet).</span></label>
            <Submit variant="danger">Delete giveaway</Submit>
          </form>
        ) : (
          <form action={archiveGiveawayAction.bind(null, g.id)} className="space-y-3">
            <p className="text-[13px]">This giveaway has entries, so it can only be archived (after it closes).</p>
            <Submit variant="ghost">Archive</Submit>
          </form>
        )}
      </Card>
    </>
  );
}
