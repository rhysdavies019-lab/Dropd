import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { LoginForm } from "@/components/AuthForms";
import { getCurrentUser } from "@/lib/auth";
import { devAuthEnabled, supabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Log in", description: "Log in to see your tickets, orders and account." };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string; blocked?: string }> }) {
  const sp = await searchParams;
  const next = sp.next?.startsWith("/") ? sp.next : "/my-tickets";
  if (!sp.blocked && (await getCurrentUser())) redirect(next);
  return (
    <AuthShell title="Log in" intro={sp.blocked ? "This account has been suspended. Message us on Instagram if you think that's a mistake." : sp.error ? "That link has expired — log in or request a new one." : "Your tickets, orders and account."}>
      <LoginForm next={next} devMode={!supabaseConfigured() && devAuthEnabled()} />
    </AuthShell>
  );
}
