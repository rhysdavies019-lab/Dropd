import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { Reveal } from "@/components/motion/Reveal";
import { CheckedStamp } from "@/components/CheckedStamp";
import { InstagramCta } from "@/components/content/InstagramCta";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description: "Velq Supply is a UK streetwear and sneaker reseller from Monmouthshire. Every piece checked in hand, photographed by us and sent tracked.",
};

export default function AboutPage() {
  return (
    <>
      <PageHeader eyebrow="About" title="Quality goods. Real community." intro="A UK streetwear and sneaker reseller from the Monmouthshire / Chepstow area. Online first — and building from here." />
      <section className="bg-paper py-12 sm:py-16">
        <div className="wrap grid gap-10 lg:grid-cols-2">
          <Reveal className="prose-velq text-[16px]">
            <h2 className="!mt-0">Who we are</h2>
            <p>Velq Supply sells streetwear and sneakers from a stockroom in Wales. Supreme, The North Face, adidas / Yeezy — pieces people actually want, sold by people who care about getting it right.</p>
            <p>We&apos;re a faceless brand. You won&apos;t see us on camera much. You&apos;ll see the product, the stockroom, the packaging and the hands doing the work — because that&apos;s what matters.</p>
            <h2>How we sell</h2>
            <p>Every piece is checked in hand before it&apos;s listed. Every photo is ours, taken against our own stone wall or a plain white backdrop, so what you see is what turns up. Flaws are shown, not hidden. Every order goes out tracked.</p>
            <p>
              <Link href="/guides/how-we-check-every-piece">Read exactly how we check every piece</Link>.
            </p>
          </Reveal>
          <Reveal delay={0.08} className="prose-velq text-[16px]">
            <h2 className="!mt-0">Why competitions</h2>
            <p>Our prize competitions give anyone a shot at a piece they&apos;d otherwise pay full whack for. Fixed tickets, a skill question, a free postal route and a draw that happens live on Instagram on the date we say — whatever sells.</p>
            <h2>Where we&apos;re going</h2>
            <p>Online first. Then Buy • Sell • Trade — buying your pieces, trading, sourcing what you can&apos;t find. One day, a physical shop. We&apos;re not there yet, and we won&apos;t pretend we are.</p>
            <div className="not-prose mt-6 flex flex-wrap gap-2">
              <Link href="/sell-to-velq" className="btn !no-underline">Sell to Velq</Link>
              <Link href="/sourcing" className="btn btn-ghost !no-underline">Sourcing</Link>
            </div>
          </Reveal>
        </div>
      </section>
      <section className="grain relative bg-ink py-12 text-paper sm:py-16">
        <Reveal className="wrap flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <CheckedStamp large />
            <h2 className="mt-4 text-big">See our reviews</h2>
            <p className="mt-3 max-w-lg text-[15px] text-paper/80">Real buyers, on the platforms we&apos;ve sold on.</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <a href={SITE.ebayUrl} target="_blank" rel="noopener" className="btn btn-light">eBay — {SITE.ebayName} ↗</a>
            <a href={SITE.vintedUrl} target="_blank" rel="noopener" className="btn btn-ghost-light">Vinted — {SITE.vintedName} ↗</a>
          </div>
        </Reveal>
      </section>
      <InstagramCta tone="cream" line="Day-in-the-life from the stockroom, new pieces before they list, and every draw live." />
    </>
  );
}
