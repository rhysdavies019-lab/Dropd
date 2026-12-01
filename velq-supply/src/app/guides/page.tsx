import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { RevealGroup } from "@/components/motion/Reveal";
import { InstagramCta } from "@/components/content/InstagramCta";
import { GUIDES } from "@/lib/guides";
import { dateOnly } from "@/lib/format";

export const metadata: Metadata = {
  title: "Guides",
  description: "Velq Supply guides — how we check and photograph every piece before it's listed.",
};

export default function GuidesPage() {
  return (
    <>
      <PageHeader eyebrow="Guides" title="Guides" intro="How we work, written down. Only about what we actually do and sell." />
      <section className="bg-surface py-12 sm:py-16">
        <div className="wrap">
          <RevealGroup className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {GUIDES.map((g) => (
              <Link key={g.slug} href={`/guides/${g.slug}`} className="group flex h-full min-h-[280px] flex-col justify-between border border-line p-6 transition-colors hover:bg-raised hover:text-fg rounded-2xl">
                <p className="eyebrow">{g.category} · {g.readMins} min read</p>
                <div>
                  <h2 className="text-[34px] leading-[0.95]">{g.title}</h2>
                  <p className="mt-3 text-[14px] opacity-75">{g.dek}</p>
                  <p className="eyebrow mt-5">Read · {dateOnly(new Date(g.published))} →</p>
                </div>
              </Link>
            ))}
          </RevealGroup>
        </div>
      </section>
      <InstagramCta tone="cream" />
    </>
  );
}
