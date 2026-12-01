import { prisma } from "@/lib/db";
import { getAdmin } from "@/lib/auth";
import { heroCompetition, liveGiveaway, publishedWinners, settingsCached, giveawayCount } from "@/lib/data";
import { listShopProducts } from "@/lib/shop";
import { recentActivity } from "@/lib/activity";
import { HeroCard } from "@/components/home/HeroCard";
import { EnterSection } from "@/components/home/EnterSection";
import { ActivityTicker } from "@/components/home/ActivityTicker";
import { DraftBanner } from "@/components/DraftBanner";
import { VelocityMarquee } from "@/components/fx/VelocityMarquee";
import { HorizontalSteps } from "@/components/fx/HorizontalSteps";
import { BigLinks, CheckedStatement, DropList, FeaturedHand, GiveawayPack, LiveDrops, Social, WinnersWall } from "@/components/home/Drops";
import { gbp } from "@/lib/format";
import { JsonLd } from "@/components/JsonLd";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [hero, giveaway, settings, featured, winners, reviews, liveComps, activity] = await Promise.all([
    heroCompetition(),
    liveGiveaway(),
    settingsCached(),
    listShopProducts({ sort: "newest" }),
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

  const marquee = previewHero
    ? [`Win the ${previewHero.prizeName.replace(/^Supreme x The North Face /, "Supreme x TNF ")}`, `${gbp(previewHero.ticketPricePence)} a ticket`, "Any size", ...(previewHero.cashAlternativePence ? [`Or ${gbp(previewHero.cashAlternativePence, { trim: true })} cash`] : []), "Drawn live"]
    : ["Quality goods", "Real community", "Checked in hand"];

  return (
    <div className="space-y-20 pb-16 sm:space-y-28">
      <div>
        {isPreview && <DraftBanner kind="homepage" />}
        {previewHero ? (
          <HeroCard c={previewHero} />
        ) : (
          <section className="wrap py-24">
            <h1 className="font-mega text-mega">Next drop loading</h1>
            <p className="mt-3 text-muted">Follow {SITE.instagramHandle} for the next draw.</p>
          </section>
        )}
        {previewHero && <EnterSection c={previewHero} />}
        <ActivityTicker items={activity} />
      </div>
      <VelocityMarquee items={marquee} />
      {cards.length > 0 && <LiveDrops comps={cards} teaser={settings.nextDrawTeaser} />}
      {previewGiveaway && (
        <GiveawayPack g={previewGiveaway} entered={entered} ageRule={settings.giveawayAgeRule} mainDrawHref={previewHero ? `/competitions/${previewHero.slug}` : undefined} />
      )}
      <HorizontalSteps
        eyebrow="How it works"
        title="Three steps"
        steps={[
          { n: "01", t: "Pick your tickets", d: `Every ticket has its own number. ${previewHero ? `Max ${previewHero.maxPerPerson} per person, ${previewHero.ticketCap} tickets total — never extended.` : ""}` },
          { n: "02", t: "Answer one question", d: "A quick multiple-choice skill question before you pay. Get it right and you're in. Prefer not to pay? Enter free by post — same odds." },
          { n: "03", t: "Watch it live", d: `Drawn live on Instagram ${SITE.instagramHandle} on the date shown, however many sell. Winner announced the same night.` },
        ]}
      />
      <FeaturedHand products={featured.slice(0, 5)} />
      <CheckedStatement />
      <WinnersWall winners={winners} nextDrawAt={previewHero?.drawAt ?? null} />
      <BigLinks />
      <VelocityMarquee items={[SITE.instagramHandle.toUpperCase(), "Follow the drop", "Stockroom daily", "Drawn live"]} reverse baseSpeed={2} />
      <Social giveawayPostUrl={giveawayLive ? giveaway?.instagramPostUrl ?? null : null} reviews={reviews} />
      <DropList />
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
