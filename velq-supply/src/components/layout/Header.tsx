import { HeaderClient } from "./HeaderClient";
import { heroCompetition, liveGiveaway } from "@/lib/data";
import { drawDateShort, gbp } from "@/lib/format";

export async function Header() {
  const [hero, giveaway] = await Promise.all([heroCompetition(), liveGiveaway()]);
  const announcement = hero && hero.status === "LIVE" ? `Guaranteed live draw ${drawDateShort(hero.drawAt)} · ${gbp(hero.ticketPricePence)} a ticket` : null;
  return <HeaderClient announcement={announcement} giveawayHref={giveaway ? `/giveaway/${giveaway.slug}` : "/competitions"} />;
}
