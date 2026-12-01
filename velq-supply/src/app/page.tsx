import { prisma } from "@/lib/db";
import { getAdmin } from "@/lib/auth";
import { heroCompetition, liveGiveaway, publishedWinners, settingsCached, giveawayCount } from "@/lib/data";
import { listShopProducts } from "@/lib/shop";
import { recentActivity } from "@/lib/activity";
import { DraftBanner } from "@/components/DraftBanner";
import { ClosingCta, CompetitionsRow, GiveawayPanel, Hero, HowItWorks, LiveActivity, ProductsRow, SellPanel, Trust, Winners } from "@/components/home/Home";
import { JsonLd } from "@/components/JsonLd";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [hero, giveaway, settings, products, winners, liveComps, activity] = await Promise.all([
    heroCompetition(),
    liveGiveaway(),
    settingsCached(),
    listShopProducts({ sort: "newest" }),
    publishedWinners(8),
    prisma.competition.findMany({ where: { status: "LIVE" }, orderBy: [{ isHero: "desc" }, { closesAt: "asc" }] }),
    recentActivity(8),
  ]);
  void settings;

  // Admin-only preview of a draft hero / giveaway before launch.
  let h = hero;
  let g = giveaway;
  if ((!hero || !giveaway) && (await getAdmin().catch(() => null))) {
    h ??= await prisma.competition.findFirst({ where: { isHero: true, status: "DRAFT" }, orderBy: { createdAt: "desc" } });
    g ??= await prisma.giveaway.findFirst({ where: { status: "DRAFT" }, orderBy: { createdAt: "desc" } });
  }
  const isPreview = h !== hero || g !== giveaway;
  const entered = g ? await giveawayCount(g.id) : 0;
  const comps = liveComps.length ? liveComps : h ? [h] : [];

  return (
    <div className="space-y-16 sm:space-y-24">
      <div>
        {isPreview && <DraftBanner kind="homepage" />}
        {h ? (
          <Hero c={h} />
        ) : (
          <section className="wrap pt-6">
            <div className="card px-6 py-16 text-center">
              <h1 className="text-[clamp(2rem,5vw,3rem)] font-extrabold">Next drop loading</h1>
              <p className="mt-3 text-muted">Follow {SITE.instagramHandle} for the next draw.</p>
            </div>
          </section>
        )}
      </div>
      <HowItWorks />
      {(comps.length > 0 || g) && <CompetitionsRow comps={comps} giveaway={g} giveawayEntered={entered} />}
      <ProductsRow products={products.slice(0, 10)} />
      <Trust cap={h?.ticketCap ?? 349} />
      {g && <GiveawayPanel g={g} entered={entered} />}
      <LiveActivity items={activity} />
      <SellPanel />
      <Winners winners={winners} nextDrawAt={h?.drawAt ?? null} />
      <ClosingCta hero={h} />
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
