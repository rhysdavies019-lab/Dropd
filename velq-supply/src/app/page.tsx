import { prisma } from "@/lib/db";
import { getAdmin } from "@/lib/auth";
import { DraftBanner } from "@/components/DraftBanner";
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

export const dynamic = "force-dynamic";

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
  // Admin-only preview of draft hero / giveaway before launch.
  let previewHero = hero;
  let previewGiveaway = giveaway;
  if ((!hero || !giveaway) && (await getAdmin().catch(() => null))) {
    previewHero ??= await prisma.competition.findFirst({ where: { isHero: true, status: "DRAFT" }, orderBy: { createdAt: "desc" } });
    previewGiveaway ??= await prisma.giveaway.findFirst({ where: { status: "DRAFT" }, orderBy: { createdAt: "desc" } });
  }
  const isPreview = previewHero !== hero || previewGiveaway !== giveaway;
  const entered = previewGiveaway ? await giveawayCount(previewGiveaway.id) : 0;
  const giveawayLive = Boolean(giveaway && giveaway.status === "LIVE");
  const items = marqueeItems(hero, giveawayLive);

  return (
    <>
      {isPreview && <DraftBanner kind="homepage" />}
      {previewHero ? (
        <Hero c={previewHero} />
      ) : (
        <section className="bg-ink py-24 text-paper">
          <div className="wrap">
            <h1 className="text-mega">Next drop loading</h1>
            <p className="mt-4 text-paper/70">Follow {SITE.instagramHandle} for the next draw.</p>
          </div>
        </section>
      )}
      <Marquee items={items} tone="light" />
      {previewGiveaway && <GiveawayStrip g={previewGiveaway} entered={entered} ageRule={settings.giveawayAgeRule} mainDrawHref={hero ? `/competitions/${hero.slug}` : undefined} />}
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
