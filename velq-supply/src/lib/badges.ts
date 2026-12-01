import type { BadgeType } from "@prisma/client";
import type { Db, Tx } from "./db";

export const BADGES: Record<BadgeType, { label: string; blurb: string }> = {
  FIRST_ENTRY: { label: "First Entry", blurb: "Entered your first Velq draw." },
  MULTI_DRAW: { label: "Multi-Draw", blurb: "Entered two or more different draws." },
  LIVE_DRAW_ATTENDEE: { label: "Live Draw Attendee", blurb: "Checked in during a live draw." },
  EARLY_BIRD: { label: "Early Bird", blurb: "Entered within 24 hours of a draw going live." },
};

async function award(db: Db | Tx, userId: string, type: BadgeType) {
  await db.badge.upsert({ where: { userId_type: { userId, type } }, update: {}, create: { userId, type } });
}

/** Called after tickets are allocated. Badges carry no cash value and no prize advantage. */
export async function awardEntryBadges(db: Db | Tx, p: { userId: string; competitionLiveAt: Date | null; at: Date }) {
  await award(db, p.userId, "FIRST_ENTRY");
  const comps = await db.ticket.findMany({ where: { userId: p.userId }, distinct: ["competitionId"], select: { competitionId: true } });
  if (comps.length >= 2) await award(db, p.userId, "MULTI_DRAW");
  if (p.competitionLiveAt && p.at.getTime() - p.competitionLiveAt.getTime() <= 24 * 3600_000) await award(db, p.userId, "EARLY_BIRD");
}

export async function awardLiveBadge(db: Db | Tx, userId: string) {
  await award(db, userId, "LIVE_DRAW_ATTENDEE");
}

/** Consecutive draws entered, counting back from the most recent draw. Live draws not yet entered are skipped. */
export async function entryStreak(db: Db | Tx, userId: string) {
  const comps = await db.competition.findMany({
    where: { status: { in: ["LIVE", "CLOSED", "DRAWN"] } },
    orderBy: { drawAt: "desc" },
    select: { id: true, status: true },
  });
  const entered = new Set(
    (await db.ticket.findMany({ where: { userId }, distinct: ["competitionId"], select: { competitionId: true } })).map((t) => t.competitionId),
  );
  let streak = 0;
  for (const c of comps) {
    if (entered.has(c.id)) streak++;
    else if (c.status === "LIVE") continue;
    else break;
  }
  return streak;
}
