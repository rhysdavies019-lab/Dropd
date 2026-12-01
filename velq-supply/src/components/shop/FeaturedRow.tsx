"use client";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef, type ReactNode } from "react";

/** Mobile: native snap-scroll row. Desktop: the row slides sideways as you scroll down — like crates being unpacked. */
export function FeaturedRow({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const x = useTransform(scrollYProgress, [0, 1], ["6%", "-14%"]);
  return (
    <div ref={ref} className="relative">
      <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 md:hidden">{children}</div>
      <motion.div style={reduce ? undefined : { x }} className="hidden gap-6 md:flex">
        {children}
      </motion.div>
    </div>
  );
}
