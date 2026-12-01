import Link from "next/link";
import { notFound } from "next/navigation";
import type { Prisma, TicketSource } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { AdminTitle, Badge, Card, Flash, Input, one, SearchBar, Select, Submit, Table, Textarea, type SP } from "@/components/admin/ui";
import { dateTime, toUkInput } from "@/lib/format";
import { logPostalAction } from "../../actions";

export default async function CompetitionEntries({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const c = await prisma.competition.findUnique({ where: { id } });
  if (!c) notFound();
  const q = one(sp.q).trim();
  const source = one(sp.source);
  const where: Prisma.TicketWhereInput = { competitionId: id };
  if (source) where.source = source as TicketSource;
  if (q) {
    const n = parseInt(q.replace("#", ""), 10);
    where.OR = [
      ...(Number.isFinite(n) && /^#?\d+$/.test(q) ? [{ number: n }] : []),
      { user: { email: { contains: q, mode: "insensitive" } } },
      { user: { firstName: { contains: q, mode: "insensitive" } } },
      { user: { lastName: { contains: q, mode: "insensitive" } } },
    ];
  }
  const [tickets, counts, postal] = await Promise.all([
    prisma.ticket.findMany({ where, include: { user: true }, orderBy: { number: "asc" }, take: 500 }),
    prisma.ticket.groupBy({ by: ["source"], where: { competitionId: id }, _count: true }),
    prisma.postalEntry.findMany({ where: { competitionId: id }, orderBy: { createdAt: "desc" }, include: { tickets: true } }),
  ]);
  const count = (s: string) => counts.find((x) => x.source === s)?._count ?? 0;
  return (
    <>
      <AdminTitle title={`Entries — ${c.title}`} back={{ href: `/admin/competitions/${id}`, label: "Competition" }}>
        <a href={`/admin/export/entries/${id}`} className="btn min-h-[42px] px-4 text-[12px]">Export CSV</a>
        <Link href={`/admin/competitions/${id}/draw`} className="btn btn-ghost min-h-[42px] px-4 text-[12px]">Draw tool</Link>
      </AdminTitle>
      <Flash sp={sp} />
      <p className="mb-4 text-[13px]">{c.soldCount}/{c.ticketCap} allocated · Paid {count("PAID")} · Postal {count("POSTAL")} · Reward {count("REWARD")}</p>
      <Card title="TICKETS">
        <SearchBar action={`/admin/competitions/${id}/entries`} params={{ q }} placeholder="Name, email or ticket #">
          <Select label="Source" name="source" defaultValue={source} options={[["", "All"], ["PAID", "Paid"], ["POSTAL", "Postal"], ["REWARD", "Reward"]]} wrapClass="w-36" />
        </SearchBar>
        <Table head={["Ticket", "Name", "Email", "Source", "Allocated"]} empty="No tickets match.">
          {tickets.map((t) => (
            <tr key={t.id}>
              <td className="font-display text-[18px]">#{t.number}</td>
              <td>{[t.user.firstName, t.user.lastName].filter(Boolean).join(" ")}</td>
              <td className="break-all">{t.user.email}</td>
              <td><Badge tone={t.source === "PAID" ? "ink" : t.source === "POSTAL" ? "navy" : "gold"}>{t.source}</Badge></td>
              <td className="whitespace-nowrap">{dateTime(t.createdAt)}</td>
            </tr>
          ))}
        </Table>
        {tickets.length === 500 && <p className="mt-2 text-[12px] text-smoke">Showing the first 500 — use search or the CSV export for the full list.</p>}
      </Card>

      <Card title="LOG A POSTAL ENTRY" id="postal">
        <p className="mb-4 text-[13px] text-smoke">One unenclosed postcard = one ticket from the same pool, if it arrived before close, the answer is correct, and the email matches an 18+ registered account. Rejections are logged with the reason.</p>
        <form action={logPostalAction.bind(null, id)} className="grid gap-4 sm:grid-cols-2">
          <Input label="Full name" name="fullName" required />
          <Input label="Email (must match an account)" name="email" type="email" required />
          <Input label="Phone" name="phone" />
          <Input label="Skill answer (as written)" name="answer" required />
          <Textarea label="Postal address" name="address" rows={3} required wrapClass="sm:col-span-2" />
          <Input label="Received (UK time)" name="receivedAt" type="datetime-local" required defaultValue={toUkInput(new Date())} />
          <Input label="Notes" name="notes" />
          <div className="sm:col-span-2"><Submit>Log postcard</Submit></div>
        </form>
      </Card>

      <Card title={`POSTCARDS LOGGED (${postal.length})`}>
        <Table head={["Received", "Name", "Email", "Answer", "Result", "Logged by"]} empty="No postcards logged yet.">
          {postal.map((p) => (
            <tr key={p.id}>
              <td className="whitespace-nowrap">{dateTime(p.receivedAt)}</td>
              <td>{p.fullName}<p className="whitespace-pre-line text-[11px] text-smoke">{p.address}</p></td>
              <td className="break-all">{p.email}</td>
              <td>{p.answer} {p.correct ? "✓" : "✗"}</td>
              <td>{p.status === "ACCEPTED" ? <Badge tone="gold">Ticket #{p.tickets[0]?.number}</Badge> : <><Badge tone="red">Rejected</Badge><p className="text-[12px]">{p.rejectReason}</p></>}</td>
              <td className="break-all text-[12px]">{p.loggedBy}</td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
