import { drawDateMarquee, gbp } from "./format";
import { SITE } from "./site";

export function marqueeItems(hero: { drawAt: Date; ticketPricePence: number; cashAlternativePence: number } | null, giveawayLive: boolean) {
  const items: string[] = [];
  if (hero) {
    items.push(`GUARANTEED DRAW — ${drawDateMarquee(hero.drawAt)}`, `${gbp(hero.ticketPricePence)} A TICKET`, "ANY SIZE");
    if (hero.cashAlternativePence) items.push(`OR TAKE ${gbp(hero.cashAlternativePence, { trim: true })} CASH`);
  }
  if (giveawayLive) items.push("FREE YEEZY SLIDES GIVEAWAY");
  if (!items.length) items.push("QUALITY GOODS. REAL COMMUNITY.", `FOLLOW ${SITE.instagramHandle.toUpperCase()}`);
  return items;
}
