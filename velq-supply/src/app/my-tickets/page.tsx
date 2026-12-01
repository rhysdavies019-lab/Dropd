import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { effectiveSpendLimit, monthlyCreditCardSpend, monthlyEntrySpend } from "@/lib/spend";
import { entryStreak } from "@/lib/badges";
import { drawDateLong, gbp } from "@/lib/format";
import { PageHeader, Empty } from "@/components/ui";
import { AccountNav } from "@/components/AccountNav";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My tickets", robots: { index: false } };

const SOURCE = { PAID: "Paid", POSTAL: "Postal", REWARD: "Free entry" } as const;

export default async function MyTickets() {
  const user = await requireUser("/my-tickets");
  const [tickets, settings, spent, creditSpent, streak, allTime] = await Promise.all([
    prisma.ticket.findMany({ where: { userId: user.id }, include: { competition: true }, orderBy: [{ competition: { drawAt: "desc" } }, { number: "asc" }] }),
    getSettings(),
    monthlyEntrySpend(prisma, user.id),
    monthlyCreditCardSpend(prisma, user.id),
    entryStreak(prisma, user.id),
    prisma.order.aggregate({ _sum: { totalPence: true }, where: { userId: user.id, kind: "TICKETS", status: "PAID" } }),
  ]);
  const limit = effectiveSpendLimit(user, settings);
  const groups = new Map<string, { c: (typeof tickets)[number]["competition"]; t: typeof tickets }>();
  for (const t of tickets) {
    const g = groups.get(t.competitionId) ?? { c: t.competition, t: [] };
    g.t.push(t);
    groups.set(t.competitionId, g);
  }

  return (
    <>
      <PageHeader eyebrow={`Signed in as ${user.email}`} title="My tickets" />
      <AccountNav active="/my-tickets" />
      <section className="wrap grid gap-10 py-10 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          {groups.size === 0 && (
            <Empty title="No tickets yet">
              <Link href="/competitions" className="btn mt-4">See live competitions</Link>
            </Empty>
          )}
          {[...groups.values()].map(({ c, t }) => {
            const status = c.resultPublishedAt ? "Result published" : c.status === "LIVE" && c.closesAt > new Date() ? "Live — draw to come" : "Closed — awaiting live draw";
            const won = c.resultPublishedAt && c.winnerTicket && t.some((x) => x.number === c.winnerTicket);
            return (
              <article key={c.id} className="border border-line rounded-2xl">
                <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line p-4">
                  <div>
                    <h2 className="text-[26px] leading-none"><Link href={`/competitions/${c.slug}`}>{c.title}</Link></h2>
                    <p className="eyebrow mt-2 text-muted">Draw {drawDateLong(c.drawAt)} · {status}</p>
                  </div>
                  {won && <span className="eyebrow bg-gold px-2 py-1">Winning ticket</span>}
                </header>
                <div className="p-4">
                  <ul className="flex flex-wrap gap-2">
                    {t.map((x) => (
                      <li key={x.id} className={`border-2 px-3 py-2 ${c.winnerTicket === x.number ? "border-gold bg-gold" : "border-line"} rounded-2xl`}>
                        <span className="tabular font-display text-[22px]">#{x.number}</span>
                        <span className="ml-2 text-[11px] uppercase tracking-wider text-muted">{SOURCE[x.source]}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-4 text-[14px]">
                    Odds: {t.length} of {c.soldCount} tickets sold{c.soldCount ? ` (${((t.length / c.soldCount) * 100).toFixed(1)}%)` : ""}. Cap {c.ticketCap}.
                    {c.resultPublishedAt && c.winnerTicket && ` Winning ticket: #${c.winnerTicket}.`}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
        <aside className="space-y-4">
          <div className="border border-line p-5 rounded-2xl">
            <p className="eyebrow text-muted">Spend this month</p>
            <p className="mt-2 font-display text-[40px] leading-none">{gbp(spent)}</p>
            <p className="mt-2 text-[13px]">Your limit: <strong>{gbp(limit)}</strong> a month. <Link href="/account#spend" className="underline">Change it</Link></p>
            <p className="mt-1 text-[13px]">On credit cards: {gbp(creditSpent)} of {gbp(settings.creditCardMonthlyCapPence)} cap.</p>
            <p className="mt-1 text-[13px] text-muted">All-time competition spend: {gbp(allTime._sum.totalPence ?? 0)}</p>
          </div>
          <div className="border border-line p-5 rounded-2xl">
            <p className="eyebrow text-muted">Entry streak</p>
            <p className="mt-2 font-display text-[40px] leading-none">{streak}</p>
            <p className="mt-2 text-[13px] text-muted">Consecutive draws entered. Just for fun — it never affects your odds.</p>
          </div>
          {user.freeEntryCredits > 0 && (
            <div className="border border-line bg-raised p-5 text-[14px] rounded-2xl">You have <strong>{user.freeEntryCredits}</strong> free entr{user.freeEntryCredits === 1 ? "y" : "ies"} from referrals. Use one on any live competition — the skill question still applies.</div>
          )}
          <p className="text-[12px] text-muted">Please play responsibly. Set a lower limit any time — it applies instantly.</p>
        </aside>
      </section>
    </>
  );
}
