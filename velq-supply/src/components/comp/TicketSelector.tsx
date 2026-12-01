"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { gbp } from "@/lib/format";
import { track } from "@/lib/analytics";
import { cn } from "@/lib/cn";

type Props = {
  slug: string;
  pricePence: number;
  maxPerPerson: number;
  remaining: number;
  open: boolean;
  pctSold: number;
  tone?: "light" | "dark";
  contentName: string;
};

const PICKS = [1, 5, 10, 20];

/** Quick-picks + stepper + live total. Morphs into a sticky mobile bar (slides, never pops) once scrolled past. */
export function TicketSelector({ slug, pricePence, maxPerPerson, remaining, open, pctSold, tone = "light", contentName }: Props) {
  const router = useRouter();
  const max = Math.max(0, Math.min(maxPerPerson, remaining));
  const [qty, setQty] = useState(Math.min(5, max) || 1);
  const ref = useRef<HTMLFormElement>(null);
  const [showSticky, setShowSticky] = useState(false);
  const [footerVisible, setFooterVisible] = useState(false);
  const reduce = useReducedMotion();
  const light = tone === "light";

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setShowSticky(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(el);
    const footer = document.getElementById("site-footer");
    const fo = footer ? new IntersectionObserver(([e]) => setFooterVisible(e.isIntersecting), { threshold: 0 }) : null;
    if (footer && fo) fo.observe(footer);
    return () => {
      io.disconnect();
      fo?.disconnect();
    };
  }, []);

  const enter = (q = qty) => {
    track("InitiateCheckout", { value: (q * pricePence) / 100, currency: "GBP", num_items: q, content_name: contentName });
    router.push(`/competitions/${slug}/enter?qty=${q}`);
  };
  const action = `/competitions/${slug}/enter`;

  if (!open || max === 0) {
    return (
      <div className={cn("border-2 p-4 text-center", light ? "border-paper/40 text-paper" : "border-ink")}>
        <p className="font-display text-2xl">{remaining === 0 ? "SOLD OUT" : "ENTRIES CLOSED"}</p>
      </div>
    );
  }

  return (
    <>
      {/* A real GET form: ENTER NOW works even before JavaScript has loaded. */}
      <form
        action={action}
        method="get"
        ref={ref}
        className={cn("w-full", light ? "text-paper" : "text-ink")}
        onSubmit={(e) => {
          e.preventDefault();
          enter();
        }}
      >
        <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Quick pick ticket quantity">
          {PICKS.filter((p) => p <= max).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setQty(p)}
              aria-pressed={qty === p}
              className={cn(
                "min-h-[46px] border-2 font-display text-[22px] transition-transform duration-200 active:scale-[0.96]",
                qty === p ? (light ? "border-paper bg-paper text-ink" : "border-ink bg-ink text-paper") : light ? "border-paper/35 hover:border-paper" : "border-ink/30 hover:border-ink",
              )}
            >
              {p}
            </button>
          ))}
        </div>
        <div className="mt-2 flex items-stretch gap-1.5">
          <div className={cn("flex items-stretch border-2", light ? "border-paper/35" : "border-ink/30")}>
            <button type="button" aria-label="One fewer ticket" onClick={() => setQty((q) => Math.max(1, q - 1))} className="w-12 text-2xl font-bold">
              −
            </button>
            <label className="sr-only" htmlFor={`qty-${slug}`}>
              Number of tickets
            </label>
            <input
              id={`qty-${slug}`}
              name="qty"
              inputMode="numeric"
              value={qty}
              onChange={(e) => {
                const n = parseInt(e.target.value.replace(/\D/g, ""), 10);
                setQty(Number.isFinite(n) ? Math.max(1, Math.min(max, n)) : 1);
              }}
              className="tabular w-12 bg-transparent text-center font-display text-[24px] outline-none"
            />
            <button type="button" aria-label="One more ticket" onClick={() => setQty((q) => Math.min(max, q + 1))} className="w-12 text-2xl font-bold">
              +
            </button>
          </div>
          <button type="submit" className={cn("btn flex-1 text-[14px]", light && "btn-light")}>
            Enter now · {gbp(qty * pricePence)}
          </button>
        </div>
        <p className={cn("mt-2 text-[12px] font-semibold uppercase tracking-[0.14em]", light ? "text-paper/70" : "text-smoke")} style={{ fontStretch: "125%" }}>
          Max {maxPerPerson} per person · {qty} × {gbp(pricePence)}
        </p>
      </form>

      <AnimatePresence>
        {showSticky && !footerVisible && (
          <motion.div
            key="sticky"
            initial={reduce ? false : { y: "100%" }}
            animate={{ y: 0 }}
            exit={reduce ? undefined : { y: "100%" }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-paper/20 bg-ink text-paper md:hidden"
            style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
          >
            <div className="flex items-center gap-3 px-4 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="font-display text-[22px] leading-none">{gbp(pricePence)}</p>
                <p className="eyebrow mt-1 text-paper/70">{pctSold}% sold</p>
              </div>
              <button type="button" onClick={() => enter()} className="btn btn-light min-h-[44px] px-5">
                Enter now
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
