import Link from "next/link";
import type { Competition } from "@prisma/client";
import { Countdown } from "@/components/comp/Countdown";
import { SoldBar } from "@/components/comp/SoldBar";
import { TicketSelector } from "@/components/comp/TicketSelector";
import { Odometer } from "@/components/fx/Odometer";
import { drawDateLong, pct } from "@/lib/format";
import { isOpen } from "@/lib/entries";
import { SITE } from "@/lib/site";

/** The ticket: perforated stub with the live numbers on the left and the picker on the right. */
export function EnterSection({ c }: { c: Competition }) {
  const open = isOpen(c);
  return (
    <section id="enter" className="wrap scroll-mt-28" aria-label="Pick your tickets">
      <div className="stub relative grid overflow-hidden rounded-[28px] bg-surface lg:grid-cols-[1fr_auto_1.1fr]" style={{ ["--notch" as string]: "18px" }}>
        <div className="p-6 sm:p-10">
          <p className="eyebrow text-gold">Tickets sold — live</p>
          <p className="mt-3 flex items-end gap-3 font-mega text-[clamp(4rem,16vw,7.5rem)] leading-[0.85]">
            <Odometer value={c.soldCount} />
            <span className="pb-2 text-[0.35em] text-muted">/ {c.ticketCap}</span>
          </p>
          <SoldBar sold={c.soldCount} cap={c.ticketCap} compact className="mt-5" />
          {open && (
            <div className="mt-6">
              <Countdown to={c.closesAt.toISOString()} />
              <p className="mt-2 text-[13px] text-muted">
                Closes <span className="font-semibold text-fg">{drawDateLong(c.closesAt)}</span>
              </p>
            </div>
          )}
        </div>
        <div aria-hidden className="mx-6 h-[2px] bg-[length:12px_2px] bg-repeat-x lg:mx-0 lg:my-8 lg:h-auto lg:w-[2px] lg:bg-[length:2px_12px] lg:bg-repeat-y" style={{ backgroundImage: "linear-gradient(90deg, rgba(243,245,250,.25) 50%, transparent 50%)" }} />
        <div className="p-6 sm:p-10">
          <p className="eyebrow text-gold">Pick your tickets</p>
          <div className="mt-4">
            <TicketSelector slug={c.slug} pricePence={c.ticketPricePence} maxPerPerson={c.maxPerPerson} remaining={c.ticketCap - c.soldCount} open={open} pctSold={pct(c.soldCount, c.ticketCap)} contentName={c.title} />
          </div>
          <div className="mt-5 space-y-2 text-[13px] leading-relaxed text-muted">
            <p className="font-semibold text-fg">Guaranteed draw {drawDateLong(c.drawAt)} — live on Instagram {SITE.instagramHandle}, however many sell.</p>
            {c.prizeOptionsText && <p>{c.prizeOptionsText}</p>}
            <p>
              Free postal entry: same draw, same odds. <Link href="/legal/free-entry" className="text-gold underline">How to enter free</Link> · <Link href={`/competitions/${c.slug}`} className="text-gold underline">Full details</Link>
            </p>
            {c.disclaimer && <p className="text-[12px] text-dim">{c.disclaimer}</p>}
          </div>
        </div>
      </div>
    </section>
  );
}
