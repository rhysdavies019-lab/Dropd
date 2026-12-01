"use client";
import { motion, useAnimationFrame, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, useVelocity, wrap } from "framer-motion";
import { useRef } from "react";
import { cn } from "@/lib/cn";

/** Giant streaming type. Speeds up and leans with your scroll speed; reverses when you scroll up. */
export function VelocityMarquee({ items, baseSpeed = 3, className, reverse }: { items: string[]; baseSpeed?: number; className?: string; reverse?: boolean }) {
  const reduce = useReducedMotion();
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const v = useVelocity(scrollY);
  const smooth = useSpring(v, { damping: 50, stiffness: 300 });
  const factor = useTransform(smooth, [-2000, 0, 2000], [-4, 0, 4], { clamp: false });
  const skew = useTransform(smooth, [-2500, 0, 2500], [8, 0, -8]);
  const dir = useRef(reverse ? -1 : 1);
  const x = useTransform(baseX, (val) => `${wrap(-50, 0, val)}%`);

  useAnimationFrame((_, delta) => {
    if (reduce) return;
    let move = dir.current * baseSpeed * (delta / 1000);
    const f = factor.get();
    if (f < 0) dir.current = reverse ? 1 : -1;
    else if (f > 0) dir.current = reverse ? -1 : 1;
    move += dir.current * move * Math.abs(f);
    baseX.set(baseX.get() - move);
  });

  const row = (
    <span className="flex shrink-0 items-center">
      {items.map((t, i) => (
        <span key={i} className="flex items-center">
          <span className={cn("px-4", i % 2 ? "stroke-text" : "text-fg")}>{t}</span>
          <svg aria-hidden width="0.5em" height="0.5em" viewBox="0 0 10 10" className="mx-2 text-gold">
            <path d="M5 0l1.4 3.6L10 5 6.4 6.4 5 10 3.6 6.4 0 5l3.6-1.4z" fill="currentColor" />
          </svg>
        </span>
      ))}
    </span>
  );
  return (
    <div className={cn("overflow-hidden py-2", className)} aria-label={items.join(" · ")} role="marquee">
      <motion.div aria-hidden className="font-mega flex w-max whitespace-nowrap text-[clamp(3.2rem,11vw,9rem)] leading-[1]" style={{ x: reduce ? "0%" : x, skewX: reduce ? 0 : skew }}>
        {row}
        {row}
        {row}
        {row}
      </motion.div>
    </div>
  );
}
