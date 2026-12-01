"use client";
import { motion, useMotionTemplate, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useSpring } from "framer-motion";
import { useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Trading-card physics: tilts toward the mouse with a holographic foil sheen.
 * On touch screens the sheen sweeps as the card scrolls past instead. Transform/opacity only.
 */
export function HoloCard({ children, className, max = 14, style }: { children: ReactNode; className?: string; max?: number; style?: CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const hovering = useRef(false);
  const rx = useSpring(0, { stiffness: 180, damping: 18 });
  const ry = useSpring(0, { stiffness: 180, damping: 18 });
  const mx = useMotionValue(50);
  const my = useMotionValue(30);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    if (hovering.current) return;
    mx.set(20 + v * 60);
    my.set(v * 100);
  });
  const mxs = useMotionTemplate`${mx}%`;
  const mys = useMotionTemplate`${my}%`;

  return (
    <motion.div
      ref={ref}
      className={cn("holo relative", className)}
      style={{ ...style, rotateX: reduce ? 0 : rx, rotateY: reduce ? 0 : ry, transformPerspective: 900, ["--mx" as string]: mxs, ["--my" as string]: mys }}
      onPointerMove={(e) => {
        if (reduce || e.pointerType !== "mouse" || !ref.current) return;
        hovering.current = true;
        const r = ref.current.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        ry.set((px - 0.5) * max * 2);
        rx.set(-(py - 0.5) * max * 2);
        mx.set(px * 100);
        my.set(py * 100);
      }}
      onPointerLeave={() => {
        hovering.current = false;
        rx.set(0);
        ry.set(0);
      }}
    >
      {children}
      <span aria-hidden className="holo-foil" />
      <span aria-hidden className="holo-shine" />
    </motion.div>
  );
}
