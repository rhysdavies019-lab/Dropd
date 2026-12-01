import { ago, type ActivityItem } from "@/lib/activity";
import { cn } from "@/lib/cn";

const ICON = { tickets: "◆", giveaway: "◇", winner: "★" } as const;

/** "Live now" strip of real entries. Hidden entirely when there's nothing real to show. */
export function ActivityTicker({ items }: { items: ActivityItem[] }) {
  if (!items.length) return null;
  const loop = items.length < 6 ? [...items, ...items, ...items] : items;
  return (
    <section aria-label="Recent activity" className="wrap mt-8">
      <div className="flex items-center overflow-hidden border-y border-line">
        <p className="flex shrink-0 items-center gap-2 border-r border-line py-3 pr-4 font-display text-[13px] font-extrabold">
          <span className="h-2 w-2 animate-pulseDot rounded-full bg-live" aria-hidden /> Live
        </p>
        <div className="relative min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)]">
          <ul className="marquee-track flex w-max animate-marquee gap-8 py-3 pl-4">
            {[...loop, ...loop].map((i, n) => (
              <li key={`${i.id}-${n}`} className="flex items-center gap-2 whitespace-nowrap text-[13px]" aria-hidden={n >= loop.length}>
                <span aria-hidden className="text-gold">{ICON[i.kind]}</span>
                <span className={cn("font-semibold", i.kind === "winner" && "text-gold")}>{i.who}</span>
                <span className="text-muted">{i.what}</span>
                <span className="text-dim">· {ago(i.at)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
