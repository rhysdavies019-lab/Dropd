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
  if (h < 24) return `Ends in ${Math.max(1, Math.floor(h))}h`;
  const day = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", weekday: "long" }).format(closesAt);
  return h < 24 * 6 ? `Ends ${day}` : `Ends in ${Math.floor(h / 24)} days`;
}

/** Photo, name, status line with a yellow dot, yellow price. Nothing else. */
export function CompetitionCard({ c, className, priority }: { c: Competition; className?: string; priority?: boolean }) {
  const open = isOpen(c);
  const p = pct(c.soldCount, c.ticketCap);
  return (
    <Link href={`/competitions/${c.slug}`} className={cn("card group block overflow-hidden transition-colors hover:border-fg/20", className)}>
      <div className="relative aspect-[4/3] overflow-hidden bg-raised">
        {c.images[0] && <Image src={c.images[0]} alt={c.prizeName} fill priority={priority} sizes="(max-width: 768px) 80vw, 33vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />}
        {c.cashAlternativePence > 0 && (
          <span className="absolute right-3 top-3 rounded-md bg-gold px-2 py-1 text-[11px] font-bold text-base">or {gbp(c.cashAlternativePence, { trim: true })} cash</span>
        )}
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="line-clamp-1 font-display text-[16px] font-bold">{c.title}</p>
            <p className="mt-1 flex items-center gap-1.5 text-[13px] font-medium text-muted">
              <span className={cn("h-2 w-2 rounded-full", open ? "bg-gold" : "bg-dim")} aria-hidden />
              {open ? endsLabel(c.closesAt) : c.status === "DRAWN" ? "Drawn" : "Closed"}
            </p>
          </div>
          <p className="shrink-0 font-display text-[17px] font-bold text-gold">{gbp(c.ticketPricePence)}</p>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-fg/10" role="progressbar" aria-valuenow={c.soldCount} aria-valuemax={c.ticketCap} aria-label={`${p}% sold`}>
            <div className="h-full rounded-full bg-gold" style={{ width: `${Math.max(p, c.soldCount ? 2 : 0)}%` }} />
          </div>
          <span className="text-[12px] font-medium text-muted">{c.soldCount}/{c.ticketCap}</span>
        </div>
      </div>
    </Link>
  );
}
