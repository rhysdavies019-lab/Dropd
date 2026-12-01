"use client";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { cn } from "@/lib/cn";

/** Huge outlined VELQ SUPPLY that drifts left (0 → -120px) as the section scrolls past. */
export function GiantWordmark({ className, tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const x = useTransform(scrollYProgress, [0, 1], [0, -120]);
  return (
    <div ref={ref} aria-hidden className={cn("pointer-events-none absolute inset-x-0 select-none overflow-hidden", className)}>
      <motion.div
        style={reduce ? undefined : { x }}
        className={cn("whitespace-nowrap font-display text-[clamp(120px,24vw,360px)] leading-none text-outline", tone === "dark" ? "text-ink/[0.07]" : "text-paper/[0.09]")}
      >
        VELQ SUPPLY VELQ SUPPLY
      </motion.div>
    </div>
  );
}
