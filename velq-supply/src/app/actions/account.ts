"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { effectiveSpendLimit } from "@/lib/spend";

export type AccountState = { ok?: boolean; error?: string; message?: string };

const profileSchema = z.object({
  firstName: z.string().trim().min(1, "Enter your first name.").max(60),
  lastName: z.string().trim().min(1, "Enter your last name.").max(60),
  phone: z.string().trim().max(30).optional(),
  town: z.string().trim().max(60).optional(),
  dob: z.string().optional(),
});

export async function updateProfile(_prev: AccountState, formData: FormData): Promise<AccountState> {
  const user = await requireUser("/account");
  const parsed = profileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const d = parsed.data;
  let dob = user.dob;
  if (d.dob && !user.dob) {
    const parsedDob = new Date(`${d.dob}T00:00:00Z`);
    if (!Number.isNaN(parsedDob.getTime())) dob = parsedDob;
  }
  await prisma.user.update({
    where: { id: user.id },
    data: {
      firstName: d.firstName,
      lastName: d.lastName,
      phone: d.phone || null,
      town: d.town || null,
      dob,
      entryWallOptIn: formData.get("entryWallOptIn") === "on",
      marketingOptIn: formData.get("marketingOptIn") === "on",
    },
  });
  revalidatePath("/account");
  return { ok: true, message: "Saved." };
}

/** Lowering a limit is instant. Raising it takes effect after 24 hours (cooling-off). */
export async function updateSpendLimit(_prev: AccountState, formData: FormData): Promise<AccountState> {
  const user = await requireUser("/account");
  const pounds = Number(String(formData.get("limit") || "").replace(/[£,\s]/g, ""));
  if (!Number.isFinite(pounds) || pounds < 0 || pounds > 2000) return { error: "Enter a monthly limit between £0 and £2,000." };
  const pence = Math.round(pounds * 100);
  const settings = await getSettings();
  const current = effectiveSpendLimit(user, settings);
  if (pence <= current) {
    await prisma.user.update({ where: { id: user.id }, data: { spendLimitPence: pence, pendingSpendLimitPence: null, pendingSpendLimitAt: null } });
    revalidatePath("/account");
    revalidatePath("/my-tickets");
    return { ok: true, message: `Done — your monthly limit is now £${pounds.toFixed(2)}, effective immediately.` };
  }
  await prisma.user.update({
    where: { id: user.id },
    data: { spendLimitPence: current, pendingSpendLimitPence: pence, pendingSpendLimitAt: new Date(Date.now() + 24 * 3600_000) },
  });
  revalidatePath("/account");
  return { ok: true, message: `Increase to £${pounds.toFixed(2)} requested. It takes effect in 24 hours.` };
}
