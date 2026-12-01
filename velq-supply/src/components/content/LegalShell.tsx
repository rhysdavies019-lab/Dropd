import type { ReactNode } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { InstagramCta } from "./InstagramCta";
import { SITE } from "@/lib/site";
import { dateOnly } from "@/lib/format";

const LINKS = [
  ["/legal/terms", "Competition terms"],
  ["/legal/free-entry", "Free postal entry"],
  ["/legal/giveaway-terms", "Giveaway terms"],
  ["/legal/shop-terms", "Shop terms & returns"],
  ["/legal/privacy", "Privacy"],
] as const;

/** Shared layout for legal pages: header band, side nav, readable prose column, promoter block. */
export function LegalShell({ eyebrow = "Legal", title, intro, current, updated, children }: { eyebrow?: string; title: string; intro?: ReactNode; current: string; updated?: Date; children: ReactNode }) {
  return (
    <>
      <PageHeader eyebrow={eyebrow} title={title} intro={intro} />
      <div className="wrap grid grid-cols-1 gap-10 py-12 lg:grid-cols-[220px_1fr] lg:py-16">
        <nav aria-label="Legal pages" className="min-w-0 lg:sticky lg:top-28 lg:self-start">
          <ul className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:px-0">
            {LINKS.map(([href, label]) => (
              <li key={href} className="shrink-0">
                <Link href={href} aria-current={current === href ? "page" : undefined} className={`eyebrow block border-2 px-3 py-2 ${current === href ? "border-gold bg-gold text-base shadow-glow" : "border-line bg-surface hover:border-gold/50"} rounded-2xl`}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <article className="prose-velq min-w-0 max-w-3xl text-[15px]">
          {children}
          <div className="mt-12 border-t border-line pt-6 text-[13px] text-muted">
            <p className="mb-1 font-semibold text-fg">Promoter and seller</p>
            <p className="mb-1">
              {SITE.promoter}, company no. {SITE.companyNumber}. Registered office: {SITE.registeredOffice}. {SITE.vatNote}
            </p>
            {updated && <p className="mb-0">Last updated {dateOnly(updated)}.</p>}
          </div>
        </article>
      </div>
      <InstagramCta tone="cream" />
    </>
  );
}
