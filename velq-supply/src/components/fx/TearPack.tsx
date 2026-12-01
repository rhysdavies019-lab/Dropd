"use client";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef, type ReactNode } from "react";

/** The free giveaway arrives as a sealed pack — the foil top tears away as it scrolls into view. */
export function TearPack({ label, children }: { label: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.95", "start 0.35"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, -140]);
  const x = useTransform(scrollYProgress, [0, 1], [0, 90]);
  const rotate = useTransform(scrollYProgress, [0, 1], [0, -9]);
  const opacity = useTransform(scrollYProgress, [0.55, 1], [1, 0]);
  const bodyY = useTransform(scrollYProgress, [0, 1], [40, 0]);
  return (
    <div ref={ref} className="relative overflow-x-clip pt-2">
      <motion.div
        aria-hidden
        style={reduce ? undefined : { y, x, rotate, opacity }}
        className="foil-blue zigzag-bottom relative z-10 mx-auto -mb-6 flex h-20 w-[92%] items-center justify-center rounded-t-[28px] motion-reduce:hidden"
      >
        <span className="font-mega text-[22px] tracking-wide text-base sm:text-[28px]">{label}</span>
      </motion.div>
      <motion.div style={reduce ? undefined : { y: bodyY }}>{children}</motion.div>
    </div>
  );
}
