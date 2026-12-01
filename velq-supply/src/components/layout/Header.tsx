import { HeaderClient } from "./HeaderClient";
import { liveGiveaway } from "@/lib/data";

export async function Header() {
  const giveaway = await liveGiveaway();
  return <HeaderClient giveawayHref={giveaway ? `/giveaway/${giveaway.slug}` : "/competitions"} />;
}
