import type { Metadata } from "next";
import { AuthShell } from "@/components/AuthShell";
import { RegisterForm } from "@/components/AuthForms";

export const metadata: Metadata = { title: "Create an account", description: "Create a Velq Supply account to enter competitions and track orders." };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const sp = await searchParams;
  return (
    <AuthShell title="Create an account" intro="One account for competition entries, free postal entries and shop orders.">
      <RegisterForm next={sp.next?.startsWith("/") ? sp.next : "/my-tickets"} />
    </AuthShell>
  );
}
