import { cn } from "@/lib/cn";

/** Diagonal Q-cut wipe between two sections. `from` is the colour above, `to` the colour below. */
export function QCut({ from = "paper", to = "ink", flip = false, className }: { from?: "paper" | "ink" | "cream" | "navy"; to?: "paper" | "ink" | "cream" | "navy"; flip?: boolean; className?: string }) {
  const fill = { paper: "#FFFFFF", ink: "#0A0A0A", cream: "#F7F3EA", navy: "#0F2040" };
  return (
    <div aria-hidden className={cn("relative h-[6vw] min-h-[28px] w-full", className)} style={{ background: fill[from] }}>
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 10" preserveAspectRatio="none">
        <polygon points={flip ? "0,0 100,10 0,10" : "0,10 100,0 100,10"} fill={fill[to]} />
      </svg>
    </div>
  );
}
