import type { GiveawayStatus } from "@prisma/client";
import type { Db } from "../db";
import { slugify } from "../format";
import { AdminError } from "./util";

export type GiveawayInput = {
  slug?: string | null;
  title: string;
  headline: string;
  subheadline: string;
  prizeName: string;
  description: string;
  disclaimer: string;
  sizesOffered: string[];
  closesAt: Date;
  drawAt: Date;
  instagramPostUrl?: string | null;
  status: GiveawayStatus;
};

export const GIVEAWAY_FLOW: Record<GiveawayStatus, GiveawayStatus[]> = {
  DRAFT: ["DRAFT", "LIVE", "ARCHIVED"],
  LIVE: ["LIVE", "CLOSED"],
  CLOSED: ["CLOSED", "ARCHIVED"],
  DRAWN: ["DRAWN", "ARCHIVED"],
  ARCHIVED: ["ARCHIVED"],
};

function validate(i: GiveawayInput) {
  if (!i.title.trim() || !i.headline.trim() || !i.prizeName.trim()) throw new AdminError("Title, headline and prize are required.");
  if (!i.sizesOffered.length) throw new AdminError("Add at least one size.");
  if (i.drawAt < i.closesAt) throw new AdminError("The draw can't be before entries close.");
  if (i.instagramPostUrl && !/^https:\/\/(www\.)?instagram\.com\//i.test(i.instagramPostUrl)) throw new AdminError("The Instagram post URL should start with https://www.instagram.com/");
}

async function uniqueSlug(db: Db, base: string, ignoreId?: string) {
  const root = slugify(base) || "giveaway";
  let slug = root;
  for (let n = 2; ; n++) {
    const hit = await db.giveaway.findUnique({ where: { slug } });
    if (!hit || hit.id === ignoreId) return slug;
    slug = `${root}-${n}`;
  }
}

export async function createGiveaway(db: Db, input: GiveawayInput) {
  validate(input);
  if (input.status !== "DRAFT") throw new AdminError("New giveaways start as DRAFT.");
  const { slug: s, ...data } = input;
  return db.giveaway.create({ data: { ...data, slug: await uniqueSlug(db, s || input.title) } });
}

export async function updateGiveaway(db: Db, id: string, input: GiveawayInput, now = new Date()) {
  validate(input);
  const g = await db.giveaway.findUniqueOrThrow({ where: { id }, include: { _count: { select: { entries: true } } } });
  if (!GIVEAWAY_FLOW[g.status].includes(input.status)) {
    if (["CLOSED", "DRAWN"].includes(g.status) && input.status === "LIVE") throw new AdminError("A closed giveaway can't be reopened. Create a new one instead.");
    throw new AdminError(`Can't change status from ${g.status} to ${input.status}.`);
  }
  if (g.status !== "DRAFT" && (g.closesAt.getTime() !== input.closesAt.getTime() || g.drawAt.getTime() !== input.drawAt.getTime())) {
    throw new AdminError("Close and draw dates are locked once a giveaway has gone live.");
  }
  if (input.status === "LIVE" && g.status !== "LIVE" && input.closesAt <= now) throw new AdminError("Set a future closing time before going live.");
  const removedSizes = g.sizesOffered.filter((s) => !input.sizesOffered.includes(s));
  if (g._count.entries && removedSizes.length) {
    const used = await db.giveawayEntry.count({ where: { giveawayId: id, size: { in: removedSizes } } });
    if (used) throw new AdminError(`Entrants have already picked size(s) ${removedSizes.join(", ")} — they can't be removed.`);
  }
  const { slug: s, ...data } = input;
  const slug = g.status === "DRAFT" && s && s !== g.slug ? await uniqueSlug(db, s, id) : g.slug;
  return db.giveaway.update({ where: { id }, data: { ...data, slug } });
}

export async function deleteGiveaway(db: Db, id: string) {
  const g = await db.giveaway.findUniqueOrThrow({ where: { id }, include: { _count: { select: { entries: true } } } });
  if (g._count.entries) throw new AdminError("This giveaway has entries, so it can't be deleted. Archive it instead.");
  await db.$transaction([db.drawLog.deleteMany({ where: { giveawayId: id } }), db.giveaway.delete({ where: { id } })]);
}

export async function publishGiveawayResult(db: Db, id: string, p: { firstName: string; town: string; videoUrl?: string | null; actor: string }, now = new Date()) {
  const g = await db.giveaway.findUniqueOrThrow({ where: { id } });
  if (g.closesAt > now) throw new AdminError("You can only publish after the giveaway has closed.");
  if (!g.winnerEntryId) throw new AdminError("Draw a winner first.");
  if (!g.stepsVerified) throw new AdminError("Tick “steps verified” (followed, tagged 2, shared) before publishing.");
  if (!p.firstName.trim()) throw new AdminError("Winner first name is required.");
  const firstName = p.firstName.trim().split(/\s+/)[0];
  await db.drawLog.create({ data: { giveawayId: id, action: "publish", actor: p.actor, details: { entryId: g.winnerEntryId, firstName, town: p.town } } });
  return db.giveaway.update({ where: { id }, data: { winnerFirstName: firstName, winnerTown: p.town.trim() || null, drawVideoUrl: p.videoUrl || null, resultPublishedAt: now, status: "DRAWN" } });
}
