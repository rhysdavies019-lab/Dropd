import { prisma } from "@/lib/db";
import { getAdmin } from "@/lib/auth";
import { heroCompetition, liveGiveaway, publishedWinners, settingsCached, giveawayCount } from "@/lib/data";
import { listShopProducts, liveBrands, under50 } from "@/lib/shop";
import { recentActivity } from "@/lib/activity";
import { Hero } from "@/components/home/Hero";
import { GiveawayStrip } from "@/components/home/GiveawayStrip";
import { ActivityTicker } from "@/components/home/ActivityTicker";
import { DraftBanner } from "@/components/DraftBanner";
import {
  CheckedInHand,
  EmailSection,
  FeaturedPieces,
  HowItWorks,
  InstagramSection,
  LiveCompetitions,
  Reviews,
  SellAndSource,
  ShopByBrand,
  TrustStrip,
  Under50,
  WinnersStrip,
} from "@/components/home/Sections";
import { JsonLd } from "@/components/JsonLd";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [hero, giveaway, settings, featured, brands, cheap, winners, reviews, liveComps, activity] = await Promise.all([
    heroCompetition(),
    liveGiveaway(),
    settingsCached(),
    listShopProducts({ sort: "newest" }),
    liveBrands(),
    under50(),
    publishedWinners(8),
    prisma.review.findMany({ where: { published: true }, orderBy: { createdAt: "desc" }, take: 3 }),
    prisma.competition.findMany({ where: { status: "LIVE" }, orderBy: [{ isHero: "desc" }, { closesAt: "asc" }] }),
    recentActivity(),
  ]);

  // Admin-only preview of a draft hero / giveaway before launch.
  let previewHero = hero;
  let previewGiveaway = giveaway;
  if ((!hero || !giveaway) && (await getAdmin().catch(() => null))) {
    previewHero ??= await prisma.competition.findFirst({ where: { isHero: true, status: "DRAFT" }, orderBy: { createdAt: "desc" } });
    previewGiveaway ??= await prisma.giveaway.findFirst({ where: { status: "DRAFT" }, orderBy: { createdAt: "desc" } });
  }
  const isPreview = previewHero !== hero || previewGiveaway !== giveaway;
  const entered = previewGiveaway ? await giveawayCount(previewGiveaway.id) : 0;
  const giveawayLive = Boolean(giveaway && giveaway.status === "LIVE");
  const cards = liveComps.length ? liveComps : previewHero ? [previewHero] : [];

  return (
    <div className="space-y-14 pb-10 sm:space-y-20">
      <div>
        {isPreview && <DraftBanner kind="homepage" />}
        {previewHero ? (
          <Hero c={previewHero} />
        ) : (
          <section className="wrap pt-6">
            <div className="card p-10 text-center">
              <h1 className="text-huge">Next drop loading</h1>
              <p className="mt-3 text-muted">Follow {SITE.instagramHandle} for the next draw.</p>
            </div>
          </section>
        )}
        <ActivityTicker items={activity} />
      </div>
      <TrustStrip cap={previewHero?.ticketCap ?? 349} />
      {cards.length > 0 && <LiveCompetitions comps={cards} teaser={settings.nextDrawTeaser} />}
      {previewGiveaway && (
        <GiveawayStrip g={previewGiveaway} entered={entered} ageRule={settings.giveawayAgeRule} mainDrawHref={previewHero ? `/competitions/${previewHero.slug}` : undefined} />
      )}
      <HowItWorks />
      <FeaturedPieces products={featured.slice(0, 10)} />
      <CheckedInHand />
      <ShopByBrand brands={brands} />
      <Under50 products={cheap} />
      <WinnersStrip winners={winners} nextDrawAt={previewHero?.drawAt ?? null} />
      <SellAndSource />
      <InstagramSection giveawayPostUrl={giveaway?.instagramPostUrl ?? null} giveawayLive={giveawayLive} />
      <Reviews reviews={reviews} />
      <EmailSection />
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
    </div>
  );
}
