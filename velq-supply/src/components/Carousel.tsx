"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";

/** Crown-style row: small bold title, round arrow buttons, snap-scrolling cards. */
export function Carousel({ children, title, action }: { children: ReactNode; title?: ReactNode; eyebrow?: string; action?: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const on = () => setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 });
    on();
    el.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      el.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, []);
  const go = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: "smooth" });
  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-4">
        {title && <h2 className="section-title">{title}</h2>}
        <div className="flex items-center gap-3">
          {action}
          {([-1, 1] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => go(d)}
              disabled={d === -1 ? edge.start : edge.end}
              aria-label={d === -1 ? "Previous" : "Next"}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-fg transition-opacity disabled:opacity-35"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
                <path d={d === -1 ? "M15 18l-6-6 6-6" : "M9 18l6-6-6-6"} />
              </svg>
            </button>
          ))}
        </div>
      </div>
      <div ref={ref} className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-4 sm:-mx-6 sm:gap-4 sm:px-6 lg:-mx-8 lg:px-8">
        {children}
      </div>
    </div>
  );
}
