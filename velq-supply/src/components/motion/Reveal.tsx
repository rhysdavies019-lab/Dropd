"use client";
import { useEffect, useRef, type ElementType, type ReactNode, type CSSProperties } from "react";
import { cn } from "@/lib/cn";

/** Fade + slide 24px once, as it enters view. Transform/opacity only. Never hides content without JS. */
export function Reveal({ children, className, delay = 0, as: Tag = "div", style }: { children: ReactNode; className?: string; delay?: number; as?: ElementType; style?: CSSProperties }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref} className={cn("reveal", className)} style={{ ...style, ["--reveal-delay" as string]: `${delay}s` }}>
      {children}
    </Tag>
  );
}

/** Staggers direct children 0.08s apart. */
export function RevealGroup({ children, className, step = 0.08 }: { children: ReactNode[]; className?: string; step?: number }) {
  return (
    <div className={className}>
      {children.map((child, i) => (
        <Reveal key={i} delay={Math.min(i, 8) * step}>
          {child}
        </Reveal>
      ))}
    </div>
  );
}
