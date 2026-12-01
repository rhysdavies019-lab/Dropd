"use client";
import { useAnimate, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef } from "react";
import { CountUp } from "@/components/motion/CountUp";
import { cn } from "@/lib/cn";

const MILESTONES = [25, 50, 75, 90];

/** "X / 349 sold" — real database figures only. Fills on scroll into view; milestones light up as passed. */
export function SoldBar({ sold, cap, className, compact }: { sold: number; cap: number; tone?: "light" | "dark"; className?: string; compact?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const [fill, animate] = useAnimate<HTMLDivElement>();
  useEffect(() => {
    if (reduce || !fill.current) return;
    if (!inView) {
      fill.current.style.transform = "scaleX(0)";
      return;
    }
    animate(fill.current, { scaleX: [0, 1] }, { duration: 1.2, ease: [0.16, 1, 0.3, 1] });
  }, [inView, reduce, animate, fill]);
  const pct = cap ? Math.min(100, (sold / cap) * 100) : 0;
  const pctLabel = Math.floor(pct);
  const milestone = [...MILESTONES].reverse().find((m) => pctLabel >= m);
  const left = cap - sold;
  return (
    <div ref={ref} className={cn("w-full", className)}>
      <div className="mb-2 flex items-end justify-between gap-3">
        <p className={cn("font-display font-extrabold leading-none", compact ? "text-[15px]" : "text-[20px]")}>
          <CountUp value={sold} className="tabular text-gold" /> <span className="text-muted">/ {cap} sold</span>
        </p>
        <p className="flex items-center gap-2 font-display text-[13px] font-bold">
          {milestone && <span className="rounded-full bg-hot/15 px-2 py-0.5 text-[11px] text-hot">🔥 {milestone}% gone</span>}
          <span className="text-muted">{left > 0 ? `${left} left` : "Sold out"}</span>
        </p>
      </div>
      <div className="relative h-3 w-full overflow-hidden rounded-full bg-fg/10" role="progressbar" aria-valuemin={0} aria-valuemax={cap} aria-valuenow={sold} aria-label={`${sold} of ${cap} tickets sold`}>
        <div ref={fill} className="bar-gradient absolute inset-y-0 left-0 origin-left rounded-full" style={{ width: `${Math.max(pct, sold ? 2 : 0)}%` }}>
          <span aria-hidden className="absolute inset-y-0 left-0 w-1/3 animate-shine bg-white/40" />
        </div>
        {MILESTONES.map((m) => (
          <span key={m} aria-hidden className={cn("absolute inset-y-0 w-[2px]", pctLabel >= m ? "bg-base/40" : "bg-fg/15")} style={{ left: `${m}%` }} />
        ))}
      </div>
    </div>
  );
}
