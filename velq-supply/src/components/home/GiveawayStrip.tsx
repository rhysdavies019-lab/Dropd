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
    <section className="wrap" aria-labelledby="giveaway-strip-title">
      <Reveal>
        <div className="relative overflow-hidden rounded-[32px] border border-navy/60 bg-gradient-to-br from-[#16245e] via-surface to-surface">
          <div aria-hidden className="glow-blue absolute -right-20 -top-20 h-[460px] w-[460px]" />
          <div className="relative grid gap-8 p-5 sm:p-8 lg:grid-cols-[1fr_1.1fr] lg:gap-12 lg:p-12">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-live/15 px-3 py-1 font-display text-[12px] font-extrabold text-live">🎁 Free to enter · no purchase needed</span>
              <h2 id="giveaway-strip-title" className="mt-4 text-big">{g.headline}</h2>
              <p className="mt-2 text-[15px] text-muted">{g.subheadline}</p>
              <div className="mt-6 grid grid-cols-[110px_1fr] gap-4 sm:grid-cols-[150px_1fr]">
                <div className="relative aspect-square overflow-hidden rounded-3xl border border-line bg-white">
                  {g.images[0] && <Image src={g.images[0]} alt={g.prizeName} fill sizes="150px" className="object-cover" />}
                </div>
                <div className="flex flex-col justify-center gap-2">
                  <p className="font-display text-[40px] font-extrabold leading-none">
                    <CountUp value={entered} className="tabular text-gold" />
                  </p>
                  <p className="text-[13px] font-semibold text-muted">people entered so far</p>
                  <p className="text-[13px]">Live draw <span className="font-semibold">{drawDateLong(g.drawAt)}</span></p>
                </div>
              </div>
              {open && <Countdown to={g.closesAt.toISOString()} className="mt-6" />}
              <p className="mt-5 text-[12px] text-dim">
                {g.disclaimer} <Link href={`/giveaway/${g.slug}`} className="underline">Giveaway page</Link> · <Link href="/legal/giveaway-terms" className="underline">Terms</Link>
              </p>
            </div>
            <div className="rounded-3xl border border-line bg-base/60 p-4 backdrop-blur sm:p-6">
              {open ? (
                <GiveawayForm giveawayId={g.id} slug={g.slug} sizes={g.sizesOffered} ageRule={ageRule} compact mainDrawHref={mainDrawHref} />
              ) : (
                <div className="py-6 text-center">
                  <p className="font-display text-2xl font-extrabold">Entries closed</p>
                  <Link href={`/giveaway/${g.slug}`} className="btn mt-4">See the result</Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
