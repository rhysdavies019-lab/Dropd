import Image from "next/image";
import Link from "next/link";
import type { Competition } from "@prisma/client";
import { drawDateShort, gbp, pct } from "@/lib/format";
import { isOpen } from "@/lib/entries";

export function CompetitionCard({ c }: { c: Competition }) {
  const open = isOpen(c);
  const p = pct(c.soldCount, c.ticketCap);
  return (
    <Link href={`/competitions/${c.slug}`} className="group block border-2 border-ink bg-paper">
      <div className="relative aspect-[4/5] overflow-hidden bg-ink">
        {c.images[0] && <Image src={c.images[0]} alt={c.prizeName} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover" />}
        <span className="eyebrow absolute left-3 top-3 bg-gold px-2 py-1 text-ink">{open ? "Live" : c.status === "DRAWN" ? "Drawn" : "Closed"}</span>
      </div>
      <div className="p-4">
        <h3 className="text-[28px] leading-[0.95]">{c.headline}</h3>
        {c.cashHeadline && <p className="mt-1 font-display text-[20px]">{c.cashHeadline}</p>}
        <div className="mt-4 flex items-end justify-between">
          <p className="font-display text-[40px] leading-none">{gbp(c.ticketPricePence)}</p>
          <p className="eyebrow text-right text-smoke">
            {c.soldCount} / {c.ticketCap} sold
            <br />
            Draw {drawDateShort(c.drawAt)}
          </p>
        </div>
        <div className="mt-3 h-2 bg-ink/10" role="progressbar" aria-valuenow={c.soldCount} aria-valuemax={c.ticketCap} aria-label={`${p}% sold`}>
          <div className="h-full bg-ink" style={{ width: `${p}%` }} />
        </div>
        <span className="btn mt-4 w-full">{open ? "Enter now" : "View result"}</span>
      </div>
    </Link>
  );
}
