import Image from "next/image";
import Link from "next/link";
import type { Competition } from "@prisma/client";
import { Countdown } from "@/components/comp/Countdown";
import { SoldBar } from "@/components/comp/SoldBar";
import { TicketSelector } from "@/components/comp/TicketSelector";
import { HeroVisual } from "./HeroVisual";
import { drawDateLong, drawDateShort, gbp, pct } from "@/lib/format";
import { isOpen } from "@/lib/entries";
import { SITE } from "@/lib/site";

/** The showpiece. Every number is live from the database. */
export function Hero({ c }: { c: Competition }) {
  const open = isOpen(c);
  const remaining = c.ticketCap - c.soldCount;
  const stats = [
    [gbp(c.ticketPricePence), "per ticket"],
    [String(c.ticketCap), "tickets only"],
    [drawDateShort(c.drawAt).replace(/ \d{4},.*$/, ""), `live draw · ${drawDateShort(c.drawAt).split(", ")[1]}`],
  ];
  return (
    <section className="wrap pt-4 sm:pt-6" aria-labelledby="hero-title">
      <div className="card grain relative overflow-hidden">
        <div aria-hidden className="glow-blue absolute -left-40 -top-40 h-[500px] w-[500px] opacity-70" />
        <div className="relative grid gap-6 p-4 sm:p-8 lg:grid-cols-[1fr_1fr] lg:gap-10 lg:p-12">
          <div className="order-2 flex flex-col gap-5 lg:order-1">
            <span className="pill self-start">
              <span className={`h-2 w-2 rounded-full ${open ? "animate-pulseDot bg-live" : "bg-muted"}`} aria-hidden />
              {open ? "Live now · Guaranteed draw" : c.status === "DRAWN" ? "Drawn" : "Entries closed"}
            </span>
            <h1 id="hero-title" className="text-[clamp(2.1rem,8vw,4.2rem)] leading-[1.02]">
              {c.headline}
              {c.cashHeadline && <span className="text-gradient mt-1 block">{c.cashHeadline}</span>}
            </h1>
            <ul className="grid grid-cols-3 gap-2">
              {stats.map(([v, l]) => (
                <li key={l} className="rounded-2xl border border-line bg-raised px-3 py-3">
                  <p className="font-display text-[17px] font-extrabold leading-tight sm:text-[20px]">{v}</p>
                  <p className="mt-0.5 text-[11px] font-semibold text-muted">{l}</p>
                </li>
              ))}
            </ul>
            {c.valueLine && (
              <Link href={`/competitions/${c.slug}#stockx`} className="flex items-center gap-3 rounded-2xl border border-line bg-raised/60 p-2 pr-4 hover:border-gold/50">
                {c.valueScreenshot && (
                  <span className="relative h-12 w-16 shrink-0 overflow-hidden rounded-xl">
                    <Image src={c.valueScreenshot} alt="StockX listing screenshot" fill sizes="64px" className="object-cover" />
                  </span>
                )}
                <span className="text-[13px] font-semibold">{c.valueLine}</span>
              </Link>
            )}
            <SoldBar sold={c.soldCount} cap={c.ticketCap} />
            {open && (
              <div className="flex flex-wrap items-end gap-x-5 gap-y-2">
                <Countdown to={c.closesAt.toISOString()} />
                <p className="text-[13px] text-muted">
                  Closes <span className="font-semibold text-fg">{drawDateLong(c.closesAt)}</span>
                </p>
              </div>
            )}
            <TicketSelector slug={c.slug} pricePence={c.ticketPricePence} maxPerPerson={c.maxPerPerson} remaining={remaining} open={open} pctSold={pct(c.soldCount, c.ticketCap)} contentName={c.title} />
            <div className="space-y-2 text-[13px] leading-relaxed text-muted">
              <p className="font-semibold text-fg">
                🎥 Guaranteed draw {drawDateLong(c.drawAt)} — live on Instagram {SITE.instagramHandle}, however many sell.
              </p>
              {c.prizeOptionsText && <p>{c.prizeOptionsText}</p>}
              <p>
                Free postal entry available — same draw, same odds. <Link href="/legal/free-entry" className="text-gold underline">Enter free</Link> ·{" "}
                <Link href={`/competitions/${c.slug}`} className="text-gold underline">Full details</Link>
              </p>
              {c.disclaimer && <p className="text-[12px] text-dim">{c.disclaimer}</p>}
            </div>
          </div>
          <div className="order-1 h-[34svh] min-h-[250px] lg:order-2 lg:h-auto lg:min-h-[520px]">
            <HeroVisual src={c.images[0] ?? "/prizes/shell-1.jpg"} alt={`${c.prizeName} — the prize`} badge={c.tagline ?? undefined} />
          </div>
        </div>
      </div>
    </section>
  );
}
