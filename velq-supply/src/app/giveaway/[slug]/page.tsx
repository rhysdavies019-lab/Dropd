import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getAdmin } from "@/lib/auth";
import { DraftBanner } from "@/components/DraftBanner";
import { heroCompetition, settingsCached } from "@/lib/data";
import { drawDateLong } from "@/lib/format";
import { SITE } from "@/lib/site";
import { Gallery } from "@/components/comp/Gallery";
import { Countdown } from "@/components/comp/Countdown";
import { CountUp } from "@/components/motion/CountUp";
import { GiveawayForm } from "@/components/giveaway/GiveawayForm";
import { Reveal } from "@/components/motion/Reveal";
import { Track } from "@/components/Track";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

/** Public sees LIVE / CLOSED / DRAWN. The admin can also preview a DRAFT. */
async function load(slug: string) {
  const g = await prisma.giveaway.findUnique({ where: { slug } });
  if (!g) return null;
  if (["LIVE", "CLOSED", "DRAWN"].includes(g.status)) return g;
  return (await getAdmin().catch(() => null)) ? g : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = await load((await params).slug);
  if (!g) return {};
  const description = `${g.subheadline} Live draw ${drawDateLong(g.drawAt)} on Instagram ${SITE.instagramHandle}.`;
  return {
    title: g.title,
    description,
    openGraph: { title: g.headline, description, images: [{ url: `/giveaway/${g.slug}/opengraph-image`, width: 1200, height: 630 }] },
  };
}

export default async function GiveawayPage({ params }: Props) {
  const g = await load((await params).slug);
  if (!g) notFound();
  const [entered, settings, hero] = await Promise.all([prisma.giveawayEntry.count({ where: { giveawayId: g.id } }), settingsCached(), heroCompetition()]);
  const mainDrawHref = hero ? `/competitions/${hero.slug}` : "/competitions";
  const open = g.status === "LIVE" && g.closesAt > new Date();
  const published = Boolean(g.resultPublishedAt);

  return (
    <>
      {g.status === "DRAFT" && <DraftBanner kind="giveaway" />}
      <Track event="ViewContent" params={{ content_name: g.title, content_type: "giveaway" }} />
      <section className="wrap pt-4 sm:pt-6">
        <div className="card grain relative isolate grid gap-8 overflow-hidden [&>*]:min-w-0 p-4 sm:p-8 lg:grid-cols-2 lg:gap-12 lg:p-12">
          <div aria-hidden className="glow-blue pointer-events-none absolute -right-40 -top-40 -z-10 h-[520px] w-[520px] opacity-70" />
          <div className="order-2 lg:order-1">
            <Gallery images={g.images} alt={g.prizeName} aspect="aspect-square" />
          </div>
          <div className="order-1 flex flex-col gap-5 lg:order-2">
            <p className="pill self-start ">Free giveaway · no purchase needed</p>
            <h1 className="relative text-[clamp(2.1rem,6.5vw,4rem)] leading-[1.02]">{g.headline}</h1>
            <p className="font-display text-[clamp(1.3rem,4.5vw,1.8rem)] leading-tight">{g.subheadline}</p>
            <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
              <p className="font-display text-[56px] leading-none">
                <CountUp value={entered} className="tabular" /> <span className="text-[24px]">ENTERED</span>
              </p>
              {open && <Countdown to={g.closesAt.toISOString()} tone="dark" />}
            </div>
            <p className="text-[14px]">
              Closes <strong>{drawDateLong(g.closesAt)}</strong>. Drawn live <strong>{drawDateLong(g.drawAt)}</strong> on Instagram {SITE.instagramHandle} — same live as the main draw.
            </p>
            <p className="text-[14px]">{g.description}</p>
          </div>
        </div>
      </section>

      <section className="wrap grid gap-12 py-12 lg:grid-cols-[1.1fr_1fr] lg:py-16">
        <Reveal>
          {published ? (
            <div className="border border-line p-6 rounded-2xl">
              <p className="eyebrow text-muted">Winner</p>
              <p className="mt-2 font-display text-[48px] leading-none">
                {g.winnerFirstName}
                {g.winnerTown ? `, ${g.winnerTown}` : ""}
              </p>
              <p className="mt-2 text-[14px]">Drawn live {drawDateLong(g.drawAt)}.</p>
              {g.drawVideoUrl && <a href={g.drawVideoUrl} target="_blank" rel="noopener" className="btn mt-5">Watch the draw ↗</a>}
            </div>
          ) : open ? (
            <>
              <h2 className="mb-6 text-big">Enter in 3 steps</h2>
              <GiveawayForm giveawayId={g.id} slug={g.slug} sizes={g.sizesOffered} ageRule={settings.giveawayAgeRule} mainDrawHref={mainDrawHref} />
            </>
          ) : (
            <div className="border border-line p-6 rounded-2xl">
              <p className="font-display text-[40px] leading-none">Entries closed</p>
              <p className="mt-3 text-[14px]">The winner is drawn live {drawDateLong(g.drawAt)} and published here the same night.</p>
            </div>
          )}
        </Reveal>
        <Reveal className="space-y-6">
          <div className="border border-line bg-raised p-6 text-fg rounded-2xl">
            <h2 className="text-[32px]">Share it</h2>
            <p className="mt-3 text-[14px] text-fg/80">Step 3 is tagging 2 friends and sharing the giveaway post. The more people who see it, the more giveaways we can run.</p>
            <a href={g.instagramPostUrl || SITE.instagramUrl} target="_blank" rel="noopener" className="btn btn-light mt-5 w-full">
              {g.instagramPostUrl ? "Open the giveaway post ↗" : `Open ${SITE.instagramHandle} ↗`}
            </a>
          </div>
          <div className="border border-line p-6 text-[14px] leading-relaxed rounded-2xl">
            <h2 className="mb-3 text-[28px]">The rules, quickly</h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>Free to enter. No payment, no card, no purchase.</li>
              <li>One entry per person — checked on email and Instagram handle.</li>
              <li>UK residents. {settings.giveawayAgeRule}.</li>
              <li>Winner picks their size from the stock we hold at close. No cash alternative.</li>
              <li>Random live draw. Winner contacted after the draw and has 14 days to claim. Tracked delivery.</li>
            </ul>
            <Link href="/legal/giveaway-terms" className="mt-4 inline-block font-semibold underline">Full giveaway terms</Link>
            <p className="mt-4 text-[12px] text-muted">{g.disclaimer}</p>
          </div>
          <div className="border-2 border-dashed border-line p-6 rounded-2xl">
            <p className="eyebrow text-muted">While you&apos;re here</p>
            <p className="mt-2 font-display text-[28px] leading-none">The main draw is live</p>
            <Link href={mainDrawHref} className="btn mt-4">See the main draw</Link>
          </div>
        </Reveal>
      </section>
    </>
  );
}
