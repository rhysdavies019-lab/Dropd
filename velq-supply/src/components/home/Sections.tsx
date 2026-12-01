import Image from "next/image";
import Link from "next/link";
import { CheckedStamp } from "@/components/CheckedStamp";
import { Reveal, RevealGroup } from "@/components/motion/Reveal";
import { GiantWordmark } from "@/components/motion/GiantWordmark";
import { SectionHeading } from "@/components/ui";
import { ProductCard } from "@/components/shop/ProductCard";
import { FeaturedRow } from "@/components/shop/FeaturedRow";
import { EmailCapture } from "@/components/EmailCapture";
import type { PublicProduct } from "@/lib/shop";
import { SITE } from "@/lib/site";
import { drawDateLong } from "@/lib/format";

export function TrustStrip({ cap }: { cap: number }) {
  const items = ["Guaranteed draw regardless of sales", `Fixed ${cap} tickets`, "Drawn live on Instagram", "Secure Stripe payments", "UK limited company"];
  return (
    <section aria-label="Why trust Velq" className="border-b-2 border-ink bg-paper">
      <ul className="wrap grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
        {items.map((t, i) => (
          <li key={t} className={`flex items-center gap-3 border-ink/15 py-5 pr-3 ${i % 2 === 0 ? "border-r sm:border-r-0" : ""} lg:border-r lg:pl-4 lg:last:border-r-0`}>
            <span aria-hidden className="h-3 w-3 shrink-0 rotate-45 bg-ink" />
            <span className="eyebrow leading-snug">{t}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function HowItWorks() {
  const steps = [
    { n: "01", t: "Pick your tickets", d: "Choose how many. £2.49 each, max 35 per person. Every ticket gets its own number." },
    { n: "02", t: "Answer the question", d: "One multiple-choice skill question before you pay. Get it right and you're through to checkout." },
    { n: "03", t: "Watch it drawn live", d: "Guaranteed live draw on Instagram on the date shown — however many sell. Winner announced the same night." },
  ];
  return (
    <section className="relative overflow-hidden bg-paper py-16 sm:py-24" aria-labelledby="hiw">
      <GiantWordmark className="top-6" />
      <div className="wrap relative">
        <SectionHeading eyebrow="How it works" title={<span id="hiw">Three steps. That&apos;s it.</span>} action={{ href: "/how-it-works", label: "Full rules" }} />
        <RevealGroup className="grid gap-px border-2 border-ink bg-ink sm:grid-cols-3">
          {steps.map((s) => (
            <div key={s.n} className="h-full bg-paper p-6 sm:p-8">
              <p className="font-display text-[64px] leading-none text-outline text-ink">{s.n}</p>
              <h3 className="mt-4 text-[28px] leading-none">{s.t}</h3>
              <p className="mt-3 text-[14px] text-smoke">{s.d}</p>
            </div>
          ))}
        </RevealGroup>
        <Reveal className="mt-4 text-[13px] text-smoke">
          Prefer not to pay? <Link href="/legal/free-entry" className="font-semibold text-ink underline">Enter free by post</Link> — same draw, same odds.
        </Reveal>
      </div>
    </section>
  );
}

export function FeaturedPieces({ products }: { products: PublicProduct[] }) {
  return (
    <section className="overflow-hidden bg-paper pb-16 sm:pb-24" aria-labelledby="featured">
      <div className="wrap">
        <SectionHeading eyebrow="The shop" title={<span id="featured">Featured pieces</span>} action={products.length ? { href: "/shop", label: "Shop all" } : undefined} />
        {products.length ? (
          <FeaturedRow>
            {products.map((p, i) => (
              <ProductCard key={p.id} product={p} priority={i < 2} className="w-[78vw] shrink-0 snap-start sm:w-[44vw] md:w-[30vw] lg:w-[23vw]" />
            ))}
          </FeaturedRow>
        ) : (
          <Reveal className="border-2 border-ink p-8 text-center">
            <p className="font-display text-[34px] leading-none">First drop loading</p>
            <p className="mx-auto mt-3 max-w-md text-[14px] text-smoke">Stock is being checked in hand and photographed. Follow {SITE.instagramHandle} to see it first.</p>
            <a href={SITE.instagramUrl} className="btn mt-5" target="_blank" rel="noopener">Follow {SITE.instagramHandle}</a>
          </Reveal>
        )}
      </div>
    </section>
  );
}

export function CheckedInHand() {
  return (
    <section className="grain relative overflow-hidden bg-ink py-16 text-paper sm:py-24" aria-labelledby="cih">
      <GiantWordmark tone="light" className="top-1/2 -translate-y-1/2" />
      <div className="wrap relative grid items-center gap-10 lg:grid-cols-2">
        <Reveal>
          <CheckedStamp large />
          <h2 id="cih" className="mt-5 text-huge">Checked in hand</h2>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="text-[18px] leading-relaxed sm:text-[20px]">
            Every piece is checked in hand before it is listed and photographed in detail, so you can see exactly what you are buying. Tracked UK delivery on every order.
          </p>
          <Link href="/guides/how-we-check-every-piece" className="btn btn-light mt-6">How we check every piece</Link>
        </Reveal>
      </div>
    </section>
  );
}

export function Reviews({ reviews }: { reviews: { id: string; platform: string; author: string; body: string; url: string | null }[] }) {
  return (
    <section className="bg-paper py-16 sm:py-20" aria-labelledby="reviews">
      <div className="wrap">
        <SectionHeading eyebrow="Reviews" title={<span id="reviews">See our reviews on eBay and Vinted</span>} />
        {reviews.length > 0 && (
          <RevealGroup className="mb-8 grid gap-4 md:grid-cols-3">
            {reviews.map((r) => (
              <figure key={r.id} className="h-full border-2 border-ink p-5">
                <blockquote className="text-[15px] leading-relaxed">&ldquo;{r.body}&rdquo;</blockquote>
                <figcaption className="eyebrow mt-4 text-smoke">
                  {r.author} · {r.url ? <a href={r.url} className="underline" target="_blank" rel="noopener">{r.platform}</a> : r.platform}
                </figcaption>
              </figure>
            ))}
          </RevealGroup>
        )}
        <Reveal className="flex flex-col gap-3 sm:flex-row">
          <a href={SITE.ebayUrl} target="_blank" rel="noopener" className="btn">eBay — {SITE.ebayName} ↗</a>
          <a href={SITE.vintedUrl} target="_blank" rel="noopener" className="btn btn-ghost">Vinted — {SITE.vintedName} ↗</a>
        </Reveal>
      </div>
    </section>
  );
}

export function ShopByBrand({ brands }: { brands: { slug: string; name: string }[] }) {
  if (!brands.length) return null;
  return (
    <section className="border-t-2 border-ink bg-paper py-16 sm:py-20" aria-labelledby="brands">
      <div className="wrap">
        <SectionHeading eyebrow="Shop by brand" title={<span id="brands">Brands in stock</span>} />
        <RevealGroup className="grid gap-px border-2 border-ink bg-ink sm:grid-cols-3">
          {brands.map((b) => (
            <Link key={b.slug} href={`/collections/${b.slug}`} className="group flex h-full min-h-[140px] items-end justify-between bg-paper p-6 transition-colors hover:bg-ink hover:text-paper">
              <span className="font-display text-[40px] leading-none">{b.name}</span>
              <span aria-hidden className="text-2xl transition-transform group-hover:translate-x-1">→</span>
            </Link>
          ))}
        </RevealGroup>
      </div>
    </section>
  );
}

export function Under50({ products }: { products: PublicProduct[] }) {
  if (!products.length) return null;
  return (
    <section className="bg-cream py-16 sm:py-20" aria-labelledby="under50">
      <div className="wrap">
        <SectionHeading eyebrow="Price band" title={<span id="under50">Under £50</span>} action={{ href: "/collections/under-50", label: "See all" }} />
        <RevealGroup className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4">
          {products.slice(0, 4).map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </RevealGroup>
      </div>
    </section>
  );
}

export function SellAndSource() {
  return (
    <section className="grid border-y-2 border-ink md:grid-cols-2" aria-label="Sell to Velq and sourcing">
      <Reveal className="h-full">
        <Link href="/sell-to-velq" className="group flex h-full flex-col justify-between gap-10 bg-ink p-8 text-paper sm:p-12">
          <p className="eyebrow text-paper/60">Buy · Sell · Trade</p>
          <div>
            <h2 className="text-big">Sell to Velq</h2>
            <p className="mt-3 max-w-md text-[15px] text-paper/80">A quick and easy cash-out on your streetwear and sneakers. Send photos, we reply within 2 working days.</p>
            <span className="btn btn-light mt-6">Get an offer</span>
          </div>
        </Link>
      </Reveal>
      <Reveal className="h-full" delay={0.08}>
        <Link href="/sourcing" className="group flex h-full flex-col justify-between gap-10 bg-paper p-8 sm:p-12">
          <p className="eyebrow text-smoke">Sourcing</p>
          <div>
            <h2 className="text-big">Can&apos;t find what you&apos;re looking for?</h2>
            <p className="mt-3 max-w-md text-[15px] text-smoke">Tell us the piece, size and budget. If we can find it, we&apos;ll come back with a price.</p>
            <span className="btn mt-6">Request a piece</span>
          </div>
        </Link>
      </Reveal>
    </section>
  );
}

export function InstagramSection({ giveawayPostUrl, giveawayLive }: { giveawayPostUrl: string | null; giveawayLive: boolean }) {
  return (
    <section className="relative overflow-hidden bg-paper py-16 sm:py-24" aria-labelledby="ig">
      <GiantWordmark className="top-4" />
      <div className="wrap relative">
        <Reveal>
          <p className="eyebrow mb-3 text-smoke">Instagram · TikTok</p>
          <h2 id="ig" className="text-huge">Follow the drop — {SITE.instagramHandle}</h2>
          <p className="mt-4 max-w-xl text-[15px] text-smoke">Stockroom days, new pieces before they list, and every draw filmed live. Two posts a day.</p>
        </Reveal>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {giveawayLive && giveawayPostUrl && (
            <Reveal>
              <a href={giveawayPostUrl} target="_blank" rel="noopener" className="flex h-full flex-col justify-between border-2 border-ink bg-cream p-6">
                <span className="eyebrow inline-block self-start bg-navy px-2 py-1 text-cream">Pinned · Free giveaway post</span>
                <span className="mt-10 font-display text-[34px] leading-none">Follow, tag 2, share →</span>
              </a>
            </Reveal>
          )}
          <Reveal delay={0.06}>
            <a href={SITE.instagramUrl} target="_blank" rel="noopener" className="flex h-full min-h-[180px] flex-col justify-between border-2 border-ink bg-ink p-6 text-paper">
              <span className="eyebrow text-paper/60">Instagram</span>
              <span className="font-display text-[34px] leading-none">{SITE.instagramHandle} ↗</span>
            </a>
          </Reveal>
          <Reveal delay={0.12}>
            <a href={SITE.tiktokUrl} target="_blank" rel="noopener" className="flex h-full min-h-[180px] flex-col justify-between border-2 border-ink p-6">
              <span className="eyebrow text-smoke">TikTok</span>
              <span className="font-display text-[34px] leading-none">Watch on TikTok ↗</span>
            </a>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

type Winner = { id: string; prize: string; firstName: string | null; town: string | null; ticket: number | null; drawAt: Date; videoUrl: string | null; image?: string };

export function WinnersStrip({ winners, nextDrawAt }: { winners: Winner[]; nextDrawAt: Date | null }) {
  return (
    <section className="border-t-2 border-ink bg-cream py-16 sm:py-20" aria-labelledby="winners-strip">
      <div className="wrap">
        <SectionHeading eyebrow="Winners" title={<span id="winners-strip">Winners wall</span>} action={{ href: "/winners", label: "All winners" }} />
        {winners.length ? (
          <RevealGroup className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {winners.slice(0, 4).map((w) => (
              <div key={w.id} className="h-full border-2 border-ink bg-paper">
                {w.image && (
                  <div className="relative aspect-[4/3]">
                    <Image src={w.image} alt={w.prize} fill sizes="25vw" className="object-cover" />
                  </div>
                )}
                <div className="p-4">
                  <p className="font-display text-[28px] leading-none">{w.firstName}{w.town ? `, ${w.town}` : ""}</p>
                  <p className="mt-2 text-[13px]">{w.prize}</p>
                  <p className="eyebrow mt-2 text-smoke">{w.ticket ? `Ticket #${w.ticket} · ` : ""}{drawDateLong(w.drawAt)}</p>
                  {w.videoUrl && <a href={w.videoUrl} className="eyebrow mt-3 inline-block underline" target="_blank" rel="noopener">Watch the draw ↗</a>}
                </div>
              </div>
            ))}
          </RevealGroup>
        ) : (
          <Reveal className="border-2 border-ink bg-paper p-8">
            <p className="font-display text-[clamp(2rem,6vw,3.5rem)] leading-none">FIRST DRAW — {nextDrawAt ? drawDateLong(nextDrawAt).toUpperCase() : "COMING SOON"}</p>
            <p className="mt-3 text-[16px]">The first name on this wall could be yours.</p>
          </Reveal>
        )}
      </div>
    </section>
  );
}

export function EmailSection() {
  return (
    <section className="bg-navy py-16 text-cream sm:py-20" aria-labelledby="email-cap">
      <div className="wrap grid items-end gap-8 lg:grid-cols-2">
        <Reveal>
          <p className="eyebrow mb-3 text-cream/60">Drop list</p>
          <h2 id="email-cap" className="text-big">First to know. Every drop. Every draw.</h2>
        </Reveal>
        <Reveal delay={0.08}>
          <EmailCapture source="homepage" tone="light" />
        </Reveal>
      </div>
    </section>
  );
}
