import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Reveal } from "@/components/motion/Reveal";
import { GiantWordmark } from "@/components/motion/GiantWordmark";

export function SectionHeading({ eyebrow, title, action, tone = "dark", className }: { eyebrow?: string; title: ReactNode; action?: { href: string; label: string }; tone?: "dark" | "light"; className?: string }) {
  return (
    <Reveal className={cn("mb-8 flex flex-wrap items-end justify-between gap-4", className)}>
      <div>
        {eyebrow && <p className={cn("eyebrow mb-3", tone === "light" ? "text-paper/60" : "text-smoke")}>{eyebrow}</p>}
        <h2 className={cn("text-big", tone === "light" ? "text-paper" : "text-ink")}>{title}</h2>
      </div>
      {action && (
        <Link href={action.href} className={cn("eyebrow border-b-2 pb-1", tone === "light" ? "border-paper text-paper" : "border-ink")}>
          {action.label} →
        </Link>
      )}
    </Reveal>
  );
}

/** Standard inner-page header: black band, huge title, giant wordmark drifting behind. */
export function PageHeader({ eyebrow, title, intro, children }: { eyebrow?: string; title: ReactNode; intro?: ReactNode; children?: ReactNode }) {
  return (
    <section className="grain relative overflow-hidden bg-ink text-paper">
      <GiantWordmark tone="light" className="top-1/2 -translate-y-1/2" />
      <div className="wrap relative z-10 py-14 sm:py-20">
        {eyebrow && <p className="eyebrow mb-4 text-paper/60">{eyebrow}</p>}
        <h1 className="max-w-5xl text-huge">{title}</h1>
        {intro && <div className="mt-5 max-w-2xl text-[16px] leading-relaxed text-paper/80">{intro}</div>}
        {children}
      </div>
    </section>
  );
}

export function Notice({ children, tone = "cream", className }: { children: ReactNode; tone?: "cream" | "navy" | "ink" | "error"; className?: string }) {
  const tones = { cream: "bg-cream text-ink border-ink", navy: "bg-navy text-cream border-navy", ink: "bg-ink text-paper border-ink", error: "bg-paper text-ink border-[#B00020]" };
  return <div className={cn("border-2 p-4 text-[14px] leading-relaxed", tones[tone], className)}>{children}</div>;
}

export function FieldError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1.5 text-[13px] font-semibold text-[#B00020]">
      {message}
    </p>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="border-2 border-dashed border-ink/30 px-6 py-12 text-center">
      <p className="font-display text-3xl">{title}</p>
      {children && <div className="mx-auto mt-3 max-w-md text-[14px] text-smoke">{children}</div>}
    </div>
  );
}
