import type { Metadata } from "next";
import { AuthShell } from "@/components/AuthShell";
import { ResetForm } from "@/components/AuthForms";

export const metadata: Metadata = { title: "New password", robots: { index: false } };

export default function ResetPage() {
  return (
    <AuthShell title="New password">
      <ResetForm />
    </AuthShell>
  );
}
