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
export function Countdown({ to, className, label = "Closes in", endedLabel = "Closed", variant = "boxes" }: { to: string; className?: string; tone?: "light" | "dark"; label?: string; endedLabel?: string; variant?: "boxes" | "inline" }) {
  const target = new Date(to).getTime();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const p = parts(now == null ? 0 : target - now);
  const ended = now != null && target <= now;
  if (variant === "inline") {
    return (
      <span className={cn("tabular text-muted", className)} role="timer" suppressHydrationWarning>
        {ended ? endedLabel : now == null ? label : `${label} ${p.d}d ${String(p.h).padStart(2, "0")}h ${String(p.m).padStart(2, "0")}m ${String(p.s).padStart(2, "0")}s`}
      </span>
    );
  }
  const cells: [string, number][] = [["Days", p.d], ["Hrs", p.h], ["Min", p.m], ["Sec", p.s]];
  const urgent = now != null && target - now < 24 * 3600_000 && !ended;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <span className={cn("eyebrow flex items-center gap-1.5", urgent ? "text-hot" : "text-muted")}>
        {!ended && <span aria-hidden className={cn("h-1.5 w-1.5 animate-pulseDot rounded-full", urgent ? "bg-hot" : "bg-live")} />}
        {ended ? endedLabel : label}
      </span>
      <div className="flex gap-1.5" role="timer" aria-live="off">
        {cells.map(([lbl, v]) => (
          <div key={lbl} className="flex min-w-[56px] flex-col items-center rounded-lg border border-line bg-raised px-2 py-2">
            <span className="tabular font-display text-[20px] font-bold leading-none sm:text-[22px]" suppressHydrationWarning>
              {now == null ? "--" : String(v).padStart(2, "0")}
            </span>
            <span className="mt-1 text-[10px] font-semibold text-muted">{lbl}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
