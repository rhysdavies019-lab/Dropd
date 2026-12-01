import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { Reveal } from "@/components/motion/Reveal";
import { CheckedStamp } from "@/components/CheckedStamp";
import { JsonLd } from "@/components/JsonLd";
import { InstagramCta } from "@/components/content/InstagramCta";
import { GUIDES, getGuide } from "@/lib/guides";
import { dateOnly } from "@/lib/format";
import { absoluteUrl } from "@/lib/site";

export const dynamicParams = false;
export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const g = getGuide((await params).slug);
  if (!g) return {};
  return { title: g.title, description: g.dek, alternates: { canonical: `/guides/${g.slug}` } };
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const g = getGuide((await params).slug);
  if (!g) notFound();
  return (
    <>
      <PageHeader eyebrow={`${g.category} · ${g.readMins} min read`} title={g.title} intro={g.dek}>
        <div className="mt-6"><CheckedStamp large /></div>
      </PageHeader>
      <article className="wrap grid gap-10 py-12 sm:py-16 lg:grid-cols-[220px_1fr]">
        <aside className="text-[13px] text-smoke lg:sticky lg:top-28 lg:self-start">
          <p className="eyebrow text-ink">Published</p>
          <p className="mt-1">{dateOnly(new Date(g.published))}</p>
          <p className="eyebrow mt-5 text-ink">In this guide</p>
          <ol className="mt-2 space-y-1.5">
            {g.sections.map((s, i) => (
              <li key={s.heading}><a href={`#s${i}`} className="hover:underline">{s.heading.replace(/^\d+\.\s*/, "")}</a></li>
            ))}
          </ol>
        </aside>
        <div className="prose-velq min-w-0 max-w-3xl text-[16px]">
          {g.sections.map((s, i) => (
            <Reveal key={s.heading}>
              <h2 id={`s${i}`} className="scroll-mt-32">{s.heading}</h2>
              {s.body.map((p) => (
                <p key={p}>{p}</p>
              ))}
              {s.list && (
                <ul>
                  {s.list.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
              )}
            </Reveal>
          ))}
          <div className="not-prose mt-10 flex flex-wrap gap-2 border-t-2 border-ink pt-6">
            <Link href="/shop" className="btn !no-underline">Shop checked pieces</Link>
            <Link href="/guides" className="btn btn-ghost !no-underline">All guides</Link>
          </div>
        </div>
      </article>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Article", headline: g.title, description: g.dek, datePublished: g.published, author: { "@type": "Organization", name: "Velq Supply" }, publisher: { "@type": "Organization", name: "Velq Supply" }, mainEntityOfPage: absoluteUrl(`/guides/${g.slug}`) }} />
      <InstagramCta line="See pieces being checked and photographed on Instagram, day to day." />
    </>
  );
}
