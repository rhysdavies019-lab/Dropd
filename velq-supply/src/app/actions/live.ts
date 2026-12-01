"use server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { awardLiveBadge } from "@/lib/badges";
import { ukDateKey } from "@/lib/format";
import { getHeroCompetition } from "@/lib/entries";
import { liveWindow } from "@/app/live/phase";

export type LiveActionState = { ok?: boolean; error?: string; message?: string };

/** Check in during the live window → Live Draw Attendee badge. One check-in per user per draw night. */
export async function checkIn(_prev: LiveActionState, _fd: FormData): Promise<LiveActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Log in to check in." };
  const settings = await getSettings();
  const w = liveWindow(settings.liveDrawAt);
  if (w.phase !== "live") return { error: "Check-in opens 30 minutes before the live draw." };
  const hero = await getHeroCompetition();
  const drawDate = ukDateKey(settings.liveDrawAt);
  await prisma.liveCheckIn.upsert({
    where: { userId_drawDate: { userId: user.id, drawDate } },
    update: {},
    create: { userId: user.id, drawDate, competitionId: hero?.id },
  });
  await awardLiveBadge(prisma, user.id);
  revalidatePath("/live");
  return { ok: true, message: "You're checked in. Live Draw Attendee badge added to your account." };
}

/** Opt in or out of the first-name entry wall. */
export async function setEntryWall(_prev: LiveActionState, fd: FormData): Promise<LiveActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Log in first." };
  const on = fd.get("optIn") === "on";
  await prisma.user.update({ where: { id: user.id }, data: { entryWallOptIn: on } });
  revalidatePath("/live");
  return { ok: true, message: on ? "Your first name is on the entry wall." : "You're off the entry wall." };
}
