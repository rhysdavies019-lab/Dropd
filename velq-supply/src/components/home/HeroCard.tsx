import Link from "next/link";
import type { Competition } from "@prisma/client";
import { HeroStage } from "@/components/fx/HeroStage";
import { HoloCard } from "@/components/fx/HoloCard";
import { CompCardFace } from "@/components/fx/TradingCard";
import { drawDateShort, gbp } from "@/lib/format";
import { isOpen } from "@/lib/entries";
import { SITE } from "@/lib/site";

function Back({ c }: { c: Competition }) {
  const rows: [string, string][] = [
    ["Ticket", gbp(c.ticketPricePence)],
    ["Max per person", String(c.maxPerPerson)],
    ...(c.cashAlternativePence ? [["Cash alternative", gbp(c.cashAlternativePence, { trim: true })] as [string, string]] : []),
    ["Closes", drawDateShort(c.closesAt)],
    ["Live draw", "Instagram " + SITE.instagramHandle],
  ];
  return (
    <div className="foil-gold h-full rounded-[22px] p-[5px]">
      <div className="card-back flex h-full flex-col justify-between rounded-[18px] p-4 sm:p-6">
        <div className="flex items-center justify-between">
          <span className="font-display text-[11px] font-extrabold uppercase tracking-[0.14em] text-gold">The odds</span>
          <span className="rounded-full border border-gold/60 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-gold">Guaranteed draw</span>
        </div>
        <div className="text-center">
          <p className="font-mega text-[clamp(3rem,15vw,6.5rem)] leading-[0.9] text-gold">1 in {c.ticketCap}</p>
          <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.18em] text-muted">Max tickets — fixed, never extended</p>
        </div>
        <dl className="space-y-1.5 text-[12px] sm:text-[13px]">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3 border-b border-fg/10 pb-1.5">
              <dt className="text-muted">{k}</dt>
              <dd className="font-bold">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

export function HeroCard({ c }: { c: Competition }) {
  const open = isOpen(c);
  return (
    <HeroStage
      headline={
        <div>
          <p className="mb-3 flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.18em] text-muted">
            <span className={`h-2 w-2 rounded-full ${open ? "animate-pulseDot bg-live" : "bg-dim"}`} aria-hidden />
            {open ? "Live now · Guaranteed draw" : c.status === "DRAWN" ? "Drawn" : "Entries closed"}
          </p>
          <h1 id="hero-title" className="font-mega text-[clamp(2.2rem,9.6vw,6.2rem)] leading-[0.92]">
            {c.headline}
            {c.cashHeadline && <span className="mt-1 block text-gold">{c.cashHeadline}</span>}
          </h1>
        </div>
      }
      front={
        <HoloCard className="rounded-[22px]">
          <CompCardFace c={c} no={1} label="Main draw" priority compact />
        </HoloCard>
      }
      back={<Back c={c} />}
      cta={
        <div className="flex flex-col gap-3">
          <div className="flex items-stretch gap-2">
            <div className="stub flex items-center gap-3 bg-gold px-6 text-base">
              <span className="font-mega text-[30px] leading-none sm:text-[34px]">{gbp(c.ticketPricePence)}</span>
              <span className="text-[11px] font-extrabold uppercase leading-tight">a<br />ticket</span>
            </div>
            <Link href={open ? "#enter" : `/competitions/${c.slug}`} className="btn flex-1 bg-fg text-base hover:bg-white">
              {open ? "Enter now" : "See result"}
            </Link>
          </div>
          <p className="text-[12px] text-muted">
            {c.valueLine} · <Link href="/legal/free-entry" className="text-fg underline">Free postal entry</Link>
          </p>
        </div>
      }
    />
  );
}
