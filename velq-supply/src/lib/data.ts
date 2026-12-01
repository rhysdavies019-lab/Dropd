import "server-only";
import { cache } from "react";
import { prisma } from "./db";
import { getSettings } from "./settings";
import { getHeroCompetition } from "./entries";

export const settingsCached = cache(() => getSettings());
export const heroCompetition = cache(() => getHeroCompetition());

export const liveGiveaway = cache(async () =>
  prisma.giveaway.findFirst({ where: { status: { in: ["LIVE", "CLOSED", "DRAWN"] } }, orderBy: [{ status: "asc" }, { drawAt: "desc" }] }),
);

export const giveawayCount = (id: string) => prisma.giveawayEntry.count({ where: { giveawayId: id } });

/** Published results for the winners wall — competitions and giveaways. Real data only. */
export async function publishedWinners(limit = 50) {
  const [comps, gives] = await Promise.all([
    prisma.competition.findMany({ where: { resultPublishedAt: { not: null } }, orderBy: { drawAt: "desc" }, take: limit }),
    prisma.giveaway.findMany({ where: { resultPublishedAt: { not: null } }, orderBy: { drawAt: "desc" }, take: limit }),
  ]);
  return [
    ...comps.map((c) => ({ id: c.id, kind: "competition" as const, prize: c.prizeName, firstName: c.winnerFirstName, town: c.winnerTown, ticket: c.winnerTicket, drawAt: c.drawAt, videoUrl: c.drawVideoUrl, image: c.images[0] })),
    ...gives.map((g) => ({ id: g.id, kind: "giveaway" as const, prize: g.prizeName, firstName: g.winnerFirstName, town: g.winnerTown, ticket: null, drawAt: g.drawAt, videoUrl: g.drawVideoUrl, image: g.images[0] })),
  ].sort((a, b) => b.drawAt.getTime() - a.drawAt.getTime());
}
