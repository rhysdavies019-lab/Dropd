import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { AdminTitle, Card, Flash, type SP } from "@/components/admin/ui";
import { GiveawayForm } from "@/components/admin/GiveawayForm";
import { createGiveawayAction } from "../actions";

export default async function NewGiveaway({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  const sp = await searchParams;
  const settings = await getSettings();
  return (
    <>
      <AdminTitle title="New giveaway" back={{ href: "/admin/giveaways", label: "Giveaways" }} />
      <Flash sp={sp} />
      <Card><GiveawayForm action={createGiveawayAction} defaults={{ drawAt: settings.liveDrawAt }} /></Card>
    </>
  );
}
