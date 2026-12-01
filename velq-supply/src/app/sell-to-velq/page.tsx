import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { Reveal } from "@/components/motion/Reveal";
import { SellForm } from "@/components/content/SellForm";
import { InstagramCta } from "@/components/content/InstagramCta";

export const metadata: Metadata = {
  title: "Sell to Velq — quick cash-out on streetwear and sneakers",
  description: "Sell or trade your streetwear and sneakers to Velq Supply. Send the details and photos — we reply within 2 working days.",
};

const STEPS = [
  ["01", "Send the details", "Brand, item, size, condition, your price — and up to 6 photos."],
  ["02", "We take a look", "We reply within 2 working days, by email or Instagram."],
  ["03", "Sell or trade", "If it's a fit, we agree a price or a trade and sort the rest."],
];

export default function SellToVelqPage() {
  return (
    <>
      <PageHeader
        eyebrow="Buy · Sell · Trade"
        title="Sell to Velq for a quick and easy cashout on your streetwear and sneakers."
        intro="Tell us what you've got. We reply within 2 working days. No price or offer is promised until we've had a proper look."
      />
      <section className="border-b-2 border-ink bg-paper">
        <ol className="wrap grid sm:grid-cols-3">
          {STEPS.map(([n, t, d]) => (
            <li key={n} className="border-b border-ink/15 py-6 sm:border-b-0 sm:border-r sm:pr-6 sm:last:border-r-0 sm:[&:not(:first-child)]:pl-6">
              <p className="font-display text-[44px] leading-none text-outline text-ink">{n}</p>
              <p className="mt-2 font-display text-[24px] leading-none">{t}</p>
              <p className="mt-2 text-[14px] text-smoke">{d}</p>
            </li>
          ))}
        </ol>
      </section>
      <section className="bg-paper py-12 sm:py-16">
        <div className="wrap grid gap-10 lg:grid-cols-[1fr_1.4fr]">
          <Reveal>
            <h2 className="text-big">What we buy</h2>
            <p className="mt-4 text-[15px] leading-relaxed">Streetwear and sneakers from the brands we sell — Supreme, The North Face, adidas / Yeezy and similar. New or worn, as long as it&apos;s described honestly.</p>
            <p className="mt-3 text-[15px] leading-relaxed">Every piece we buy is checked in hand before we pay out or list it. Good, clear photos get you a faster answer.</p>
            <p className="mt-3 text-[14px] text-smoke">
              Looking for something instead? <Link href="/sourcing" className="font-semibold text-ink underline">Request a piece</Link>.
            </p>
          </Reveal>
          <Reveal delay={0.08}>
            <SellForm />
          </Reveal>
        </div>
      </section>
      <InstagramCta line="DM us on Instagram if you'd rather chat first." />
    </>
  );
}
