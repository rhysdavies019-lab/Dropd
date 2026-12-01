import { prisma } from "@/lib/db";
import { heroCompetition, liveGiveaway, publishedWinners, settingsCached, giveawayCount } from "@/lib/data";
import { listShopProducts, liveBrands, under50 } from "@/lib/shop";
import { Hero } from "@/components/home/Hero";
import { GiveawayStrip } from "@/components/home/GiveawayStrip";
import { Marquee } from "@/components/Marquee";
import { QCut } from "@/components/QCut";
import { CheckedInHand, EmailSection, FeaturedPieces, HowItWorks, InstagramSection, Reviews, SellAndSource, ShopByBrand, TrustStrip, Under50, WinnersStrip } from "@/components/home/Sections";
import { marqueeItems } from "@/lib/marquee";
import { JsonLd } from "@/components/JsonLd";
import { SITE } from "@/lib/site";

export const revalidate = 30;

export default async function Home() {
  const [hero, giveaway, settings, featured, brands, cheap, winners, reviews] = await Promise.all([
    heroCompetition(),
    liveGiveaway(),
    settingsCached(),
    listShopProducts({ sort: "newest" }),
    liveBrands(),
    under50(),
    publishedWinners(4),
    prisma.review.findMany({ where: { published: true }, orderBy: { createdAt: "desc" }, take: 3 }),
  ]);
  const entered = giveaway ? await giveawayCount(giveaway.id) : 0;
  const giveawayLive = Boolean(giveaway && giveaway.status === "LIVE");
  const items = marqueeItems(hero, giveawayLive);

  return (
    <>
      {hero ? (
        <Hero c={hero} />
      ) : (
        <section className="bg-ink py-24 text-paper">
          <div className="wrap">
            <h1 className="text-mega">Next drop loading</h1>
            <p className="mt-4 text-paper/70">Follow {SITE.instagramHandle} for the next draw.</p>
          </div>
        </section>
      )}
      <Marquee items={items} tone="light" />
      {giveaway && <GiveawayStrip g={giveaway} entered={entered} ageRule={settings.giveawayAgeRule} />}
      <TrustStrip cap={hero?.ticketCap ?? 349} />
      <HowItWorks />
      <FeaturedPieces products={featured.slice(0, 8)} />
      <QCut from="paper" to="ink" />
      <CheckedInHand />
      <QCut from="ink" to="paper" flip />
      <Reviews reviews={reviews} />
      <ShopByBrand brands={brands} />
      <Under50 products={cheap} />
      <SellAndSource />
      <InstagramSection giveawayPostUrl={giveaway?.instagramPostUrl ?? null} giveawayLive={giveawayLive} />
      <WinnersStrip winners={winners} nextDrawAt={hero?.drawAt ?? null} />
      <EmailSection />
      <Marquee items={items} tone="dark" />
      {hero && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Event",
            name: `Live draw: ${hero.title}`,
            startDate: hero.drawAt.toISOString(),
            eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
            location: { "@type": "VirtualLocation", url: SITE.instagramUrl },
            organizer: { "@type": "Organization", name: "Velq Supply", url: SITE.url },
          }}
        />
      )}
    </>
  );
}
