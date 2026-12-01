import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { Reveal, RevealGroup } from "@/components/motion/Reveal";
import { InstagramCta } from "@/components/content/InstagramCta";
import { heroCompetition, settingsCached } from "@/lib/data";
import { drawDateLong, gbp } from "@/lib/format";
import { SITE } from "@/lib/site";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "How it works",
  description: "How Velq Supply prize competitions work: pick tickets, answer the skill question, watch the guaranteed live draw. Free postal entry, ID checks and spend limits explained.",
};

export default async function HowItWorksPage() {
  const [hero, settings] = await Promise.all([heroCompetition(), settingsCached()]);
  const price = hero ? gbp(hero.ticketPricePence) : null;
  const steps = [
    { n: "01", t: "Pick your tickets", d: `Choose how many you want${price ? ` — ${price} each` : ""}${hero ? `, up to ${hero.maxPerPerson} per person` : ""}. Every ticket gets its own number from a fixed pool${hero ? ` of ${hero.ticketCap}` : ""}.` },
    { n: "02", t: "Answer the question", d: "One multiple-choice skill question before you pay. Get it right and you go through to secure Stripe checkout. Get it wrong and you're not entered or charged." },
    { n: "03", t: "Watch it drawn live", d: `The draw happens live on Instagram ${SITE.instagramHandle}${hero ? ` on ${drawDateLong(hero.drawAt)}` : " on the date shown"} — however many tickets sell.` },
  ];
  const rules: [string, React.ReactNode][] = [
    ["Who can enter", "UK residents aged 18 or over. You give your date of birth when you enter and we reject anyone under 18. Our employees and their households can't enter."],
    ["The skill question", "Every paid entry needs a correct answer to a multiple-choice question first. The options are shuffled for each person and every answer is logged. This is what makes it a prize competition, not a lottery."],
    [
      "Free postal entry",
      <>
        You can always enter free by post: one unenclosed postcard per entry to {settings.postalAddress}. Same draw, same odds, one ticket per postcard. <Link href="/legal/free-entry" className="font-semibold underline">Full instructions</Link>.
      </>,
    ],
    ["Fixed close, guaranteed draw", "Each competition has a fixed close date and a fixed number of tickets. No extensions, no rollovers. The draw happens on the stated date regardless of how many tickets sell."],
    ["How the winner is picked", "Live on Instagram, using a verifiable random number generator over the ticket numbers allocated. The draw is filmed and saved, and we keep an exportable entry list and draw log."],
    ["After the draw", "We contact the winner within 48 hours. You then have 14 days to claim and confirm your size — or the cash alternative where there is one. Delivery is tracked, within 28 days of your claim. If you pick a size we don't hold, we order it from our supplier once you claim."],
    ["ID before any prize", "No prize or cash is sent until the winner passes identity verification: photo ID, proof of address and ownership of the payment account used. Fraud and anti-money-laundering checks may apply where justified."],
    ["Spend limits", `Credit-card entries are capped at ${gbp(settings.creditCardMonthlyCapPence, { trim: true })} a month per customer. You can also set your own monthly spend limit in your account — lowering it works instantly. Your spend totals are always visible in My Tickets. Please enter responsibly.`],
    ["Unclaimed prizes", "If a prize isn't claimed within 14 days, we redraw from the remaining correct entries."],
  ];
  return (
    <>
      <PageHeader eyebrow="How it works" title="Three steps. Fair every time." intro="Prize competitions with a fixed number of tickets, a skill question, a free postal route and a guaranteed live draw." />
      <section className="bg-surface py-12 sm:py-16">
        <div className="wrap">
          <RevealGroup className="grid gap-px border border-line bg-raised sm:grid-cols-3 rounded-2xl">
            {steps.map((s) => (
              <div key={s.n} className="h-full bg-surface p-6 sm:p-8">
                <p className="font-display text-[64px] leading-none text-outline text-fg">{s.n}</p>
                <h2 className="mt-4 text-[30px] leading-none">{s.t}</h2>
                <p className="mt-3 text-[14px] text-muted">{s.d}</p>
              </div>
            ))}
          </RevealGroup>
          {hero && hero.status === "LIVE" && (
            <Reveal className="mt-6">
              <Link href={`/competitions/${hero.slug}`} className="btn">Enter the current draw</Link>
            </Reveal>
          )}
        </div>
      </section>
      <section className="border-t border-line bg-raised py-12 sm:py-16">
        <div className="wrap">
          <Reveal>
            <h2 className="text-big">The rules, plainly</h2>
          </Reveal>
          <dl className="mt-8 grid gap-px border border-line bg-raised md:grid-cols-2 rounded-2xl">
            {rules.map(([t, d]) => (
              <Reveal key={t} className="bg-surface p-6">
                <dt className="font-display text-[24px] leading-none">{t}</dt>
                <dd className="mt-3 text-[14px] leading-relaxed">{d}</dd>
              </Reveal>
            ))}
          </dl>
          <p className="mt-6 text-[13px] text-muted">
            Full details: <Link href="/legal/terms" className="underline">competition terms</Link> · <Link href="/faq" className="underline">FAQ</Link>. {SITE.responsibleLine}
          </p>
        </div>
      </section>
      <InstagramCta title="Every draw, live" line={`Draws are streamed on Instagram ${SITE.instagramHandle} and saved for anyone to watch back.`} />
    </>
  );
}
