import Image from "next/image";
import Link from "next/link";
import type { Competition } from "@prisma/client";
import { Countdown } from "@/components/comp/Countdown";
import { SoldBar } from "@/components/comp/SoldBar";
import { TicketSelector } from "@/components/comp/TicketSelector";
import { drawDateLong, gbp, pct } from "@/lib/format";
import { isOpen } from "@/lib/entries";
import { SITE } from "@/lib/site";

/** The showpiece. Fills the first mobile screen. Every number is live from the database. */
export function Hero({ c }: { c: Competition }) {
  const open = isOpen(c);
  const remaining = c.ticketCap - c.soldCount;
  return (
    <section className="grain relative overflow-hidden bg-ink text-paper" aria-labelledby="hero-title">
      <div className="lg:grid lg:min-h-[calc(100svh-96px)] lg:grid-cols-[1.05fr_1fr]">
        {/* Photo — own photo, full bleed, never parallaxed */}
        <div className="relative h-[46svh] min-h-[320px] lg:h-auto">
          <Image src={c.images[0] ?? "/prizes/shell-1.jpg"} alt={`${c.prizeName} — the prize`} fill priority sizes="(max-width: 1024px) 100vw, 52vw" className="object-cover" />
          <div className="absolute inset-0 bg-ink/35 lg:bg-ink/10" aria-hidden />
          <div className="absolute inset-x-0 bottom-0 p-4 lg:hidden">
            <p className="eyebrow mb-2 inline-block bg-gold px-2 py-1 text-ink">{open ? "Live now" : c.status === "DRAWN" ? "Drawn" : "Closed"} · Guaranteed draw</p>
            <h1 id="hero-title" className="text-[clamp(2.6rem,12.5vw,4rem)] leading-[0.88]">{c.headline}</h1>
          </div>
        </div>

        <div className="relative flex flex-col gap-5 px-4 pb-8 pt-5 sm:px-6 lg:justify-center lg:px-12 lg:py-12">
          <div className="hidden lg:block">
            <p className="eyebrow mb-4 inline-block bg-gold px-2 py-1 text-ink">{open ? "Live now" : c.status === "DRAWN" ? "Drawn" : "Closed"} · Guaranteed draw</p>
            <h1 className="text-[clamp(3rem,5.4vw,5.6rem)] leading-[0.88]">{c.headline}</h1>
          </div>
          {c.cashHeadline && <p className="font-display text-[clamp(1.9rem,8vw,3.2rem)] leading-none text-outline text-paper">&quot;{c.cashHeadline}&quot;</p>}

          <div className="flex items-end justify-between gap-4">
            <p className="font-display leading-[0.85]">
              <span className="block text-[clamp(4rem,19vw,7.5rem)]">{gbp(c.ticketPricePence)}</span>
              <span className="block text-[clamp(1.4rem,5.5vw,2.2rem)] tracking-wide">A TICKET</span>
            </p>
            {c.valueScreenshot && (
              <Link href={`/competitions/${c.slug}#stockx`} className="relative block h-[86px] w-[112px] shrink-0 overflow-hidden border border-paper/30" aria-label="See the StockX screenshot">
                <Image src={c.valueScreenshot} alt="StockX listing screenshot" fill sizes="112px" className="object-cover" />
              </Link>
            )}
          </div>
          {c.valueLine && <p className="-mt-2 text-[14px] font-semibold text-paper/85">{c.valueLine}</p>}

          <SoldBar sold={c.soldCount} cap={c.ticketCap} />

          <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
            <Countdown to={c.closesAt.toISOString()} />
            <p className="text-[13px] leading-snug text-paper/80">
              Closes <strong className="text-paper">{drawDateLong(c.closesAt)}</strong>
            </p>
          </div>

          <p className="border-l-4 border-gold pl-3 text-[13px] font-bold uppercase leading-snug tracking-[0.08em]" style={{ fontStretch: "125%" }}>
            GUARANTEED DRAW — {drawDateLong(c.drawAt)} — LIVE on Instagram {SITE.instagramHandle} — regardless of how many sell
          </p>

          <TicketSelector slug={c.slug} pricePence={c.ticketPricePence} maxPerPerson={c.maxPerPerson} remaining={remaining} open={open} pctSold={pct(c.soldCount, c.ticketCap)} contentName={c.title} />

          <div className="space-y-2 text-[13px] leading-relaxed text-paper/75">
            {c.prizeOptionsText && <p>{c.prizeOptionsText}</p>}
            <p>
              Free postal entry available — same draw, same odds. <Link href="/legal/free-entry" className="underline">How to enter free</Link> ·{" "}
              <Link href={`/competitions/${c.slug}`} className="underline">Full details</Link>
            </p>
            {c.disclaimer && <p className="text-[12px] text-paper/55">{c.disclaimer}</p>}
          </div>
        </div>
      </div>
    </section>
  );
}
