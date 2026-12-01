import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/ui";
import { CompetitionCard } from "@/components/comp/CompetitionCard";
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
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {live.map((c, i) => (
            <Reveal key={c.id} delay={i * 0.06}>
              <CompetitionCard c={c} />
            </Reveal>
          ))}
          <Reveal delay={live.length * 0.06}>
            <a href={SITE.instagramUrl} target="_blank" rel="noopener" className="flex aspect-[4/5] h-full flex-col justify-between border-2 border-dashed border-line p-6 md:aspect-auto md:min-h-[520px] rounded-2xl">
              <span className="eyebrow text-muted">Coming next</span>
              <span className="font-display text-[44px] leading-[0.92]">{settings.nextDrawTeaser}</span>
              <span className="eyebrow">Follow {SITE.instagramHandle} ↗</span>
            </a>
          </Reveal>
        </div>
      </section>
      {past.length > 0 && (
        <section className="wrap pb-16">
          <h2 className="mb-6 text-big">Past draws</h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {past.map((c) => (
              <CompetitionCard key={c.id} c={c} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
