import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { AdminTitle, Card, Flash, type SP } from "@/components/admin/ui";
import { CompetitionForm } from "@/components/admin/CompetitionForm";
import { createCompetitionAction } from "../actions";

export default async function NewCompetition({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  const sp = await searchParams;
  const [products, settings] = await Promise.all([prisma.product.findMany({ where: { status: { not: "ARCHIVED" } }, select: { id: true, name: true }, orderBy: { name: "asc" } }), getSettings()]);
  return (
    <>
      <AdminTitle title="New competition" back={{ href: "/admin/competitions", label: "Competitions" }} />
      <Flash sp={sp} />
      <Card><CompetitionForm action={createCompetitionAction} products={products} defaults={{ drawAt: settings.liveDrawAt }} /></Card>
    </>
  );
}
