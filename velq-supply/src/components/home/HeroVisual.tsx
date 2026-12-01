"use client";
import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";

/** Prize on a gold glow. Gently lifts and tilts as you scroll — transform only. */
export function HeroVisual({ src, alt, badge }: { src: string; alt: string; badge?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, 60]);
  const rotate = useTransform(scrollYProgress, [0, 1], [0, -4]);
  const scale = useTransform(scrollYProgress, [0, 1], [1, 0.94]);
  return (
    <div ref={ref} className="relative h-full min-h-[300px] w-full">
      <div aria-hidden className="glow-gold absolute inset-0 scale-125 opacity-90 blur-2xl" />
      <motion.div style={reduce ? { y: 0, rotate: 0, scale: 1 } : { y, rotate, scale }} className="relative h-full w-full overflow-hidden rounded-[28px] border border-gold/30 shadow-glow">
        <Image src={src} alt={alt} fill priority sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
        <span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-1/4 animate-shine bg-white/10" />
        {badge && <span className="absolute bottom-3 left-3 rounded-full bg-base/80 px-3 py-1.5 font-display text-[12px] font-extrabold text-gold backdrop-blur">{badge}</span>}
      </motion.div>
    </div>
  );
}
