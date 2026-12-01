import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { AdminTitle, Card, Flash, Input, StatusBadge, Submit, Table, type SP } from "@/components/admin/ui";
import { dateTime, drawDateLong } from "@/lib/format";
import { publishResultAction, randomTicketAction, recordWinnerAction, winnerEmailAction } from "../../actions";

export default async function CompetitionDraw({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const c = await prisma.competition.findUnique({ where: { id } });
  if (!c) notFound();
  const [logs, winner] = await Promise.all([
    prisma.drawLog.findMany({ where: { competitionId: id }, orderBy: { createdAt: "desc" } }),
    c.winnerTicket != null ? prisma.ticket.findUnique({ where: { competitionId_number: { competitionId: id, number: c.winnerTicket } }, include: { user: true } }) : null,
  ]);
  const closed = c.closesAt <= new Date();
  return (
    <>
      <AdminTitle title={`Draw — ${c.title}`} back={{ href: `/admin/competitions/${id}`, label: "Competition" }}>
        <StatusBadge status={c.status} />
      </AdminTitle>
      <Flash sp={sp} />
      <p className="mb-6 text-[14px]">
        {c.soldCount} tickets allocated (#1–#{c.soldCount}). Closes {drawDateLong(c.closesAt)} · Draw {drawDateLong(c.drawAt)}.
        {!closed && <strong> Still open — the result can only be published after close.</strong>}
      </p>

      <Card title="STEP 1 — EXPORT THE ENTRY LIST">
        <p className="mb-3 text-[13px] text-muted">Download every allocated ticket before going live. The export is logged.</p>
        <a href={`/admin/export/entries/${id}?draw=1`} className="btn min-h-[42px] px-4 text-[12px]">Export entry CSV</a>
      </Card>

      <Card title="STEP 2 — RANDOM NUMBER (OPTIONAL)">
        <p className="mb-3 text-[13px] text-muted">The official draw uses a verifiable random number generator over tickets 1–{c.soldCount}, filmed live on Instagram. This button is a backup generator (crypto RNG over allocated tickets) and every result is logged.</p>
        <form action={randomTicketAction.bind(null, id)}><Submit variant="ghost">Generate random ticket</Submit></form>
      </Card>

      <Card title="STEP 3 — RECORD THE WINNING TICKET">
        <form action={recordWinnerAction.bind(null, id)} className="flex flex-wrap items-end gap-2">
          <Input label="Winning ticket number" name="ticket" type="number" min={1} max={c.soldCount || undefined} required defaultValue={c.winnerTicket ?? ""} wrapClass="w-48" />
          <Submit>{c.winnerTicket ? "Record redraw" : "Record winner"}</Submit>
        </form>
        {winner && (
          <div className="mt-4 border border-line bg-raised p-4 text-[14px] rounded-2xl">
            <p className="font-display text-[28px] leading-none">Ticket #{winner.number}</p>
            <p className="mt-2"><strong>{winner.user.firstName} {winner.user.lastName}</strong> · {winner.user.email} · {winner.user.phone ?? "no phone"} · {winner.user.town ?? "town not given"}</p>
            <p className="mt-1 text-[12px] text-muted">Source: {winner.source}. Contact within 48 hours; 14 days to claim; ID check before any prize or cash is released.</p>
            <form action={winnerEmailAction.bind(null, id)} className="mt-3"><Submit variant="ghost">Send winner email</Submit></form>
          </div>
        )}
      </Card>

      <Card title="STEP 4 — PUBLISH THE RESULT">
        {c.resultPublishedAt && <p className="mb-3 text-[13px]"><strong>Published {dateTime(c.resultPublishedAt)}</strong> — showing on /winners and the competition page.</p>}
        <form action={publishResultAction.bind(null, id)} className="grid gap-4 sm:grid-cols-3">
          <Input label="Winner first name" name="firstName" required defaultValue={c.winnerFirstName ?? ""} disabled={!closed || c.winnerTicket == null} />
          <Input label="Town" name="town" defaultValue={c.winnerTown ?? ""} disabled={!closed || c.winnerTicket == null} />
          <Input label="Draw video URL" name="videoUrl" type="url" defaultValue={c.drawVideoUrl ?? ""} placeholder="https://www.instagram.com/..." disabled={!closed || c.winnerTicket == null} />
          <div className="sm:col-span-3">
            <Submit>{c.resultPublishedAt ? "Update published result" : "Publish result"}</Submit>
            {(!closed || c.winnerTicket == null) && <p className="mt-2 text-[12px] text-muted">Available after close, once a winning ticket is recorded.</p>}
          </div>
        </form>
      </Card>

      <Card title="DRAW LOG">
        <div className="mb-3"><a className="underline" href={`/admin/export/drawlog/competition/${id}`}>Export draw log CSV</a> · <Link className="underline" href={`/admin/competitions/${id}/entries`}>Entries</Link></div>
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
