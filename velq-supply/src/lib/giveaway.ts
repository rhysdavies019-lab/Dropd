import { randomInt } from "crypto";
import { Prisma } from "@prisma/client";
import type { Db } from "./db";
import { normaliseEmail, normaliseHandle } from "./format";
import { sendGiveawayConfirmation } from "./email/templates";

export class GiveawayError extends Error {
  constructor(public code: string, message: string) {
    super(message);
  }
}

export type GiveawayEntryInput = {
  giveawayId: string;
  name: string;
  email: string;
  instagram: string;
  size: string;
  ageConfirmed: boolean;
  ukResident: boolean;
  termsAccepted: boolean;
  followed: boolean;
  marketingOptIn: boolean;
  now?: Date;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Free entry. No payment, no Stripe, no order, no skill question — and it never touches shop stock. */
export async function enterGiveaway(db: Db, input: GiveawayEntryInput) {
  const now = input.now ?? new Date();
  const g = await db.giveaway.findUnique({ where: { id: input.giveawayId } });
  if (!g || g.status !== "LIVE" || g.closesAt <= now) throw new GiveawayError("closed", "This giveaway is closed.");
  const name = input.name.trim();
  const email = normaliseEmail(input.email);
  const handle = normaliseHandle(input.instagram);
  if (name.length < 2) throw new GiveawayError("name", "Enter your name.");
  if (!EMAIL_RE.test(email)) throw new GiveawayError("email", "Enter a valid email.");
  if (!/^[a-z0-9._]{1,30}$/.test(handle)) throw new GiveawayError("instagram", "Enter your Instagram handle.");
  if (!g.sizesOffered.includes(input.size)) throw new GiveawayError("size", "Pick a size.");
  if (!input.ageConfirmed || !input.ukResident || !input.termsAccepted || !input.followed) {
    throw new GiveawayError("ticks", "Tick each box to confirm you're eligible.");
  }

  const dupe = await db.giveawayEntry.findFirst({
    where: { giveawayId: g.id, OR: [{ emailNormalized: email }, { instagramHandle: handle }] },
  });
  if (dupe) throw new GiveawayError("duplicate", "You are already entered.");

  let entry;
  try {
    entry = await db.giveawayEntry.create({
      data: {
        giveawayId: g.id,
        name,
        email: input.email.trim(),
        emailNormalized: email,
        instagramHandle: handle,
        size: input.size,
        ageConfirmed: true,
        ukResident: true,
        termsAccepted: true,
        followed: true,
        marketingOptIn: input.marketingOptIn,
        createdAt: now,
      },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new GiveawayError("duplicate", "You are already entered.");
    throw e;
  }
  if (input.marketingOptIn) {
    await db.emailSubscriber.upsert({
      where: { email_list: { email, list: "GIVEAWAY" } },
      update: {},
      create: { email, list: "GIVEAWAY", source: `giveaway:${g.slug}` },
    });
  }
  await sendGiveawayConfirmation({ to: entry.email, name, prize: g.prizeName, size: entry.size, drawAt: g.drawAt, slug: g.slug, instagramPostUrl: g.instagramPostUrl });
  return entry;
}

/** Random draw over eligible entries (crypto RNG). Previous winners and disqualified entries are excluded — supports redraws. */
export async function drawGiveaway(db: Db, giveawayId: string, actor: string) {
  const g = await db.giveaway.findUniqueOrThrow({ where: { id: giveawayId } });
  const previous = await db.drawLog.findMany({ where: { giveawayId, action: "draw" } });
  const excluded = previous.map((l) => (l.details as { entryId?: string }).entryId).filter(Boolean) as string[];
  const pool = await db.giveawayEntry.findMany({
    where: { giveawayId, disqualified: false, id: { notIn: excluded } },
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, instagramHandle: true, size: true },
  });
  if (!pool.length) throw new GiveawayError("empty", "No eligible entries left to draw.");
  const index = randomInt(pool.length);
  const winner = pool[index];
  await db.drawLog.create({
    data: { giveawayId, action: "draw", actor, details: { entryId: winner.id, poolSize: pool.length, index, redraw: excluded.length > 0 } },
  });
  await db.giveaway.update({ where: { id: g.id }, data: { winnerEntryId: winner.id, status: g.status === "DRAWN" ? "DRAWN" : "CLOSED" } });
  return { winner, poolSize: pool.length };
}
