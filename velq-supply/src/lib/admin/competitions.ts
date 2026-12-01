import { randomInt } from "crypto";
import type { Competition, CompetitionStatus, Prisma } from "@prisma/client";
import type { Db } from "../db";
import { slugify } from "../format";
import { AdminError } from "./util";

export type CompetitionInput = {
  slug?: string | null;
  title: string;
  headline: string;
  cashHeadline?: string | null;
  valueLine?: string | null;
  valueScreenshot?: string | null;
  tagline?: string | null;
  prizeName: string;
  prizeDescription: string;
  prizeOptionsText: string;
  disclaimer: string;
  whyCopy: string;
  specTable: { label: string; value: string }[];
  faq: { q: string; a: string }[];
  stockProductId?: string | null;
  ticketPricePence: number;
  ticketCap: number;
  maxPerPerson: number;
  cashAlternativePence: number;
  opensAt?: Date | null;
  closesAt: Date;
  drawAt: Date;
  skillQuestion: string;
  skillOptions: string[];
  skillCorrectAnswer: string;
  isHero: boolean;
  status: CompetitionStatus;
};

/** Rules that protect entrants and the fairness of the draw. Frozen the moment a competition leaves DRAFT. */
export const LOCKED_FIELDS = ["ticketPricePence", "ticketCap", "maxPerPerson", "opensAt", "closesAt", "drawAt", "skillQuestion", "skillOptions", "skillCorrectAnswer"] as const;

const LABELS: Record<(typeof LOCKED_FIELDS)[number], string> = {
  ticketPricePence: "ticket price",
  ticketCap: "ticket cap",
  maxPerPerson: "max per person",
  opensAt: "opening time",
  closesAt: "closing time",
  drawAt: "draw time",
  skillQuestion: "skill question",
  skillOptions: "skill answers",
  skillCorrectAnswer: "correct answer",
};

export const STATUS_FLOW: Record<CompetitionStatus, CompetitionStatus[]> = {
  DRAFT: ["DRAFT", "LIVE", "ARCHIVED"],
  LIVE: ["LIVE", "CLOSED"],
  CLOSED: ["CLOSED", "ARCHIVED"], // DRAWN is set by publishing the result
  DRAWN: ["DRAWN", "ARCHIVED"],
  ARCHIVED: ["ARCHIVED"],
};

const same = (a: unknown, b: unknown) => {
  if (a instanceof Date || b instanceof Date) return (a as Date | null)?.getTime?.() === (b as Date | null)?.getTime?.();
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => x === b[i]);
  return (a ?? null) === (b ?? null);
};

export function lockedChanges(existing: Competition, input: Pick<CompetitionInput, (typeof LOCKED_FIELDS)[number]>) {
  if (existing.status === "DRAFT") return [];
  return LOCKED_FIELDS.filter((f) => !same(existing[f], input[f]));
}

function validate(input: CompetitionInput) {
  if (!input.title.trim() || !input.headline.trim() || !input.prizeName.trim()) throw new AdminError("Title, headline and prize name are required.");
  if (input.ticketPricePence < 1) throw new AdminError("Ticket price must be more than £0.");
  if (input.ticketCap < 1) throw new AdminError("Ticket cap must be at least 1.");
  if (input.maxPerPerson < 1 || input.maxPerPerson > input.ticketCap) throw new AdminError("Max per person must be between 1 and the ticket cap.");
  if (input.drawAt < input.closesAt) throw new AdminError("The draw can't be before the competition closes.");
  if (input.opensAt && input.opensAt >= input.closesAt) throw new AdminError("Opening time must be before closing time.");
  if (!input.skillQuestion.trim()) throw new AdminError("A skill question is required.");
  const opts = input.skillOptions.map((o) => o.trim()).filter(Boolean);
  if (opts.length < 3) throw new AdminError("Give at least 3 answer options.");
  if (new Set(opts).size !== opts.length) throw new AdminError("Answer options must all be different.");
  if (!opts.includes(input.skillCorrectAnswer.trim())) throw new AdminError("The correct answer must exactly match one of the options.");
}

async function uniqueSlug(db: Db, base: string, ignoreId?: string) {
  const root = slugify(base) || "competition";
  let slug = root;
  for (let i = 2; ; i++) {
    const hit = await db.competition.findUnique({ where: { slug } });
    if (!hit || hit.id === ignoreId) return slug;
    slug = `${root}-${i}`;
  }
}

function toData(input: CompetitionInput) {
  const { slug: _s, ...rest } = input;
  void _s;
  return {
    ...rest,
    skillOptions: input.skillOptions.map((o) => o.trim()).filter(Boolean),
    skillCorrectAnswer: input.skillCorrectAnswer.trim(),
    specTable: input.specTable as unknown as Prisma.InputJsonValue,
    faq: input.faq as unknown as Prisma.InputJsonValue,
  };
}

export async function createCompetition(db: Db, input: CompetitionInput, now = new Date()) {
  validate(input);
  if (input.status !== "DRAFT") throw new AdminError("New competitions start as DRAFT. Check everything, then set it LIVE.");
  const slug = await uniqueSlug(db, input.slug || input.title);
  return db.$transaction(async (tx) => {
    if (input.isHero) await tx.competition.updateMany({ where: { isHero: true }, data: { isHero: false } });
    void now;
    return tx.competition.create({ data: { ...toData(input), slug } });
  });
}

