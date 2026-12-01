import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { Reveal } from "@/components/motion/Reveal";
import { SourcingForm } from "@/components/content/SourcingForm";
import { InstagramCta } from "@/components/content/InstagramCta";

export const metadata: Metadata = {
  title: "Sourcing — can't find what you're looking for?",
  description: "Tell Velq Supply the piece, size and budget. If we can find it, we'll come back to you with a price.",
};

export default function SourcingPage() {
  return (
    <>
      <PageHeader
        eyebrow="Sourcing"
        title="Can't find what you are looking for?"
        intro="Tell us the piece, the size and your budget. If we can find it, we'll come back with a price. No obligation either way."
      />
      <section className="bg-surface py-12 sm:py-16">
        <div className="wrap grid gap-10 lg:grid-cols-[1fr_1.4fr]">
          <Reveal>
            <h2 className="text-big">How sourcing works</h2>
            <ul className="mt-5 space-y-4 text-[15px] leading-relaxed">
              <li><strong>You tell us what you want.</strong> The more detail the better — model, colourway, season, size.</li>
              <li><strong>We look.</strong> Through our own stock and the people we buy from.</li>
              <li><strong>We come back with a price.</strong> If we find it, it&apos;s checked in hand before it goes anywhere near you.</li>
            </ul>
            <p className="mt-5 text-[14px] text-muted">
              Got something to sell instead? <Link href="/sell-to-velq" className="font-semibold text-fg underline">Sell to Velq</Link>.
            </p>
          </Reveal>
          <Reveal delay={0.08}>
            <SourcingForm />
          </Reveal>
        </div>
      </section>
      <InstagramCta line="New stock lands on Instagram first — your piece might already be on its way." />
    </>
  );
}
