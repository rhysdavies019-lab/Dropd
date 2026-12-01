import type { ReactNode } from "react";

export function AuthShell({ title, intro, children }: { title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <section className="grid min-h-[70svh] lg:grid-cols-2">
      <div className="grain relative hidden flex-col justify-end bg-ink p-12 text-paper lg:flex">
        <p className="font-display text-[clamp(4rem,8vw,8rem)] leading-[0.85]">QUALITY GOODS. REAL COMMUNITY.</p>
      </div>
      <div className="wrap max-w-lg py-12 sm:py-16">
        <h1 className="text-[clamp(2.6rem,9vw,4rem)] leading-[0.9]">{title}</h1>
        {intro && <div className="mb-8 mt-3 text-[15px] text-smoke">{intro}</div>}
        {!intro && <div className="mb-8" />}
        {children}
      </div>
    </section>
  );
}
