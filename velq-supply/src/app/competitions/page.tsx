import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/ui";
import { CompTradingCard, CardBack } from "@/components/fx/TradingCard";
import { Reveal } from "@/components/motion/Reveal";
import { SITE } from "@/lib/site";
import { settingsCached } from "@/lib/data";

export const revalidate = 30;
export const metadata: Metadata = {
  title: "Competitions",
  description: "Live streetwear prize competitions. Fixed ticket caps, a skill question, free postal entry, and a guaranteed live draw on Instagram.",
};

export default async function CompetitionsPage() {
  const [live, past, settings] = await Promise.all([
    prisma.competition.findMany({ where: { status: "LIVE" }, orderBy: [{ isHero: "desc" }, { drawAt: "asc" }] }),
    prisma.competition.findMany({ where: { status: { in: ["CLOSED", "DRAWN"] } }, orderBy: { drawAt: "desc" }, take: 12 }),
    settingsCached(),
  ]);
  return (
    <>
      <PageHeader eyebrow="Prize competitions" title="Competitions" intro="Fixed number of tickets. One skill question. Free postal entry. Drawn live on Instagram on the date shown — however many sell." />
      <section className="wrap py-12 sm:py-16">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
          {live.map((c, i) => (
            <Reveal key={c.id} delay={i * 0.06}>
              <CompTradingCard c={c} no={i + 1} priority={i === 0} />
            </Reveal>
          ))}
          <Reveal delay={live.length * 0.06}>
            <CardBack title={settings.nextDrawTeaser} sub={`Follow ${SITE.instagramHandle} to see it first`} href={SITE.instagramUrl} />
          </Reveal>
        </div>
      </section>
      {past.length > 0 && (
        <section className="wrap pb-16">
          <h2 className="mb-6 text-big">Past draws</h2>
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {past.map((c, i) => (
              <CompTradingCard key={c.id} c={c} no={live.length + i + 1} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
