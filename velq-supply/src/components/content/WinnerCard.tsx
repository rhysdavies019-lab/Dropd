import Image from "next/image";
import { drawDateLong } from "@/lib/format";

export type WinnerRow = { id: string; kind: "competition" | "giveaway"; prize: string; firstName: string | null; town: string | null; ticket: number | null; drawAt: Date; videoUrl: string | null; image?: string };

/** First name + town only. Ticket number shown for paid competitions only. */
export function WinnerCard({ w }: { w: WinnerRow }) {
  return (
    <article className="flex h-full flex-col border border-line bg-surface rounded-2xl">
      {w.image && (
        <div className="relative aspect-[4/3] border-b border-line">
          <Image src={w.image} alt={w.prize} fill sizes="(max-width: 640px) 100vw, 33vw" className="object-cover" />
        </div>
      )}
      <div className="flex flex-1 flex-col p-5">
        <p className="eyebrow text-muted">{w.kind === "competition" ? "Competition winner" : "Free giveaway winner"}</p>
        <h3 className="mt-2 text-[32px] leading-none">
          {w.firstName ?? "Winner"}
          {w.town ? `, ${w.town}` : ""}
        </h3>
        <p className="mt-3 text-[14px] font-semibold">{w.prize}</p>
        <p className="mt-1 text-[13px] text-muted">
          {w.kind === "competition" && w.ticket ? `Ticket #${w.ticket} · ` : ""}
          Drawn {drawDateLong(w.drawAt)}
        </p>
        {w.videoUrl && (
          <a href={w.videoUrl} target="_blank" rel="noopener" className="eyebrow mt-auto inline-block self-start border-b border-line pt-4">
            Watch the draw ↗
          </a>
        )}
      </div>
    </article>
  );
}
