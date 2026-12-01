"use client";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";

type Step = { n: string; t: string; d: string };

/** Scroll down, the steps slide sideways. Reduced motion: a plain vertical list. */
export function HorizontalSteps({ steps, eyebrow, title }: { steps: Step[]; eyebrow: string; title: string }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const x = useTransform(scrollYProgress, [0.05, 0.95], ["0%", `-${((steps.length - 1) / steps.length) * 100}%`]);
  const bar = useTransform(scrollYProgress, [0.05, 0.95], [0, 1]);
  return (
    <section ref={ref} className="relative h-[300vh] motion-reduce:h-auto" aria-label={title}>
      <div className="sticky top-[var(--header-h,100px)] flex h-[calc(100svh-var(--header-h,100px))] flex-col justify-center overflow-hidden motion-reduce:static motion-reduce:h-auto motion-reduce:py-10">
        <div className="wrap mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow mb-2 text-gold">{eyebrow}</p>
            <h2 className="text-big">{title}</h2>
          </div>
          <div className="hidden h-1 w-40 overflow-hidden rounded-full bg-fg/10 sm:block motion-reduce:hidden">
            <motion.div style={{ scaleX: bar }} className="bar-gradient h-full origin-left" />
          </div>
        </div>
        <motion.ol style={{ x: reduce ? "0%" : x, width: `${steps.length * 100}%` }} className="flex motion-reduce:!w-auto motion-reduce:flex-col">
          {steps.map((s, i) => (
            <li key={s.n} className="w-full px-4 sm:px-6 lg:px-8" style={{ flexBasis: `${100 / steps.length}%` }}>
              <div className="mx-auto grid max-w-[1200px] items-center gap-6 md:grid-cols-[auto_1fr] md:gap-12">
                <span aria-hidden className="font-mega stroke-gold text-[clamp(9rem,38vw,22rem)] leading-[0.8]">{s.n}</span>
                <div>
                  <p className="text-[12px] font-bold uppercase tracking-[0.2em] text-muted">Step {i + 1} of {steps.length}</p>
                  <h3 className="mt-2 text-[clamp(2rem,6vw,4rem)] leading-[1]">{s.t}</h3>
                  <p className="mt-4 max-w-md text-[16px] leading-relaxed text-muted">{s.d}</p>
                  <div className="perf mt-6 max-w-md" aria-hidden />
                </div>
              </div>
            </li>
          ))}
        </motion.ol>
      </div>
    </section>
  );
}
