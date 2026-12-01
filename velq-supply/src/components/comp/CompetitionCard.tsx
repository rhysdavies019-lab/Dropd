import Image from "next/image";
import Link from "next/link";
import type { Competition } from "@prisma/client";
import { gbp, pct } from "@/lib/format";
import { isOpen } from "@/lib/entries";
import { cn } from "@/lib/cn";

function endsLabel(closesAt: Date, now = new Date()) {
  const ms = closesAt.getTime() - now.getTime();
  if (ms <= 0) return "Closed";
  const h = ms / 3600_000;
  if (h < 1) return "Ends in minutes";
  if (h < 24) return `Ends in ${Math.floor(h)}h`;
  const day = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", weekday: "long" }).format(closesAt);
  return h < 24 * 6 ? `Ends ${day}` : `Ends in ${Math.floor(h / 24)} days`;
}

/** Competition tile — prize on a glow, urgency badge, price chip, live sold bar, one big CTA. */
export function CompetitionCard({ c, className }: { c: Competition; className?: string }) {
  const open = isOpen(c);
  const p = pct(c.soldCount, c.ticketCap);
  const urgent = open && c.closesAt.getTime() - Date.now() < 48 * 3600_000;
  return (
    <Link href={`/competitions/${c.slug}`} className={cn("group card flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-gold/50 hover:shadow-glow", className)}>
      <div className="glow-gold relative aspect-[4/3] overflow-hidden bg-raised">
        {c.images[0] && <Image src={c.images[0]} alt={c.prizeName} fill sizes="(max-width: 768px) 90vw, 33vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />}
        <span className={cn("absolute left-3 top-3 rounded-full px-2.5 py-1 font-display text-[11px] font-extrabold uppercase", open ? (urgent ? "bg-hot text-white" : "bg-base/80 text-fg backdrop-blur") : "bg-raised text-muted")}>
          {open ? endsLabel(c.closesAt) : c.status === "DRAWN" ? "Drawn" : "Closed"}
        </span>
        {c.cashAlternativePence > 0 && (
          <span className="absolute right-3 top-3 rounded-full bg-gold px-2.5 py-1 font-display text-[11px] font-extrabold text-base">or {gbp(c.cashAlternativePence, { trim: true })} cash</span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-2 text-[18px] leading-tight">{c.title}</h3>
        <div className="mt-3 flex items-end justify-between">
          <div>
            <p className="text-[11px] font-semibold text-muted">Ticket price</p>
            <p className="font-display text-[26px] font-extrabold leading-none text-gold">{gbp(c.ticketPricePence)}</p>
          </div>
          <p className="text-right text-[12px] font-semibold text-muted">
            <span className="text-fg">{c.soldCount}</span> / {c.ticketCap} sold
          </p>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-fg/10" role="progressbar" aria-valuenow={c.soldCount} aria-valuemax={c.ticketCap} aria-label={`${p}% sold`}>
          <div className="bar-gradient h-full rounded-full" style={{ width: `${Math.max(p, c.soldCount ? 2 : 0)}%` }} />
        </div>
        <span className={cn("btn mt-4 w-full", !open && "btn-ghost")}>{open ? "Enter now" : "View result"}</span>
      </div>
    </Link>
  );
}
