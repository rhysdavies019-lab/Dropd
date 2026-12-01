import "server-only";
import { prisma } from "./db";

export type ActivityItem = { id: string; who: string; what: string; at: Date; kind: "tickets" | "giveaway" | "winner" };

/**
 * Real events only, newest first. A first name is shown only for people who opted in to the
 * entry wall; everyone else is "Someone". Giveaway entrants are always anonymous.
 */
export async function recentActivity(limit = 14): Promise<ActivityItem[]> {
  const since = new Date(Date.now() - 14 * 86400_000);
  const [orders, entries, winners] = await Promise.all([
    prisma.order.findMany({
      where: { kind: "TICKETS", status: "PAID", paidAt: { gte: since } },
      orderBy: { paidAt: "desc" },
      take: limit,
      select: { id: true, ticketQty: true, paidAt: true, user: { select: { firstName: true, town: true, entryWallOptIn: true } }, competition: { select: { title: true } } },
    }),
    prisma.giveawayEntry.findMany({ where: { createdAt: { gte: since } }, orderBy: { createdAt: "desc" }, take: limit, select: { id: true, createdAt: true, giveaway: { select: { prizeName: true } } } }),
    prisma.competition.findMany({ where: { resultPublishedAt: { gte: since } }, select: { id: true, winnerFirstName: true, winnerTown: true, prizeName: true, resultPublishedAt: true } }),
  ]);
  const items: ActivityItem[] = [
    ...orders.map((o) => ({
      id: `o-${o.id}`,
      who: o.user?.entryWallOptIn && o.user.firstName ? `${o.user.firstName}${o.user.town ? ` from ${o.user.town}` : ""}` : "Someone",
      what: `grabbed ${o.ticketQty} ticket${o.ticketQty === 1 ? "" : "s"}`,
      at: o.paidAt!,
      kind: "tickets" as const,
    })),
    ...entries.map((e) => ({ id: `g-${e.id}`, who: "Someone", what: "entered the free giveaway", at: e.createdAt, kind: "giveaway" as const })),
    ...winners.map((w) => ({ id: `w-${w.id}`, who: `${w.winnerFirstName}${w.winnerTown ? ` from ${w.winnerTown}` : ""}`, what: `won the ${w.prizeName}`, at: w.resultPublishedAt!, kind: "winner" as const })),
  ];
  return items.sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, limit);
}

export function ago(d: Date, now = new Date()) {
  const s = Math.max(1, Math.floor((now.getTime() - d.getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}
