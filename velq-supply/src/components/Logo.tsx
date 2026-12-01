import { cn } from "@/lib/cn";

/**
 * VELQ over SUPPLY, underlined, with the diagonal cut through the Q.
 * `cutColor` should match whatever the logo sits on so the cut reads as a gap.
 */
export function Logo({ className, tone = "dark", size = "md" }: { className?: string; tone?: "dark" | "light"; size?: "sm" | "md" | "lg" | "xl" }) {
  const sizes = {
    sm: "text-[22px]",
    md: "text-[28px]",
    lg: "text-[56px]",
    xl: "text-[clamp(64px,18vw,180px)]",
  } as const;
  const fg = tone === "dark" ? "text-ink" : "text-paper";
  const cut = tone === "dark" ? "bg-paper" : "bg-ink";
  return (
    <span role="img" aria-label="Velq Supply" className={cn("inline-flex flex-col items-stretch leading-none", fg, sizes[size], className)}>
      <span aria-hidden className="block font-sans font-black leading-[0.82] tracking-[-0.02em]" style={{ fontStretch: "125%" }}>
        VEL
        <span className="relative inline-block">
          Q
          <span className={cn("absolute left-[46%] top-[38%] h-[0.09em] w-[0.62em] origin-center rotate-[38deg]", cut)} />
        </span>
      </span>
      <span aria-hidden className="mt-[0.08em] block text-center font-sans font-extrabold leading-none tracking-[0.42em]" style={{ fontSize: "0.31em", fontStretch: "125%", paddingLeft: "0.42em" }}>
        SUPPLY
      </span>
      <span aria-hidden className="mt-[0.1em] block h-[0.07em] w-full bg-current" />
    </span>
  );
}
