"use client";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";

function FanCard({ i, n, progress, spread, children }: { i: number; n: number; progress: MotionValue<number>; spread: number; children: ReactNode }) {
  const off = i - (n - 1) / 2;
  const x = useTransform(progress, [0, 1], [off * 6, off * spread]);
  const rotate = useTransform(progress, [0, 1], [off * 2, off * 7]);
  const y = useTransform(progress, [0, 1], [0, Math.abs(off) * 16]);
  return (
    <div className="absolute left-1/2 top-0 w-[clamp(150px,42vw,260px)] -translate-x-1/2" style={{ zIndex: 10 - Math.round(Math.abs(off)) }}>
      <motion.div className="origin-bottom" style={{ x, rotate, y }} whileHover={{ y: -28, transition: { duration: 0.2 } }}>
        {children}
      </motion.div>
    </div>
  );
}

/** Featured pieces start stacked like a deck and fan out into a hand as you scroll in. */
export function DeckFan({ children }: { children: ReactNode[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [width, setWidth] = useState(1000);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.offsetWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center 0.6"] });
  const n = children.length;
  const card = Math.min(260, Math.max(150, width * 0.42));
  const spread = n > 1 ? Math.min(card * 0.95, (width - card) / (n - 1)) : 0;
  if (reduce) return <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{children}</div>;
  return (
    <div ref={ref} className="relative h-[clamp(330px,95vw,540px)]">
      {children.map((c, i) => (
        <FanCard key={i} i={i} n={n} progress={scrollYProgress} spread={spread}>
          {c}
        </FanCard>
      ))}
    </div>
  );
}
