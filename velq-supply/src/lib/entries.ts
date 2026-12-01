import type { Competition, User } from "@prisma/client";
import { prisma, type Db, type Tx } from "./db";
import { ageOn } from "./format";
import { getSettings } from "./settings";
import { effectiveSpendLimit, monthlyEntrySpend } from "./spend";

export class EntryError extends Error {
  constructor(public code: string, message: string) {
    super(message);
  }
}

export function isOpen(c: Pick<Competition, "status" | "closesAt" | "opensAt">, now = new Date()) {
  return c.status === "LIVE" && c.closesAt > now && (!c.opensAt || c.opensAt <= now);
}

export async function userTicketCount(db: Db | Tx, competitionId: string, userId: string) {
  return db.ticket.count({ where: { competitionId, userId } });
}

/** Every rule checked before a skill question is served or a checkout is created. */
export async function assertCanEnter(
  db: Db | Tx,
  p: { user: User; competition: Competition; qty: number; now?: Date; paid?: boolean },
) {
  const now = p.now ?? new Date();
  const { user, competition: c, qty } = p;
  if (user.blocked) throw new EntryError("blocked", "This account can't enter competitions.");
  if (!isOpen(c, now)) throw new EntryError("closed", "This competition is closed.");
  if (!user.dob) throw new EntryError("dob", "Add your date of birth to enter.");
  if (ageOn(user.dob, now) < 18) throw new EntryError("under18", "You must be 18 or over to enter.");
  if (!user.firstName || !user.lastName || !user.phone) throw new EntryError("profile", "Add your full name and phone number to enter.");
  if (!Number.isInteger(qty) || qty < 1) throw new EntryError("qty", "Choose at least one ticket.");
  if (qty > c.maxPerPerson) throw new EntryError("max", `Max ${c.maxPerPerson} per person.`);
  const remaining = c.ticketCap - c.soldCount;
  if (remaining <= 0) throw new EntryError("soldout", "Sold out.");
  if (qty > remaining) throw new EntryError("remaining", `Only ${remaining} ticket${remaining === 1 ? "" : "s"} left.`);
  const mine = await userTicketCount(db, c.id, user.id);
  if (mine + qty > c.maxPerPerson) {
    const left = Math.max(0, c.maxPerPerson - mine);
    throw new EntryError("max", left ? `You can buy ${left} more (max ${c.maxPerPerson} per person).` : `You've reached the max of ${c.maxPerPerson} tickets.`);
  }
  if (p.paid !== false) {
    const settings = await getSettings(db);
    const limit = effectiveSpendLimit(user, settings, now);
    const spent = await monthlyEntrySpend(db, user.id, now);
    if (spent + qty * c.ticketPricePence > limit) {
      throw new EntryError("spendlimit", "This would take you over your monthly spend limit. You can change it in your account.");
    }
  }
}

export function shuffle<T>(arr: T[], rand = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Creates a logged skill attempt with options in a fresh random order for this entrant. */
export async function createSkillAttempt(db: Db | Tx, user: User, c: Competition, now = new Date()) {
  const settings = await getSettings(db);
  const lastWrong = await db.skillAttempt.findFirst({
    where: { userId: user.id, competitionId: c.id, correct: false },
    orderBy: { answeredAt: "desc" },
  });
  if (lastWrong?.answeredAt) {
    const until = new Date(lastWrong.answeredAt.getTime() + settings.skillRetryCooldownHours * 3600_000);
    if (until > now) throw new EntryError("cooldown", "That answer was wrong, so this entry didn't go through. You can try again later.");
  }
  return db.skillAttempt.create({
    data: {
      userId: user.id,
      competitionId: c.id,
      question: c.skillQuestion,
      options: shuffle(c.skillOptions),
      correctAnswer: c.skillCorrectAnswer,
    },
  });
}

/** Records the answer. Returns true only for a correct, fresh, unanswered attempt owned by this user. */
export async function answerSkillAttempt(db: Db | Tx, p: { attemptId: string; userId: string; answer: string; now?: Date }) {
  const now = p.now ?? new Date();
  const attempt = await db.skillAttempt.findUnique({ where: { id: p.attemptId } });
  if (!attempt || attempt.userId !== p.userId) throw new EntryError("attempt", "That question has expired. Start again.");
  if (attempt.answeredAt) throw new EntryError("answered", "That question has already been answered. Start again.");
  if (now.getTime() - attempt.createdAt.getTime() > 30 * 60_000) throw new EntryError("expired", "That question has expired. Start again.");
  if (!attempt.options.includes(p.answer)) throw new EntryError("answer", "Choose one of the answers.");
  const correct = p.answer === attempt.correctAnswer;
  await db.skillAttempt.update({ where: { id: attempt.id }, data: { chosenAnswer: p.answer, correct, answeredAt: now } });
  return { correct, attempt };
}

export async function getHeroCompetition(db: Db = prisma) {
  return (
    (await db.competition.findFirst({ where: { isHero: true, status: { in: ["LIVE", "CLOSED", "DRAWN"] } }, orderBy: { drawAt: "desc" } })) ??
    (await db.competition.findFirst({ where: { status: "LIVE" }, orderBy: { drawAt: "asc" } }))
  );
}
