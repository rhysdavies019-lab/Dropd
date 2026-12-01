"use client";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

/** Fruit-machine digits that roll up to the REAL number when scrolled into view. Correct without JS. */
export function Odometer({ value, className, pad = 0 }: { value: number; className?: string; pad?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const reduce = useReducedMotion();
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!reduce) setArmed(true);
  }, [reduce]);
  const digits = String(value).padStart(pad, "0").split("");
  const rolling = armed && inView;
  return (
    <span ref={ref} className={cn("tabular inline-flex overflow-hidden leading-none", className)} aria-label={String(value)}>
      {digits.map((d, i) => {
        const n = Number(d);
        return (
          <span key={i} aria-hidden className="relative inline-block h-[1em] w-[0.62em] overflow-hidden">
            <motion.span
              className="absolute left-0 top-0 flex flex-col"
              initial={false}
              animate={{ y: armed ? (rolling ? `-${n + 10}em` : "0em") : `-${n + 10}em` }}
              transition={{ duration: armed ? 1.2 + i * 0.18 : 0, ease: [0.2, 0.9, 0.25, 1] }}
            >
              {Array.from({ length: 20 }, (_, k) => (
                <span key={k} className="block h-[1em] text-center">
                  {k % 10}
                </span>
              ))}
            </motion.span>
          </span>
        );
      })}
    </span>
  );
}
