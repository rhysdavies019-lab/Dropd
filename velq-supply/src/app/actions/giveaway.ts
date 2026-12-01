"use server";
import { prisma } from "@/lib/db";
import { enterGiveaway, GiveawayError } from "@/lib/giveaway";

export type GiveawayFormState = { ok?: boolean; error?: string; already?: boolean; instagramPostUrl?: string | null; name?: string };

export async function enterGiveawayAction(_prev: GiveawayFormState, formData: FormData): Promise<GiveawayFormState> {
  const f = (k: string) => String(formData.get(k) ?? "");
  const on = (k: string) => formData.get(k) === "on";
  try {
    const entry = await enterGiveaway(prisma, {
      giveawayId: f("giveawayId"),
      name: f("name"),
      email: f("email"),
      instagram: f("instagram"),
      size: f("size"),
      ageConfirmed: on("age"),
      ukResident: on("uk"),
      termsAccepted: on("terms"),
      followed: on("followed"),
      marketingOptIn: on("marketing"),
    });
    const g = await prisma.giveaway.findUnique({ where: { id: entry.giveawayId } });
    return { ok: true, instagramPostUrl: g?.instagramPostUrl, name: entry.name.split(" ")[0] };
  } catch (e) {
    if (e instanceof GiveawayError) return { error: e.message, already: e.code === "duplicate" };
    console.error(e);
    return { error: "Something went wrong. Try again in a moment." };
  }
}
