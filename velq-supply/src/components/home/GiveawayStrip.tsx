import Image from "next/image";
import Link from "next/link";
import type { Giveaway } from "@prisma/client";
import { CountUp } from "@/components/motion/CountUp";
import { Countdown } from "@/components/comp/Countdown";
import { GiveawayForm } from "@/components/giveaway/GiveawayForm";
import { drawDateLong } from "@/lib/format";
import { Reveal } from "@/components/motion/Reveal";

export function GiveawayStrip({ g, entered, ageRule, mainDrawHref }: { g: Giveaway; entered: number; ageRule: string; mainDrawHref?: string }) {
  const open = g.status === "LIVE" && g.closesAt > new Date();
  return (
    <section className="border-b-2 border-ink bg-cream" aria-labelledby="giveaway-strip-title">
      <div className="wrap grid gap-8 py-12 lg:grid-cols-[1fr_1.1fr] lg:gap-14 lg:py-16">
        <Reveal>
          <p className="eyebrow mb-3 inline-block bg-navy px-2 py-1 text-cream">Free giveaway · no purchase needed</p>
          <h2 id="giveaway-strip-title" className="text-big">{g.headline}</h2>
          <p className="mt-3 font-display text-[22px] leading-tight">{g.subheadline}</p>
          <div className="mt-5 grid grid-cols-[120px_1fr] gap-4 sm:grid-cols-[160px_1fr]">
            <div className="relative aspect-square border border-ink/15 bg-paper">
              {g.images[0] && <Image src={g.images[0]} alt={g.prizeName} fill sizes="160px" className="object-cover" />}
            </div>
            <div className="flex flex-col justify-between gap-3">
              <p className="font-display text-[44px] leading-none">
                <CountUp value={entered} className="tabular" /> <span className="text-[22px]">ENTERED</span>
              </p>
              <p className="text-[13px]">
                Live draw <strong>{drawDateLong(g.drawAt)}</strong> — same Instagram Live as the main draw.
              </p>
            </div>
          </div>
          {open && <Countdown to={g.closesAt.toISOString()} tone="dark" className="mt-5" />}
          <p className="mt-4 text-[12px] text-smoke">
            {g.disclaimer} <Link href={`/giveaway/${g.slug}`} className="underline">Giveaway page</Link> · <Link href="/legal/giveaway-terms" className="underline">Terms</Link>
          </p>
        </Reveal>
        <Reveal delay={0.08}>
          {open ? (
            <GiveawayForm giveawayId={g.id} slug={g.slug} sizes={g.sizesOffered} ageRule={ageRule} compact mainDrawHref={mainDrawHref} />
          ) : (
            <div className="border-2 border-ink p-6">
              <p className="font-display text-3xl">Entries closed</p>
              <Link href={`/giveaway/${g.slug}`} className="btn mt-4">See the result</Link>
            </div>
          )}
        </Reveal>
      </div>
    </section>
  );
}
