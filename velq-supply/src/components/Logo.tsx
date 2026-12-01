import { cn } from "@/lib/cn";

/** VELQ over SUPPLY, underlined, with the diagonal cut through the Q. White on the dark UI by default. */
export function Logo({ className, tone = "light", size = "md" }: { className?: string; tone?: "dark" | "light"; size?: "sm" | "md" | "lg" | "xl" }) {
  const sizes = { sm: "text-[24px]", md: "text-[30px]", lg: "text-[56px]", xl: "text-[clamp(64px,18vw,180px)]" } as const;
  const fg = tone === "dark" ? "text-base" : "text-fg";
  const cut = tone === "dark" ? "bg-gold" : "bg-base";
  return (
    <span role="img" aria-label="Velq Supply" className={cn("inline-flex flex-col items-stretch leading-none", fg, sizes[size], className)}>
      <span aria-hidden className="block font-display font-extrabold leading-[0.8] tracking-[-0.04em]">
        VEL
        <span className="relative inline-block">
          Q
          <span className={cn("absolute left-[44%] top-[40%] h-[0.09em] w-[0.6em] rotate-[38deg]", cut)} />
        </span>
      </span>
      <span aria-hidden className="mt-[0.1em] block text-center font-display font-bold leading-none tracking-[0.4em]" style={{ fontSize: "0.3em", paddingLeft: "0.4em" }}>
        SUPPLY
      </span>
      <span aria-hidden className="mt-[0.1em] block h-[0.07em] w-full rounded-full bg-gold" />
    </span>
  );
}
