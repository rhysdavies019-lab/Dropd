import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { Reveal } from "@/components/motion/Reveal";
import { JsonLd } from "@/components/JsonLd";
import { InstagramCta } from "@/components/content/InstagramCta";
import { heroCompetition, settingsCached } from "@/lib/data";
import { buildFaq } from "@/lib/faq";
import { slugify } from "@/lib/format";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "FAQ",
  description: "Answers on entering Velq Supply competitions, the skill question, free postal entry, refunds, winning, ID checks, spend limits, shop delivery and returns.",
};

export default async function FaqPage() {
  const [hero, settings] = await Promise.all([heroCompetition(), settingsCached()]);
  const groups = buildFaq({
    ticketPricePence: hero?.ticketPricePence ?? null,
    maxPerPerson: hero?.maxPerPerson ?? null,
    ticketCap: hero?.ticketCap ?? null,
    cashAlternativePence: hero?.cashAlternativePence ?? null,
    drawAt: hero?.drawAt ?? null,
    deliveryPricePence: settings.deliveryPricePence,
    creditCapPence: settings.creditCardMonthlyCapPence,
    postalAddress: settings.postalAddress,
    giveawayAgeRule: settings.giveawayAgeRule,
  });
  const all = groups.flatMap((g) => g.items);
  return (
    <>
      <PageHeader eyebrow="Help" title="FAQ" intro="Straight answers. If yours isn't here, message us on Instagram." />
      <section className="bg-surface py-12 sm:py-16">
        <div className="wrap grid grid-cols-1 gap-10 lg:grid-cols-[220px_1fr]">
          <nav aria-label="FAQ sections" className="min-w-0 lg:sticky lg:top-28 lg:self-start">
            <ul className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:px-0">
              {groups.map((g) => (
                <li key={g.title} className="shrink-0">
                  <a href={`#${slugify(g.title)}`} className="eyebrow block border border-line px-3 py-2 hover:border-line rounded-2xl">{g.title}</a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="min-w-0 space-y-12">
            {groups.map((g) => (
              <Reveal key={g.title}>
                <h2 id={slugify(g.title)} className="scroll-mt-32 text-[clamp(1.8rem,4vw,2.6rem)] leading-none">{g.title}</h2>
                <div className="mt-5 border-t border-line">
                  {g.items.map((item) => (
                    <details key={item.q} className="group border-b border-line">
                      <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 py-4 text-[16px] font-semibold [&::-webkit-details-marker]:hidden">
                        {item.q}
                        <span aria-hidden className="shrink-0 font-display text-[26px] leading-none transition-transform group-open:rotate-45">+</span>
                      </summary>
                      <p className="max-w-3xl pb-5 text-[15px] leading-relaxed text-fg/85">{item.a}</p>
                    </details>
                  ))}
                </div>
              </Reveal>
            ))}
            <p className="text-[13px] text-muted">
              The full rules are in the <Link href="/legal/terms" className="underline">competition terms</Link>, <Link href="/legal/giveaway-terms" className="underline">giveaway terms</Link> and <Link href="/legal/shop-terms" className="underline">shop terms</Link>.
            </p>
          </div>
        </div>
      </section>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: all.map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.a } })) }} />
      <InstagramCta title="Still got a question?" line="DM us on Instagram — we reply fast." />
    </>
  );
}
