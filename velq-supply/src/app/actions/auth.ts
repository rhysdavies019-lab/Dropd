"use server";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { supabaseServer } from "@/lib/supabase/server";
import { devAuthEnabled, supabaseConfigured } from "@/lib/supabase/config";
import { DEV_COOKIE, REF_COOKIE } from "@/lib/auth";
import { SITE } from "@/lib/site";

export type AuthState = { error?: string; message?: string };

const safeNext = (n: unknown) => (typeof n === "string" && n.startsWith("/") && !n.startsWith("//") ? n : "/my-tickets");

async function origin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host");
  const proto = h.get("x-forwarded-proto") || "https";
  return host ? `${proto}://${host}` : SITE.url;
}

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const next = safeNext(formData.get("next"));
  if (!email || !password) return { error: "Enter your email and password." };
  if (supabaseConfigured()) {
    const supabase = await supabaseServer();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message.includes("confirm") ? "Confirm your email first — check your inbox." : "Wrong email or password." };
  } else if (devAuthEnabled()) {
    (await cookies()).set(DEV_COOKIE, JSON.stringify({ email }), { httpOnly: true, sameSite: "lax", path: "/" });
  } else {
    return { error: "Sign-in isn't configured yet." };
  }
  redirect(next);
}

const registerSchema = z.object({
  email: z.string().trim().email("Enter a valid email."),
  password: z.string().min(8, "Use at least 8 characters for your password."),
  firstName: z.string().trim().min(1, "Enter your first name."),
  lastName: z.string().trim().min(1, "Enter your last name."),
  phone: z.string().trim().max(30).optional(),
  dob: z.string().optional(),
  marketing: z.string().optional(),
  next: z.string().optional(),
});

export async function register(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const d = parsed.data;
  const next = safeNext(d.next);
  const ref = (await cookies()).get(REF_COOKIE)?.value;
  const meta = {
    firstName: d.firstName,
    lastName: d.lastName,
    phone: d.phone || "",
    dob: d.dob || "",
    marketingOptIn: d.marketing === "on" ? "true" : "false",
    ref: ref || "",
  };
  if (supabaseConfigured()) {
    const supabase = await supabaseServer();
    const { data, error } = await supabase.auth.signUp({
      email: d.email.toLowerCase(),
      password: d.password,
      options: { data: meta, emailRedirectTo: `${await origin()}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    if (error) return { error: error.message };
    if (!data.session) return { message: "Check your inbox to confirm your email, then log in." };
  } else if (devAuthEnabled()) {
    (await cookies()).set(DEV_COOKIE, JSON.stringify({ email: d.email.toLowerCase(), meta }), { httpOnly: true, sameSite: "lax", path: "/" });
  } else {
    return { error: "Sign-up isn't configured yet." };
  }
  redirect(next);
}

export async function forgotPassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  if (!email) return { error: "Enter your email." };
  if (supabaseConfigured()) {
    const supabase = await supabaseServer();
    await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${await origin()}/auth/callback?next=/auth/reset-password` });
  }
  return { message: "If there's an account for that email, a reset link is on its way." };
}

export async function resetPassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const password = String(formData.get("password") || "");
  if (password.length < 8) return { error: "Use at least 8 characters." };
  if (!supabaseConfigured()) return { error: "Not configured." };
  const supabase = await supabaseServer();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: "That reset link has expired. Request a new one." };
  redirect("/my-tickets");
}

export async function signOut() {
  if (supabaseConfigured()) {
    const supabase = await supabaseServer();
    await supabase.auth.signOut();
  }
  (await cookies()).delete(DEV_COOKIE);
  redirect("/");
}
