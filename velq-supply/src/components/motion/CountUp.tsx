"use client";
import { animate, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

/** Counts up TO the real figure when scrolled into view. Server renders the real number, so no-JS is correct. */
export function CountUp({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(value);
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!reduce && value > 0) {
      setArmed(true);
      setDisplay(0);
    }
  }, [reduce, value]);

  useEffect(() => {
    if (!armed || !inView) return;
    const controls = animate(0, value, { duration: Math.min(1.4, 0.4 + value / 300), ease: [0.16, 1, 0.3, 1], onUpdate: (v) => setDisplay(Math.round(v)) });
    return () => controls.stop();
  }, [armed, inView, value]);

  return (
    <span ref={ref} className={className}>
      {display}
    </span>
  );
}
