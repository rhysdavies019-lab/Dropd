import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { AdminTitle, Card, Flash, Input, StatusBadge, Submit, Table, type SP } from "@/components/admin/ui";
import { dateTime, drawDateLong } from "@/lib/format";
import { drawGiveawayAction, giveawayWinnerEmailAction, publishGiveawayAction, stepsVerifiedAction } from "../../actions";

export default async function GiveawayDraw({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const g = await prisma.giveaway.findUnique({ where: { id } });
  if (!g) notFound();
  const [winner, eligible, logs] = await Promise.all([
    g.winnerEntryId ? prisma.giveawayEntry.findUnique({ where: { id: g.winnerEntryId } }) : null,
    prisma.giveawayEntry.count({ where: { giveawayId: id, disqualified: false } }),
    prisma.drawLog.findMany({ where: { giveawayId: id }, orderBy: { createdAt: "desc" } }),
  ]);
  const closed = g.closesAt <= new Date();
  return (
    <>
      <AdminTitle title={`Draw — ${g.title}`} back={{ href: `/admin/giveaways/${id}`, label: "Giveaway" }}>
        <StatusBadge status={g.status} />
      </AdminTitle>
      <Flash sp={sp} />
      <p className="mb-6 text-[14px]">{eligible} eligible entries. Closes {drawDateLong(g.closesAt)} · Draw {drawDateLong(g.drawAt)}.{!closed && <strong> Still open.</strong>}</p>

      <Card title="STEP 1 — EXPORT ENTRIES">
        <a href={`/admin/export/giveaway/${id}`} className="btn min-h-[42px] px-4 text-[12px]">Export entry CSV</a>
      </Card>

      <Card title="STEP 2 — DRAW A WINNER">
        <p className="mb-3 text-[13px] text-muted">Random pick (crypto RNG) from non-disqualified entries, logged. Drawing again excludes everyone already drawn — use it for a redraw if the winner didn&apos;t follow / tag / share or doesn&apos;t claim.</p>
        <form action={drawGiveawayAction.bind(null, id)}><Submit variant={g.winnerEntryId ? "ghost" : "solid"}>{g.winnerEntryId ? "Redraw" : "Draw winner"}</Submit></form>
        {!closed && <p className="mt-2 text-[12px] text-muted">Available after close.</p>}
        {winner && (
          <div className="mt-4 border border-line bg-raised p-4 text-[14px] rounded-2xl">
            <p className="font-display text-[28px] leading-none">@{winner.instagramHandle}</p>
            <p className="mt-2"><strong>{winner.name}</strong> · {winner.email} · UK {winner.size}</p>
            <a className="mt-1 inline-block underline" href={`https://www.instagram.com/${winner.instagramHandle}/`} target="_blank" rel="noopener">Check their profile ↗</a>
          </div>
        )}
      </Card>

      <Card title="STEP 3 — VERIFY THE STEPS">
        <form action={stepsVerifiedAction.bind(null, id)} className="space-y-3">
          <label className="check"><input type="checkbox" name="verified" defaultChecked={g.stepsVerified} disabled={!winner} /> <span>I&apos;ve checked: the winner follows @velqsupplyuk, tagged 2 friends and shared the giveaway post.</span></label>
          <Submit variant="ghost">Save verification</Submit>
        </form>
      </Card>

      <Card title="STEP 4 — PUBLISH & NOTIFY">
        {g.resultPublishedAt && <p className="mb-3 text-[13px]"><strong>Published {dateTime(g.resultPublishedAt)}.</strong></p>}
        <form action={publishGiveawayAction.bind(null, id)} className="grid gap-4 sm:grid-cols-3">
          <Input label="Winner first name" name="firstName" required defaultValue={g.winnerFirstName ?? ""} disabled={!winner} />
          <Input label="Town" name="town" defaultValue={g.winnerTown ?? ""} disabled={!winner} />
          <Input label="Draw video URL" name="videoUrl" type="url" defaultValue={g.drawVideoUrl ?? ""} disabled={!winner} />
          <div className="sm:col-span-3"><Submit>{g.resultPublishedAt ? "Update result" : "Publish result"}</Submit> {!g.stepsVerified && <span className="ml-2 text-[12px] text-muted">Requires steps verified.</span>}</div>
        </form>
        {winner && <form action={giveawayWinnerEmailAction.bind(null, id)} className="mt-4"><Submit variant="ghost">Send winner email</Submit></form>}
      </Card>

      <Card title="DRAW LOG">
        <div className="mb-3"><a className="underline" href={`/admin/export/drawlog/giveaway/${id}`}>Export draw log CSV</a></div>
        <Table head={["When", "Action", "Details", "By"]} empty="Nothing logged yet.">
          {logs.map((l) => (
            <tr key={l.id}>
              <td className="whitespace-nowrap">{dateTime(l.createdAt)}</td>
              <td className="font-semibold">{l.action}</td>
              <td className="break-all font-mono text-[11px]">{JSON.stringify(l.details)}</td>
              <td className="break-all">{l.actor}</td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
