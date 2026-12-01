"use client";
import { motion, useReducedMotion } from "framer-motion";
import { useState } from "react";
import { cn } from "@/lib/cn";

/**
 * Pack-tear / card-flip reveal of the TICKET NUMBERS already allocated by the webhook.
 * It reveals tickets only — never a prize outcome. The prize is decided at the fixed live draw.
 * Skippable; reduced-motion shows numbers straight away. Transform/opacity only.
 */
export function PackReveal({ numbers, title }: { numbers: number[]; title: string }) {
  const reduce = useReducedMotion();
  const [stage, setStage] = useState<"pack" | "open" | "done">(reduce ? "done" : "pack");
  const skip = () => setStage("done");
  const shown = stage !== "pack";

  return (
    <div className="relative">
      {stage === "pack" && (
        <div className="flex flex-col items-center gap-5">
          <motion.button
            type="button"
            onClick={() => setStage("open")}
            className="relative h-[300px] w-[210px] overflow-hidden border-2 border-paper bg-ink text-paper"
            whileHover={{ y: -6 }}
            whileTap={{ scale: 0.97 }}
            aria-label="Open your ticket pack"
          >
            <span className="absolute inset-x-0 top-0 flex h-12 items-center justify-center border-b-2 border-dashed border-paper/50 bg-gold text-[11px] font-extrabold uppercase tracking-[0.2em] text-ink" style={{ fontStretch: "125%" }}>
              Tear to open
            </span>
            <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 pt-10">
              <span className="font-sans text-[54px] font-black leading-none" style={{ fontStretch: "125%" }}>VELQ</span>
              <span className="eyebrow">{numbers.length} ticket{numbers.length === 1 ? "" : "s"}</span>
              <span className="mt-2 max-w-[160px] text-center text-[11px] text-paper/60">{title}</span>
            </span>
          </motion.button>
          <div className="flex gap-2">
            <button type="button" className="btn btn-light" onClick={() => setStage("open")}>Open pack</button>
            <button type="button" className="btn btn-ghost-light" onClick={skip}>Skip</button>
          </div>
        </div>
      )}
      {shown && (
        <div>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5" style={{ perspective: 900 }}>
            {numbers.map((n, i) => (
              <motion.div
                key={n}
                initial={stage === "done" ? false : { rotateY: 180, opacity: 0, y: 30 }}
                animate={{ rotateY: 0, opacity: 1, y: 0 }}
                transition={{ delay: stage === "done" ? 0 : 0.15 + Math.min(i, 20) * 0.08, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                onAnimationComplete={() => i === numbers.length - 1 && setStage("done")}
                className={cn("relative flex aspect-[3/4] flex-col items-center justify-center border-2 border-paper bg-paper text-ink")}
                style={{ transformStyle: "preserve-3d", backfaceVisibility: "hidden" }}
              >
                <span className="eyebrow absolute left-2 top-2 text-[9px] text-smoke">Ticket</span>
                <span className="tabular font-display text-[clamp(2rem,9vw,3.2rem)] leading-none">#{n}</span>
                <span aria-hidden className="absolute bottom-2 right-2 h-2.5 w-2.5 rotate-45 bg-gold" />
              </motion.div>
            ))}
          </div>
          {stage === "open" && (
            <button type="button" onClick={skip} className="eyebrow mt-4 text-paper/70 underline">Show all</button>
          )}
        </div>
      )}
    </div>
  );
}
