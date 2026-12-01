"use client";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

/**
 * Ticks every second. The close time is ALWAYS also printed as text by the parent (never countdown only).
 * Renders a stable placeholder on the server to avoid hydration mismatch.
 */
export function Countdown({ to, className, tone = "light", label = "Closes in", endedLabel = "Closed" }: { to: string; className?: string; tone?: "light" | "dark"; label?: string; endedLabel?: string }) {
  const target = new Date(to).getTime();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const p = parts(now == null ? 0 : target - now);
  const ended = now != null && target <= now;
  const cells: [string, number][] = [["Days", p.d], ["Hrs", p.h], ["Min", p.m], ["Sec", p.s]];
  const box = tone === "light" ? "border-paper/25 text-paper" : "border-ink text-ink";
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <span className={cn("eyebrow", tone === "light" ? "text-paper/70" : "text-smoke")}>{ended ? endedLabel : label}</span>
      <div className="flex gap-1.5" role="timer" aria-live="off">
        {cells.map(([lbl, v]) => (
          <div key={lbl} className={cn("flex min-w-[54px] flex-col items-center border px-2 py-1.5", box)}>
            <span className="tabular font-display text-[26px] leading-none sm:text-[30px]" suppressHydrationWarning>
              {now == null ? "--" : String(v).padStart(2, "0")}
            </span>
            <span className="mt-1 text-[9px] font-bold uppercase tracking-[0.18em] opacity-70">{lbl}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
