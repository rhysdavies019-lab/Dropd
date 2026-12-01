"use server";
import type { GiveawayStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { adminAction, PUBLIC_PATHS } from "@/lib/admin/action";
import { createGiveaway, deleteGiveaway, publishGiveawayResult, updateGiveaway, type GiveawayInput } from "@/lib/admin/giveaways";
import { AdminError, optStr, str } from "@/lib/admin/util";
import { fromUkInput } from "@/lib/format";
import { drawGiveaway } from "@/lib/giveaway";
import { sendWinnerEmail } from "@/lib/email/templates";

function parse(fd: FormData): GiveawayInput {
  const status = str(fd.get("status")) as GiveawayStatus;
  if (!["DRAFT", "LIVE", "CLOSED", "DRAWN", "ARCHIVED"].includes(status)) throw new AdminError("Pick a status.");
  const closes = str(fd.get("closesAt"));
  const draw = str(fd.get("drawAt"));
  if (!closes || !draw) throw new AdminError("Close and draw times are required.");
  return {
    slug: optStr(fd.get("slug")),
    title: str(fd.get("title")),
    headline: str(fd.get("headline")),
    subheadline: str(fd.get("subheadline")),
    prizeName: str(fd.get("prizeName")),
    description: str(fd.get("description")),
    disclaimer: str(fd.get("disclaimer")),
    sizesOffered: str(fd.get("sizes")).split(/[,\n]/).map((s) => s.trim()).filter(Boolean),
    closesAt: fromUkInput(closes),
    drawAt: fromUkInput(draw),
    instagramPostUrl: optStr(fd.get("instagramPostUrl")),
    status,
  };
}

export async function createGiveawayAction(fd: FormData) {
  await requireAdmin();
  return adminAction("/admin/giveaways/new", async () => {
    const g = await createGiveaway(prisma, parse(fd));
    return { message: "Giveaway draft created. Add photos, then set it LIVE.", to: `/admin/giveaways/${g.id}` };
  });
}

export async function updateGiveawayAction(id: string, fd: FormData) {
  await requireAdmin();
  const g = await prisma.giveaway.findUniqueOrThrow({ where: { id } });
  return adminAction(`/admin/giveaways/${id}`, async () => {
    await updateGiveaway(prisma, id, parse(fd));
    return "Saved.";
  }, PUBLIC_PATHS.giveaway(g.slug));
}

export async function deleteGiveawayAction(id: string, fd: FormData) {
  await requireAdmin();
  return adminAction(`/admin/giveaways/${id}#danger`, async () => {
    if (fd.get("confirm") !== "on") throw new AdminError("Tick the confirmation box to delete.");
    await deleteGiveaway(prisma, id);
    return { message: "Giveaway deleted.", to: "/admin/giveaways" };
  }, PUBLIC_PATHS.giveaway());
}

export async function archiveGiveawayAction(id: string) {
  await requireAdmin();
  const g = await prisma.giveaway.findUniqueOrThrow({ where: { id } });
  return adminAction(`/admin/giveaways/${id}`, async () => {
    if (g.status === "LIVE") throw new AdminError("Close the giveaway before archiving it.");
    await prisma.giveaway.update({ where: { id }, data: { status: "ARCHIVED" } });
    return "Archived.";
  }, PUBLIC_PATHS.giveaway(g.slug));
}

export async function disqualifyAction(giveawayId: string, fd: FormData) {
  await requireAdmin();
  return adminAction(`/admin/giveaways/${giveawayId}/entries`, async (actor) => {
    const entryId = str(fd.get("entryId"));
    const e = await prisma.giveawayEntry.findUniqueOrThrow({ where: { id: entryId } });
    if (e.giveawayId !== giveawayId) throw new AdminError("Entry not in this giveaway.");
    const disqualified = !e.disqualified;
    await prisma.giveawayEntry.update({ where: { id: entryId }, data: { disqualified, disqualifyNote: disqualified ? optStr(fd.get("note")) ?? "Disqualified by admin" : null } });
    await prisma.drawLog.create({ data: { giveawayId, action: disqualified ? "disqualify" : "reinstate", actor, details: { entryId, handle: e.instagramHandle } } });
    return disqualified ? `@${e.instagramHandle} disqualified.` : `@${e.instagramHandle} reinstated.`;
  });
}

export async function drawGiveawayAction(id: string) {
  await requireAdmin();
  return adminAction(`/admin/giveaways/${id}/draw`, async (actor) => {
    const g = await prisma.giveaway.findUniqueOrThrow({ where: { id } });
    if (g.closesAt > new Date()) throw new AdminError("Entries are still open — draw after the close time.");
    const { winner, poolSize } = await drawGiveaway(prisma, id, actor);
    await prisma.giveaway.update({ where: { id }, data: { stepsVerified: false, winnerFirstName: winner.name.split(" ")[0], winnerTown: null, drawVideoUrl: g.resultPublishedAt ? g.drawVideoUrl : null, resultPublishedAt: null, status: "CLOSED" } });
    return `Drawn from ${poolSize} eligible entries: @${winner.instagramHandle}. Now verify they followed, tagged 2 and shared.`;
  });
}

export async function stepsVerifiedAction(id: string, fd: FormData) {
  await requireAdmin();
  return adminAction(`/admin/giveaways/${id}/draw`, async (actor) => {
    const g = await prisma.giveaway.findUniqueOrThrow({ where: { id } });
    if (!g.winnerEntryId) throw new AdminError("Draw a winner first.");
    const verified = fd.get("verified") === "on";
    await prisma.giveaway.update({ where: { id }, data: { stepsVerified: verified } });
    await prisma.drawLog.create({ data: { giveawayId: id, action: verified ? "steps-verified" : "steps-unverified", actor, details: { entryId: g.winnerEntryId } } });
    return verified ? "Steps verified." : "Verification cleared.";
  });
}

export async function publishGiveawayAction(id: string, fd: FormData) {
  await requireAdmin();
  const g = await prisma.giveaway.findUniqueOrThrow({ where: { id } });
  return adminAction(`/admin/giveaways/${id}/draw`, async (actor) => {
    const video = optStr(fd.get("videoUrl"));
    if (video && !/^https?:\/\//.test(video)) throw new AdminError("Video URL must start with https://");
    await publishGiveawayResult(prisma, id, { firstName: str(fd.get("firstName")), town: str(fd.get("town")), videoUrl: video, actor });
    return "Result published.";
  }, PUBLIC_PATHS.giveaway(g.slug));
}

export async function giveawayWinnerEmailAction(id: string) {
  await requireAdmin();
  return adminAction(`/admin/giveaways/${id}/draw`, async (actor) => {
    const g = await prisma.giveaway.findUniqueOrThrow({ where: { id } });
    if (!g.winnerEntryId) throw new AdminError("Draw a winner first.");
    const e = await prisma.giveawayEntry.findUniqueOrThrow({ where: { id: g.winnerEntryId } });
    await sendWinnerEmail({ to: e.email, name: e.name.split(" ")[0], prize: g.prizeName, isGiveaway: true });
    await prisma.drawLog.create({ data: { giveawayId: id, action: "winner-email", actor, details: { to: e.email } } });
    return `Winner email sent to ${e.email}.`;
  });
}
