"use client";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef, type ReactNode } from "react";

/**
 * Pinned hero: the prize card holds in place while you scroll and flips over to show its stats.
 * It's a pin, not scroll-jacking — the page scrolls normally. Reduced motion: no pin, no flip.
 */
export function HeroStage({ headline, front, back, cta }: { headline: ReactNode; front: ReactNode; back: ReactNode; cta: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const rotateY = useTransform(scrollYProgress, [0.08, 0.5], [0, 180]);
  const rotateZ = useTransform(scrollYProgress, [0.08, 0.3, 0.5], [-3, 4, 0]);
  const scale = useTransform(scrollYProgress, [0, 0.3, 0.55], [1, 1.06, 1]);
  const glow = useTransform(scrollYProgress, [0, 0.3, 0.6], [0.6, 1, 0.7]);
  const textY = useTransform(scrollYProgress, [0, 0.6], [0, -30]);
  const hint = useTransform(scrollYProgress, [0, 0.08], [1, 0]);

  return (
    <section ref={ref} className="relative h-[180vh] overflow-x-clip motion-reduce:h-auto" aria-labelledby="hero-title">
      <div className="sticky top-[var(--header-h,100px)] flex h-[calc(100svh-var(--header-h,100px)-64px)] items-center md:h-[calc(100svh-var(--header-h,100px))] overflow-hidden motion-reduce:static motion-reduce:h-auto motion-reduce:py-8">
        <motion.div aria-hidden style={{ opacity: reduce ? 0.7 : glow }} className="glow-gold pointer-events-none absolute left-1/2 top-1/2 h-[90vmin] w-[90vmin] -translate-x-1/2 -translate-y-1/2 blur-2xl lg:left-[72%]" />
        <div className="wrap relative grid items-center gap-4 [grid-template-areas:'h''c''a'] lg:grid-cols-[1.15fr_1fr] lg:gap-x-12 lg:[grid-template-areas:'h_c''a_c']">
          <motion.div style={{ y: reduce ? 0 : textY }} className="[grid-area:h] lg:self-end">
            {headline}
          </motion.div>
          <div className="mx-auto w-[min(58vw,400px)] [grid-area:c] [perspective:1400px] max-lg:w-[min(50vw,29svh)]">
            <motion.div style={{ rotateY: reduce ? 0 : rotateY, rotateZ: reduce ? 0 : rotateZ, scale: reduce ? 1 : scale, transformStyle: "preserve-3d" }} className="relative">
              <div style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}>{front}</div>
              <div className="absolute inset-0" style={{ transform: "rotateY(180deg)", backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}>
                {back}
              </div>
            </motion.div>
          </div>
          <motion.div style={{ y: reduce ? 0 : textY }} className="[grid-area:a] lg:self-start">
            {cta}
          </motion.div>
        </div>
        <motion.p style={{ opacity: hint }} aria-hidden className="absolute bottom-4 left-1/2 hidden -translate-x-1/2 items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-muted motion-reduce:hidden sm:flex">
          Scroll to flip
          <motion.span animate={{ y: [0, 5, 0] }} transition={{ duration: 1.4, repeat: Infinity }}>↓</motion.span>
        </motion.p>
      </div>
    </section>
  );
}
