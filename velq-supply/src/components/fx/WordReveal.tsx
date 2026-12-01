"use client";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

function Word({ children, progress, range, highlight }: { children: string; progress: MotionValue<number>; range: [number, number]; highlight?: boolean }) {
  const opacity = useTransform(progress, range, [0.14, 1]);
  const y = useTransform(progress, range, [8, 0]);
  return (
    <motion.span style={{ opacity, y }} className={cn("mr-[0.25em] inline-block", highlight && "text-gold")}>
      {children}
    </motion.span>
  );
}

/** Words light up one by one as you scroll through. Fully visible without JS or with reduced motion. */
export function WordReveal({ text, className, highlight = [] }: { text: string; className?: string; highlight?: string[] }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const reduce = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.4"] });
  const words = text.split(" ");
  const hl = new Set(highlight.map((w) => w.toLowerCase()));
  return (
    <p ref={ref} className={className}>
      {!mounted || reduce
        ? words.map((w, i) => (
            <span key={i} className={cn("mr-[0.25em] inline-block", hl.has(w.toLowerCase().replace(/[^a-z]/g, "")) && "text-gold")}>
              {w}
            </span>
          ))
        : words.map((w, i) => (
            <Word key={i} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]} highlight={hl.has(w.toLowerCase().replace(/[^a-z]/g, ""))}>
              {w}
            </Word>
          ))}
    </p>
  );
}
