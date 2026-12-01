"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Swipeable, snap-scrolling row with arrow buttons (desktop). Works as a plain scroll row without JS. */
export function Carousel({ children, title, eyebrow, action, className }: { children: ReactNode; title?: ReactNode; eyebrow?: string; action?: ReactNode; className?: string }) {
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
  const go = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.85, behavior: "smooth" });
  return (
    <div className={className}>
      {(title || action) && (
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            {eyebrow && <p className="eyebrow mb-2 text-gold">{eyebrow}</p>}
            {title && <h2 className="text-big">{title}</h2>}
          </div>
          <div className="flex items-center gap-2">
            {action}
            <div className="hidden gap-2 sm:flex">
              {([-1, 1] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => go(d)}
                  disabled={d === -1 ? edge.start : edge.end}
                  aria-label={d === -1 ? "Scroll left" : "Scroll right"}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-raised text-lg transition-colors hover:border-gold/60 disabled:opacity-30"
                >
                  {d === -1 ? "‹" : "›"}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      <div ref={ref} className={cn("no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-4 pb-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8")}>
        {children}
      </div>
    </div>
  );
}
