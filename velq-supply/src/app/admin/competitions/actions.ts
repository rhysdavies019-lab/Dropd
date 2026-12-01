"use server";
import type { Competition, CompetitionStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { adminAction, PUBLIC_PATHS } from "@/lib/admin/action";
import { createCompetition, deleteCompetition, generateRandomTicket, publishCompetitionResult, recordWinningTicket, updateCompetition, type CompetitionInput } from "@/lib/admin/competitions";
import { AdminError, intField, optStr, poundsToPence, requiredPence, str } from "@/lib/admin/util";
import { fromUkInput } from "@/lib/format";
import { logPostalEntry } from "@/lib/fulfilment";
import { sendWinnerEmail } from "@/lib/email/templates";

const date = (v: FormDataEntryValue | null, field: string, optional = false) => {
  const s = str(v);
  if (!s) {
    if (optional) return null;
    throw new AdminError(`${field} is required.`);
  }
  return fromUkInput(s);
};

/** Disabled (locked) inputs aren't posted — fall back to the stored value. A posted, changed value is rejected by the rule lock. */
function parse(fd: FormData, existing?: Competition): CompetitionInput {
  const has = (k: string) => fd.has(k);
  const keep = <T,>(k: string, fallback: T | undefined, parser: () => T): T => (existing && !has(k) ? (fallback as T) : parser());

  const options = keep("skillOption", existing?.skillOptions, () => fd.getAll("skillOption").map((o) => str(o)).filter(Boolean));
  const correct = keep("skillCorrect", existing?.skillCorrectAnswer, () => {
    const idx = Number(str(fd.get("skillCorrect")));
    const raw = fd.getAll("skillOption").map((o) => str(o));
    if (!Number.isInteger(idx) || !raw[idx]) throw new AdminError("Pick which option is the correct answer.");
    return raw[idx];
  });
  const labels = fd.getAll("specLabel").map(str);
  const values = fd.getAll("specValue").map(str);
  const qs = fd.getAll("faqQ").map(str);
  const as = fd.getAll("faqA").map(str);
  const status = str(fd.get("status")) as CompetitionStatus;
  if (!["DRAFT", "LIVE", "CLOSED", "DRAWN", "ARCHIVED"].includes(status)) throw new AdminError("Pick a status.");

  return {
    slug: optStr(fd.get("slug")),
    title: str(fd.get("title")),
    headline: str(fd.get("headline")),
    cashHeadline: optStr(fd.get("cashHeadline")),
    valueLine: optStr(fd.get("valueLine")),
    valueScreenshot: optStr(fd.get("valueScreenshot")),
    tagline: optStr(fd.get("tagline")),
    prizeName: str(fd.get("prizeName")),
    prizeDescription: str(fd.get("prizeDescription")),
    prizeOptionsText: str(fd.get("prizeOptionsText")),
    disclaimer: str(fd.get("disclaimer")),
    whyCopy: str(fd.get("whyCopy")),
    specTable: labels.map((label, i) => ({ label, value: values[i] ?? "" })).filter((r) => r.label && r.value),
    faq: qs.map((q, i) => ({ q, a: as[i] ?? "" })).filter((r) => r.q && r.a),
    stockProductId: optStr(fd.get("stockProductId")),
    ticketPricePence: keep("ticketPrice", existing?.ticketPricePence, () => requiredPence(fd.get("ticketPrice"), "Ticket price")),
    ticketCap: keep("ticketCap", existing?.ticketCap, () => intField(fd.get("ticketCap"), "Ticket cap", { min: 1 })!),
    maxPerPerson: keep("maxPerPerson", existing?.maxPerPerson, () => intField(fd.get("maxPerPerson"), "Max per person", { min: 1 })!),
    cashAlternativePence: poundsToPence(fd.get("cashAlternative"), "Cash alternative") ?? 0,
    opensAt: keep("opensAt", existing?.opensAt, () => date(fd.get("opensAt"), "Opens", true)),
    closesAt: keep("closesAt", existing?.closesAt, () => date(fd.get("closesAt"), "Closes")!),
    drawAt: keep("drawAt", existing?.drawAt, () => date(fd.get("drawAt"), "Draw")!),
    skillQuestion: keep("skillQuestion", existing?.skillQuestion, () => str(fd.get("skillQuestion"))),
    skillOptions: options,
    skillCorrectAnswer: correct,
    isHero: fd.get("isHero") === "on",
    status,
  };
}

export async function createCompetitionAction(fd: FormData) {
  await requireAdmin();
  return adminAction("/admin/competitions/new", async () => {
    const c = await createCompetition(prisma, parse(fd));
    return { message: "Draft created. Add photos, check every rule, then set it LIVE.", to: `/admin/competitions/${c.id}` };
  });
}

export async function updateCompetitionAction(id: string, fd: FormData) {
  await requireAdmin();
  const existing = await prisma.competition.findUniqueOrThrow({ where: { id } });
  return adminAction(`/admin/competitions/${id}`, async () => {
    const c = await updateCompetition(prisma, id, parse(fd, existing));
    return c.status === "LIVE" && existing.status !== "LIVE" ? "Competition is LIVE. Rules are now locked." : "Saved.";
  }, PUBLIC_PATHS.comps(existing.slug));
}

export async function deleteCompetitionAction(id: string, fd: FormData) {
  await requireAdmin();
  return adminAction(`/admin/competitions/${id}#danger`, async () => {
    if (fd.get("confirm") !== "on") throw new AdminError("Tick the confirmation box to delete.");
    await deleteCompetition(prisma, id);
    return { message: "Draft deleted.", to: "/admin/competitions" };
  }, PUBLIC_PATHS.comps());
}

export async function archiveCompetitionAction(id: string) {
  await requireAdmin();
  const c = await prisma.competition.findUniqueOrThrow({ where: { id } });
  return adminAction(`/admin/competitions/${id}`, async () => {
    if (c.status === "LIVE") throw new AdminError("Close the competition before archiving it.");
    await prisma.competition.update({ where: { id }, data: { status: "ARCHIVED", isHero: false } });
    return "Archived.";
  }, PUBLIC_PATHS.comps(c.slug));
}

export async function logPostalAction(competitionId: string, fd: FormData) {
  await requireAdmin();
  return adminAction(`/admin/competitions/${competitionId}/entries#postal`, async (actor) => {
    const received = str(fd.get("receivedAt"));
    if (!received) throw new AdminError("Enter when the postcard arrived.");
    if (!str(fd.get("fullName")) || !str(fd.get("email"))) throw new AdminError("Name and email are required.");
    const res = await logPostalEntry(prisma, {
      competitionId,
      fullName: str(fd.get("fullName")),
      address: str(fd.get("address")),
      email: str(fd.get("email")),
      phone: str(fd.get("phone")),
      answer: str(fd.get("answer")),
      receivedAt: fromUkInput(received),
      loggedBy: actor,
      notes: optStr(fd.get("notes")) ?? undefined,
    });
    return res.number ? `Postcard accepted — ticket #${res.number} allocated and emailed.` : `Postcard logged as REJECTED: ${res.entry.rejectReason}`;
  }, PUBLIC_PATHS.comps());
}

export async function randomTicketAction(competitionId: string) {
  await requireAdmin();
  return adminAction(`/admin/competitions/${competitionId}/draw`, async (actor) => {
    const n = await generateRandomTicket(prisma, competitionId, actor);
    return `Random ticket generated (logged): #${n}`;
  });
}

export async function recordWinnerAction(competitionId: string, fd: FormData) {
  await requireAdmin();
  return adminAction(`/admin/competitions/${competitionId}/draw`, async (actor) => {
    const n = intField(fd.get("ticket"), "Winning ticket", { min: 1 })!;
    await recordWinningTicket(prisma, competitionId, n, actor);
    return `Ticket #${n} recorded. Check the winner details, then publish.`;
  });
}

export async function publishResultAction(competitionId: string, fd: FormData) {
  await requireAdmin();
  const c = await prisma.competition.findUniqueOrThrow({ where: { id: competitionId } });
  return adminAction(`/admin/competitions/${competitionId}/draw`, async (actor) => {
    const video = optStr(fd.get("videoUrl"));
    if (video && !/^https?:\/\//.test(video)) throw new AdminError("Video URL must start with https://");
    await publishCompetitionResult(prisma, competitionId, { firstName: str(fd.get("firstName")), town: str(fd.get("town")), videoUrl: video, actor });
    return "Result published to /winners and the competition page.";
  }, PUBLIC_PATHS.comps(c.slug));
}

export async function winnerEmailAction(competitionId: string) {
  await requireAdmin();
  return adminAction(`/admin/competitions/${competitionId}/draw`, async (actor) => {
    const c = await prisma.competition.findUniqueOrThrow({ where: { id: competitionId } });
    if (c.winnerTicket == null) throw new AdminError("Record the winning ticket first.");
    const t = await prisma.ticket.findUniqueOrThrow({ where: { competitionId_number: { competitionId, number: c.winnerTicket } }, include: { user: true } });
    await sendWinnerEmail({ to: t.user.email, name: t.user.firstName || "Winner", prize: c.prizeName, cashAlternativePence: c.cashAlternativePence, isGiveaway: false, ticket: c.winnerTicket });
    await prisma.drawLog.create({ data: { competitionId, action: "winner-email", actor, details: { to: t.user.email, ticket: c.winnerTicket } } });
    return `Winner email sent to ${t.user.email}.`;
  });
}
