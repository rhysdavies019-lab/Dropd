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
export function TicketSelector({ slug, pricePence, maxPerPerson, remaining, open, pctSold, contentName }: Props) {
  const router = useRouter();
  const max = Math.max(0, Math.min(maxPerPerson, remaining));
  const [qty, setQty] = useState(Math.min(5, max) || 1);
  const ref = useRef<HTMLFormElement>(null);
  const [showSticky, setShowSticky] = useState(false);
  const [footerVisible, setFooterVisible] = useState(false);
  const reduce = useReducedMotion();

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
      <div className="rounded-2xl border border-line bg-raised p-4 text-center">
        <p className="font-display text-xl font-extrabold">{remaining === 0 ? "Sold out" : "Entries closed"}</p>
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
        className="w-full rounded-3xl border border-line bg-raised/70 p-3 sm:p-4"
        onSubmit={(e) => {
          e.preventDefault();
          enter();
        }}
      >
        <div className="mb-2 flex items-center justify-between px-1">
          <span className="font-display text-[13px] font-bold text-muted">How many tickets?</span>
          <span className="font-display text-[12px] font-bold text-muted">Max {maxPerPerson} each</span>
        </div>
        <div className="grid grid-cols-4 gap-2" role="group" aria-label="Quick pick ticket quantity">
          {PICKS.filter((p) => p <= max).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setQty(p)}
              aria-pressed={qty === p}
              className={cn(
                "relative min-h-[52px] rounded-2xl border font-display text-[20px] font-extrabold transition-all duration-200 active:scale-[0.96]",
                qty === p ? "scale-[1.03] border-gold bg-gold text-base shadow-glow" : "border-line bg-surface hover:border-gold/50",
              )}
            >
              {p}
              {p === 10 && <span className="absolute -top-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-hot px-1.5 text-[9px] font-extrabold uppercase text-white">Popular</span>}
            </button>
          ))}
        </div>
        <div className="mt-2 flex items-stretch gap-2">
          <div className="flex items-stretch rounded-full border border-line bg-surface">
            <button type="button" aria-label="One fewer ticket" onClick={() => setQty((q) => Math.max(1, q - 1))} className="w-11 text-xl font-bold text-muted hover:text-fg">−</button>
            <label className="sr-only" htmlFor={`qty-${slug}`}>Number of tickets</label>
            <input
              id={`qty-${slug}`}
              name="qty"
              inputMode="numeric"
              value={qty}
              onChange={(e) => {
                const n = parseInt(e.target.value.replace(/\D/g, ""), 10);
                setQty(Number.isFinite(n) ? Math.max(1, Math.min(max, n)) : 1);
              }}
              className="tabular w-10 bg-transparent text-center font-display text-[20px] font-extrabold outline-none"
            />
            <button type="button" aria-label="One more ticket" onClick={() => setQty((q) => Math.min(max, q + 1))} className="w-11 text-xl font-bold text-muted hover:text-fg">+</button>
          </div>
          <button type="submit" className="btn flex-1 whitespace-nowrap px-4 text-[15px]">
            Enter · {gbp(qty * pricePence)}
          </button>
        </div>
      </form>

      <AnimatePresence>
        {showSticky && !footerVisible && (
          <motion.div
            key="sticky"
            initial={reduce ? false : { y: "100%" }}
            animate={{ y: 0 }}
            exit={reduce ? undefined : { y: "100%" }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-x-3 bottom-[76px] z-40 rounded-full border border-gold/40 bg-surface/95 shadow-glow backdrop-blur-xl md:hidden"
          >
            <div className="flex items-center gap-3 py-2 pl-5 pr-2">
              <div className="min-w-0 flex-1">
                <p className="font-display text-[18px] font-extrabold leading-none">{gbp(pricePence)} <span className="text-[12px] font-bold text-muted">a ticket</span></p>
                <p className="mt-1 text-[11px] font-bold text-hot">{pctSold}% sold</p>
              </div>
              <button type="button" onClick={() => enter()} className="btn min-h-[44px] px-5">
                Enter now
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
