import { cn } from "@/lib/cn";

/** CSS keyframe marquee, ~20s loop, pauses on hover. Static under reduced motion. */
export function Marquee({ items, className, tone = "dark" }: { items: string[]; className?: string; tone?: "dark" | "light" | "navy" }) {
  const text = items.map((i) => `${i} •`).join(" ");
  const bg = tone === "dark" ? "bg-ink text-paper" : tone === "navy" ? "bg-navy text-cream" : "bg-paper text-ink border-y-2 border-ink";
  return (
    <div className={cn("overflow-hidden py-3", bg, className)} role="marquee" aria-label={items.join(". ")}>
      <div className="marquee-track flex w-max animate-marquee whitespace-nowrap" aria-hidden>
        {[0, 1].map((k) => (
          <span key={k} className="eyebrow pr-6 text-[12px] sm:text-[13px]">
            {text} {text}
          </span>
        ))}
      </div>
    </div>
  );
}
