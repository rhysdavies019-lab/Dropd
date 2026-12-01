"use client";
import { useAnimate, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef } from "react";
import { CountUp } from "@/components/motion/CountUp";
import { cn } from "@/lib/cn";

const MILESTONES = [25, 50, 75, 90];

/** "X / 349 SOLD" — real database figures only. Fills on scroll into view; milestone ticks light up as passed. */
export function SoldBar({ sold, cap, tone = "light", className, compact }: { sold: number; cap: number; tone?: "light" | "dark"; className?: string; compact?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const [fill, animate] = useAnimate<HTMLDivElement>();
  // Server HTML shows the real fill. With JS (and motion allowed) it resets to 0 and fills on view.
  useEffect(() => {
    if (reduce || !fill.current) return;
    if (!inView) {
      fill.current.style.transform = "scaleX(0)";
      return;
    }
    animate(fill.current, { scaleX: [0, 1] }, { duration: 1.1, ease: [0.16, 1, 0.3, 1] });
  }, [inView, reduce, animate, fill]);
  const pct = cap ? Math.min(100, (sold / cap) * 100) : 0;
  const pctLabel = Math.floor(pct);
  const milestone = [...MILESTONES].reverse().find((m) => pctLabel >= m);
  const light = tone === "light";
  return (
    <div ref={ref} className={cn("w-full", className)}>
      <div className="mb-2 flex items-end justify-between gap-3">
        <p className={cn("font-display leading-none", compact ? "text-[20px]" : "text-[28px] sm:text-[34px]", light ? "text-paper" : "text-ink")}>
          <CountUp value={sold} className="tabular" /> <span className={light ? "text-paper/60" : "text-smoke"}>/ {cap} SOLD</span>
        </p>
        <p className={cn("eyebrow", light ? "text-paper/80" : "text-ink")}>
          {milestone ? <span className="mr-2 bg-gold px-1.5 py-0.5 text-ink">{milestone}% sold</span> : null}
          {pctLabel}%
        </p>
      </div>
      <div
        className={cn("relative h-3 w-full overflow-hidden", light ? "bg-paper/15" : "bg-ink/10")}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={cap}
        aria-valuenow={sold}
        aria-label={`${sold} of ${cap} tickets sold`}
      >
        <div ref={fill} className={cn("absolute inset-y-0 left-0 origin-left", light ? "bg-paper" : "bg-ink")} style={{ width: `${pct}%` }} />
        {MILESTONES.map((m) => (
          <span key={m} aria-hidden className={cn("absolute inset-y-0 w-[2px]", pctLabel >= m ? "bg-gold" : light ? "bg-paper/30" : "bg-ink/25")} style={{ left: `${m}%` }} />
        ))}
      </div>
    </div>
  );
}
