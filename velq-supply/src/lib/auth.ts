import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { Prisma } from "@prisma/client";
import { createHash, randomBytes } from "crypto";
import { prisma } from "./db";
import { supabaseServer } from "./supabase/server";
import { devAuthEnabled, supabaseConfigured } from "./supabase/config";

export const DEV_COOKIE = "velq_dev_user";
export const REF_COOKIE = "velq_ref";

type AuthIdentity = { id: string; email: string; meta: Record<string, unknown> };

async function getIdentity(): Promise<AuthIdentity | null> {
  if (supabaseConfigured()) {
    const supabase = await supabaseServer();
    const { data } = await supabase.auth.getUser();
    if (data.user?.email) return { id: data.user.id, email: data.user.email.toLowerCase(), meta: data.user.user_metadata ?? {} };
  }
  if (devAuthEnabled()) {
    const jar = await cookies();
    const raw = jar.get(DEV_COOKIE)?.value;
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as { email: string; meta?: Record<string, unknown> };
        const email = parsed.email.toLowerCase();
        return { id: devUserId(email), email, meta: parsed.meta ?? {} };
      } catch {
        return null;
      }
    }
  }
  return null;
}

export function devUserId(email: string) {
  return `dev-${createHash("sha256").update(email).digest("hex").slice(0, 24)}`;
}

export function newReferralCode() {
  return randomBytes(5).toString("base64url").replace(/[-_]/g, "x").toUpperCase().slice(0, 7);
}

/** Returns the signed-in user's profile row, creating it on first sight. Cached per request. */
export const getCurrentUser = cache(async () => {
  try {
    return await loadCurrentUser();
  } catch (e) {
    // Two parallel first requests can race to create the profile — the loser just re-reads it.
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return loadCurrentUser();
    throw e;
  }
});

async function loadCurrentUser() {
  const identity = await getIdentity();
  if (!identity) return null;
  const existing = await prisma.user.findUnique({ where: { id: identity.id } });
  if (existing) return existing;

  const m = identity.meta as Record<string, string | undefined>;
  const jar = await cookies();
  const refCode = (m.ref || jar.get(REF_COOKIE)?.value || "").toUpperCase();
  const user = await prisma.user.upsert({
    where: { id: identity.id },
    update: {},
    create: {
      id: identity.id,
      email: identity.email,
      firstName: m.firstName || null,
      lastName: m.lastName || null,
      phone: m.phone || null,
      dob: m.dob ? new Date(m.dob) : null,
      town: m.town || null,
      marketingOptIn: m.marketingOptIn === "true",
      referralCode: newReferralCode(),
    },
  });
  if (refCode) {
    const { recordReferral } = await import("./referrals");
    await recordReferral(prisma, user.id, refCode);
  }
  return prisma.user.findUniqueOrThrow({ where: { id: user.id } });
}

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

export async function requireUser(next = "/my-tickets") {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (user.blocked) redirect("/login?blocked=1");
  return user;
}

export function isAdminEmail(email: string) {
  const list = (process.env.ADMIN_EMAILS || "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  return list.includes(email.toLowerCase());
}

export async function getAdmin() {
  const user = await getCurrentUser();
  if (!user || !isAdminEmail(user.email)) return null;
  return user;
}

export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin");
  if (!isAdminEmail(user.email)) redirect("/");
  return user;
}
