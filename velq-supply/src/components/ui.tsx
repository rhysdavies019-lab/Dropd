import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Reveal } from "@/components/motion/Reveal";

export function SectionHeading({ eyebrow, title, action, className }: { eyebrow?: string; title: ReactNode; action?: { href: string; label: string }; tone?: "dark" | "light"; className?: string }) {
  return (
    <Reveal className={cn("mb-6 flex flex-wrap items-end justify-between gap-4", className)}>
      <div>
        {eyebrow && <p className="mb-2 text-[13px] font-bold uppercase tracking-[0.12em] text-gold">{eyebrow}</p>}
        <h2 className="section-title">{title}</h2>
      </div>
      {action && (
        <Link href={action.href} className="rounded-full border border-line bg-raised px-4 py-2 font-display text-[13px] font-bold hover:border-gold/60">
          {action.label} →
        </Link>
      )}
    </Reveal>
  );
}

/** Standard inner-page header — plain and clean. */
export function PageHeader({ eyebrow, title, intro, children }: { eyebrow?: string; title: ReactNode; intro?: ReactNode; children?: ReactNode }) {
  return (
    <section className="wrap pb-2 pt-10 sm:pt-14">
      {eyebrow && <p className="mb-3 text-[13px] font-bold uppercase tracking-[0.12em] text-gold">{eyebrow}</p>}
      <h1 className="max-w-4xl text-[clamp(2rem,5.5vw,3.4rem)] font-extrabold leading-[1.05] tracking-[-0.035em]">{title}</h1>
      {intro && <div className="mt-4 max-w-2xl text-[16px] leading-relaxed text-muted">{intro}</div>}
      {children}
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
