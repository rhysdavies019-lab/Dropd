import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Reveal } from "@/components/motion/Reveal";

export function SectionHeading({ eyebrow, title, action, className }: { eyebrow?: string; title: ReactNode; action?: { href: string; label: string }; tone?: "dark" | "light"; className?: string }) {
  return (
    <Reveal className={cn("mb-6 flex flex-wrap items-end justify-between gap-4", className)}>
      <div>
        {eyebrow && <p className="eyebrow mb-2 text-gold">{eyebrow}</p>}
        <h2 className="text-big">{title}</h2>
      </div>
      {action && (
        <Link href={action.href} className="rounded-full border border-line bg-raised px-4 py-2 font-display text-[13px] font-bold hover:border-gold/60">
          {action.label} →
        </Link>
      )}
    </Reveal>
  );
}

/** Standard inner-page header: rounded hero card with a soft glow. */
export function PageHeader({ eyebrow, title, intro, children }: { eyebrow?: string; title: ReactNode; intro?: ReactNode; children?: ReactNode }) {
  return (
    <section className="wrap pt-4 sm:pt-6">
      <div className="card grain relative overflow-hidden px-5 py-10 sm:px-10 sm:py-14">
        <div aria-hidden className="glow-gold absolute -right-32 -top-40 h-[420px] w-[420px] opacity-60" />
        <div aria-hidden className="glow-blue absolute -bottom-48 -left-32 h-[420px] w-[420px] opacity-70" />
        <div className="relative">
          {eyebrow && <p className="pill mb-4">{eyebrow}</p>}
          <h1 className="max-w-4xl text-huge">{title}</h1>
          {intro && <div className="mt-4 max-w-2xl text-[16px] leading-relaxed text-muted">{intro}</div>}
          {children}
        </div>
      </div>
    </section>
  );
}

export function Notice({ children, tone = "cream", className }: { children: ReactNode; tone?: "cream" | "navy" | "ink" | "error"; className?: string }) {
  const tones = { cream: "bg-raised text-fg border-line", navy: "bg-navy/20 text-fg border-navy/50", ink: "bg-raised text-fg border-line", error: "bg-hot/10 text-fg border-hot/50" };
  return <div className={cn("rounded-2xl border p-4 text-[14px] leading-relaxed", tones[tone], className)}>{children}</div>;
}

export function FieldError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1.5 text-[13px] font-semibold text-hot">
      {message}
    </p>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="border-2 border-dashed border-line px-6 py-12 text-center rounded-2xl">
      <p className="font-display text-3xl">{title}</p>
      {children && <div className="mx-auto mt-3 max-w-md text-[14px] text-muted">{children}</div>}
    </div>
  );
}
