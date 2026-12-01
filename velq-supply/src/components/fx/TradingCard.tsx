import Image from "next/image";
import Link from "next/link";
import type { Competition } from "@prisma/client";
import { HoloCard } from "./HoloCard";
import { gbp, pct } from "@/lib/format";
import { isOpen } from "@/lib/entries";
import { cn } from "@/lib/cn";

const ukDay = (d: Date) => new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", weekday: "short", day: "numeric", month: "short" }).format(d);

export function endsLabel(closesAt: Date, now = new Date()) {
  const ms = closesAt.getTime() - now.getTime();
  if (ms <= 0) return "Closed";
  const h = ms / 3600_000;
  if (h < 1) return "Ends in minutes";
  if (h < 24) return `Ends in ${Math.floor(h)}h`;
  const day = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", weekday: "long" }).format(closesAt);
  return h < 24 * 6 ? `Ends ${day}` : `Ends in ${Math.floor(h / 24)} days`;
}

/** The card face (no link, no tilt) — reused by the hero flip and the competition cards. */
export function CompCardFace({ c, no, label = "Main draw", priority, compact }: { c: Competition; no: number; label?: string; priority?: boolean; compact?: boolean }) {
  const open = isOpen(c);
  const p = pct(c.soldCount, c.ticketCap);
  return (
    <div className="foil-gold rounded-[22px] p-[5px] shadow-[0_30px_80px_-30px_rgba(255,194,61,.55)]">
      <div className="relative overflow-hidden rounded-[18px] bg-[#0d0f1c]">
        <div className="flex items-center justify-between px-3 pb-2 pt-2.5">
          <span className="font-display text-[11px] font-extrabold uppercase tracking-[0.14em] text-gold">{label}</span>
          <span className="font-mega text-[13px] text-fg/60">No. {String(no).padStart(3, "0")}</span>
        </div>
        <div className={cn("relative mx-2 overflow-hidden rounded-[12px] border border-gold/40 bg-raised", compact ? "aspect-square" : "aspect-[4/5]")}>
          {c.images[0] && <Image src={c.images[0]} alt={c.prizeName} fill priority={priority} sizes="(max-width: 768px) 80vw, 420px" className="object-cover" />}
          {open && (
            <span className="absolute left-2 top-2 rounded-full bg-hot px-2.5 py-1 font-display text-[10px] font-extrabold uppercase text-white">{endsLabel(c.closesAt)}</span>
          )}
          {c.cashAlternativePence > 0 && (
            <span className="absolute bottom-2 right-2 rotate-[-4deg] rounded-md bg-gold px-2 py-1 font-mega text-[14px] text-base shadow-lg">or {gbp(c.cashAlternativePence, { trim: true })} cash</span>
          )}
        </div>
        <div className="px-3 pt-3">
          <p className="line-clamp-2 font-display text-[16px] font-extrabold leading-tight">{c.title}</p>
        </div>
        <dl className="mx-3 mt-3 grid grid-cols-3 divide-x divide-line rounded-xl bg-raised/80 py-2 text-center">
          <div>
            <dt className="text-[9px] font-bold uppercase tracking-wider text-muted">Ticket</dt>
            <dd className="font-mega text-[18px] text-gold">{gbp(c.ticketPricePence)}</dd>
          </div>
          <div>
            <dt className="text-[9px] font-bold uppercase tracking-wider text-muted">Max odds</dt>
            <dd className="font-mega text-[18px]">1/{c.ticketCap}</dd>
          </div>
          <div>
            <dt className="text-[9px] font-bold uppercase tracking-wider text-muted">Draw</dt>
            <dd className="font-mega text-[18px]">{ukDay(c.drawAt)}</dd>
          </div>
        </dl>
        <div className="px-3 pb-3 pt-3">
          <div className="flex justify-between text-[10px] font-bold uppercase tracking-wider text-muted">
            <span>{c.soldCount} / {c.ticketCap} sold</span>
            <span className={p >= 50 ? "text-hot" : ""}>{p}%</span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-fg/10">
            <div className="bar-gradient h-full rounded-full" style={{ width: `${Math.max(p, c.soldCount ? 3 : 0)}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
}

/** A competition as a collectible card: foil frame, tilt + holo sheen, one tap to enter. */
export function CompTradingCard({ c, no, className, priority }: { c: Competition; no: number; className?: string; priority?: boolean }) {
  const open = isOpen(c);
  return (
    <Link href={`/competitions/${c.slug}`} className={cn("group block", className)} aria-label={`${c.title} — ${open ? "enter now" : "view result"}`}>
      <HoloCard className="rounded-[22px] transition-transform duration-300 group-hover:-translate-y-2">
        <CompCardFace c={c} no={no} priority={priority} />
      </HoloCard>
      <span className={cn("btn mt-4 w-full", !open && "btn-ghost")}>{open ? "Enter now" : "View result"}</span>
    </Link>
  );
}

/** Face-down card — what's coming next. */
export function CardBack({ title, sub, href, className }: { title: string; sub?: string; href?: string; className?: string }) {
  const body = (
    <HoloCard className="rounded-[22px]">
      <div className="foil-blue rounded-[22px] p-[5px]">
        <div className="card-back relative flex aspect-[5/7] flex-col items-center justify-center overflow-hidden rounded-[18px] p-6 text-center">
          <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-gold/50 bg-base/70">
            <span className="font-mega text-[44px] text-gold">Q</span>
          </div>
          <p className="mt-6 font-display text-[20px] font-extrabold leading-tight">{title}</p>
          {sub && <p className="mt-2 text-[13px] text-muted">{sub}</p>}
        </div>
      </div>
    </HoloCard>
  );
  return href ? (
    <a href={href} target="_blank" rel="noopener" className={cn("block", className)}>
      {body}
    </a>
  ) : (
    <div className={className}>{body}</div>
  );
}
