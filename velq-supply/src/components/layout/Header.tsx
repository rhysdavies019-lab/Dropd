import { HeaderClient } from "./HeaderClient";
import { getCurrentUser } from "@/lib/auth";
import { heroCompetition, liveGiveaway } from "@/lib/data";
import { drawDateMarquee, gbp } from "@/lib/format";

export async function Header() {
  const [user, hero, giveaway] = await Promise.all([getCurrentUser().catch(() => null), heroCompetition().catch(() => null), liveGiveaway().catch(() => null)]);
  const announcement = hero && hero.status === "LIVE" ? `Guaranteed live draw — ${drawDateMarquee(hero.drawAt)} — ${gbp(hero.ticketPricePence)} a ticket` : null;
  return <HeaderClient announcement={announcement} signedIn={Boolean(user)} giveawayHref={giveaway ? `/giveaway/${giveaway.slug}` : "/competitions"} />;
}