export async function updateCompetition(db: Db, id: string, input: CompetitionInput, now = new Date()) {
  const existing = await db.competition.findUniqueOrThrow({ where: { id } });
  validate(input);
  const changed = lockedChanges(existing, input);
  if (changed.length) {
    throw new AdminError(`This competition is ${existing.status}, so its rules are locked to protect entrants. You can't change: ${changed.map((c) => LABELS[c]).join(", ")}.`);
  }
  if (!STATUS_FLOW[existing.status].includes(input.status)) {
    if (["CLOSED", "DRAWN"].includes(existing.status) && input.status === "LIVE") {
      throw new AdminError("A closed competition can't be reopened or extended. Create a new competition instead.");
    }
    throw new AdminError(`Can't change status from ${existing.status} to ${input.status}.`);
  }
  let liveAt = existing.liveAt;
  if (input.status === "LIVE" && existing.status !== "LIVE") {
    if (input.closesAt <= now) throw new AdminError("The closing time has already passed — set a future closing time before going live.");
    liveAt ??= now;
  }
  if (existing.status !== "DRAFT" && input.slug && input.slug !== existing.slug) throw new AdminError("The page address (slug) can't change once a competition has gone live.");
  const slug = existing.status === "DRAFT" && input.slug && input.slug !== existing.slug ? await uniqueSlug(db, input.slug, id) : existing.slug;
  return db.$transaction(async (tx) => {
    if (input.isHero) await tx.competition.updateMany({ where: { isHero: true, id: { not: id } }, data: { isHero: false } });
    return tx.competition.update({ where: { id }, data: { ...toData(input), slug, liveAt } });
  });
}

export async function deleteCompetition(db: Db, id: string) {
  const c = await db.competition.findUniqueOrThrow({ where: { id }, include: { _count: { select: { tickets: true, orders: true, postalEntries: true } } } });
  if (c.status !== "DRAFT") throw new AdminError("Only a DRAFT competition can be deleted. Close or archive it instead — entries and draw records stay auditable forever.");
  if (c._count.tickets || c._count.orders || c._count.postalEntries) throw new AdminError("This competition has entries or orders, so it can't be deleted. Archive it instead.");
  await db.$transaction([
    db.skillAttempt.deleteMany({ where: { competitionId: id } }),
    db.drawLog.deleteMany({ where: { competitionId: id } }),
    db.liveCheckIn.updateMany({ where: { competitionId: id }, data: { competitionId: null } }),
    db.competition.delete({ where: { id } }),
  ]);
}

export async function setCompetitionImages(db: Db, id: string, images: string[]) {
  return db.competition.update({ where: { id }, data: { images } });
}

// ─── Draw ────────────────────────────────────────────────────────────────────

export async function generateRandomTicket(db: Db, competitionId: string, actor: string) {
  const tickets = await db.ticket.findMany({ where: { competitionId }, select: { number: true }, orderBy: { number: "asc" } });
  if (!tickets.length) throw new AdminError("No tickets allocated yet.");
  const index = randomInt(tickets.length);
  const number = tickets[index].number;
  await db.drawLog.create({ data: { competitionId, action: "random", actor, details: { number, poolSize: tickets.length, index } } });
  return number;
}

export async function recordWinningTicket(db: Db, competitionId: string, ticketNumber: number, actor: string) {
  const c = await db.competition.findUniqueOrThrow({ where: { id: competitionId } });
  const ticket = await db.ticket.findUnique({ where: { competitionId_number: { competitionId, number: ticketNumber } }, include: { user: true } });
  if (!ticket) throw new AdminError(`Ticket #${ticketNumber} wasn't allocated in this competition.`);
  const redraw = c.winnerTicket != null && c.winnerTicket !== ticketNumber;
  await db.drawLog.create({
    data: { competitionId, action: redraw ? "redraw-winner" : "record-winner", actor, details: { ticket: ticketNumber, userId: ticket.userId, previous: c.winnerTicket ?? null } },
  });
  return db.competition.update({
    where: { id: competitionId },
    data: {
      winnerTicket: ticketNumber,
      winnerFirstName: ticket.user.firstName,
      winnerTown: ticket.user.town,
      // A different winner must be re-published deliberately.
      ...(redraw ? { resultPublishedAt: null } : {}),
    },
  });
}

export async function publishCompetitionResult(db: Db, competitionId: string, p: { firstName: string; town: string; videoUrl?: string | null; actor: string }, now = new Date()) {
  const c = await db.competition.findUniqueOrThrow({ where: { id: competitionId } });
  if (c.closesAt > now) throw new AdminError("You can only publish a result after the competition has closed.");
  if (c.winnerTicket == null) throw new AdminError("Record the winning ticket first.");
  if (!p.firstName.trim()) throw new AdminError("Winner first name is required.");
  if (!["LIVE", "CLOSED", "DRAWN"].includes(c.status)) throw new AdminError(`Can't publish a result for a ${c.status} competition.`);
  const firstName = p.firstName.trim().split(/\s+/)[0];
  await db.drawLog.create({ data: { competitionId, action: "publish", actor: p.actor, details: { ticket: c.winnerTicket, firstName, town: p.town, videoUrl: p.videoUrl ?? null } } });
  return db.competition.update({
    where: { id: competitionId },
    data: { winnerFirstName: firstName, winnerTown: p.town.trim() || null, drawVideoUrl: p.videoUrl || null, resultPublishedAt: now, status: "DRAWN" },
  });
}
