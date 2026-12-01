import Image from "next/image";
import Link from "next/link";
import type { Competition } from "@prisma/client";
import { CheckedStamp } from "@/components/CheckedStamp";
import { Reveal, RevealGroup } from "@/components/motion/Reveal";
import { SectionHeading } from "@/components/ui";
import { ProductCard } from "@/components/shop/ProductCard";
import { CompetitionCard } from "@/components/comp/CompetitionCard";
import { Carousel } from "@/components/Carousel";
import { EmailCapture } from "@/components/EmailCapture";
import type { PublicProduct } from "@/lib/shop";
import { SITE } from "@/lib/site";
import { drawDateLong } from "@/lib/format";

function Ico({ d }: { d: string }) {
  return (
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-gold/30 bg-gold/10 text-gold">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={d} />
      </svg>
    </span>
  );
}

export function TrustStrip({ cap }: { cap: number }) {
  const items = [
    ["Guaranteed draw", "Happens on the date, however many sell", "M12 2l3 7h7l-5.5 4.5L18 21l-6-4-6 4 1.5-7.5L2 9h7z"],
    [`Fixed ${cap} tickets`, "Real odds, shown live", "M3 8a2 2 0 002-2h14a2 2 0 002 2v8a2 2 0 00-2 2H5a2 2 0 00-2-2z"],
    ["Drawn live on Instagram", `Every draw filmed on ${SITE.instagramHandle}`, "M23 7l-7 5 7 5V7zM1 5h15v14H1z"],
    ["Secure Stripe payments", "Card, Apple Pay, Google Pay", "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"],
    ["UK limited company", `Velq Competitions Ltd · ${SITE.companyNumber}`, "M3 21h18M5 21V7l7-4 7 4v14M9 9h1M14 9h1M9 13h1M14 13h1M9 17h1M14 17h1"],
  ];
  return (
    <section aria-label="Why trust Velq" className="wrap">
      <Reveal className="card no-scrollbar flex gap-6 overflow-x-auto p-5 lg:justify-between">
        {items.map(([t, s, d]) => (
          <div key={t} className="flex min-w-[220px] items-center gap-3">
            <Ico d={d} />
            <div>
              <p className="font-display text-[14px] font-bold">{t}</p>
              <p className="text-[12px] text-muted">{s}</p>
            </div>
          </div>
        ))}
      </Reveal>
    </section>
  );
}

export function LiveCompetitions({ comps, teaser }: { comps: Competition[]; teaser: string }) {
  return (
    <section className="wrap" aria-label="Live competitions">
      <Carousel eyebrow="Live competitions" title="Enter now" action={<Link href="/competitions" className="hidden rounded-full border border-line bg-raised px-4 py-2 font-display text-[13px] font-bold hover:border-gold/60 sm:block">View all</Link>}>
        {comps.map((c) => (
          <CompetitionCard key={c.id} c={c} className="w-[80vw] max-w-[340px] shrink-0 snap-start" />
        ))}
        <a href={SITE.instagramUrl} target="_blank" rel="noopener" className="card flex w-[80vw] max-w-[340px] shrink-0 snap-start flex-col items-center justify-center gap-4 border-dashed p-6 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full border border-gold/40 bg-gold/10 text-3xl">🔒</span>
          <p className="font-display text-[20px] font-extrabold">{teaser}</p>
          <span className="pill">Follow {SITE.instagramHandle}</span>
        </a>
      </Carousel>
    </section>
  );
}

export function HowItWorks() {
  const steps = [
    { n: "1", t: "Pick your tickets", d: "Choose how many. Every ticket gets its own number — max 35 per person.", e: "🎟️" },
    { n: "2", t: "Answer one question", d: "A quick multiple-choice skill question before you pay. Get it right and you're through.", e: "🧠" },
    { n: "3", t: "Watch it drawn live", d: "Guaranteed live draw on Instagram on the date shown — however many sell.", e: "🎥" },
  ];
  return (
    <section className="wrap" aria-labelledby="hiw">
      <SectionHeading eyebrow="How it works" title={<span id="hiw">Three steps. That&apos;s it.</span>} action={{ href: "/how-it-works", label: "Full rules" }} />
      <RevealGroup className="grid gap-4 sm:grid-cols-3" step={0.1}>
        {steps.map((s) => (
          <div key={s.n} className="card h-full overflow-hidden">
            <div className="glow-gold relative flex h-40 items-center justify-center border-b border-line bg-raised">
              <span className="absolute left-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-gold font-display text-[15px] font-extrabold text-base">{s.n}</span>
              <span className="text-[64px] drop-shadow-[0_10px_30px_rgba(255,194,61,.35)]" aria-hidden>{s.e}</span>
            </div>
            <div className="p-5">
              <h3 className="text-[19px]">{s.t}</h3>
              <p className="mt-2 text-[14px] text-muted">{s.d}</p>
            </div>
          </div>
        ))}
      </RevealGroup>
      <Reveal className="mt-4 text-[13px] text-muted">
        Prefer not to pay? <Link href="/legal/free-entry" className="font-semibold text-gold underline">Enter free by post</Link> — same draw, same odds.
      </Reveal>
    </section>
  );
}

export function FeaturedPieces({ products }: { products: PublicProduct[] }) {
  return (
    <section className="wrap" aria-label="Featured pieces">
      {products.length ? (
        <Carousel eyebrow="The shop" title="Featured pieces" action={<Link href="/shop" className="hidden rounded-full border border-line bg-raised px-4 py-2 font-display text-[13px] font-bold hover:border-gold/60 sm:block">Shop all</Link>}>
          {products.map((p, i) => (
            <ProductCard key={p.id} product={p} priority={i < 2} className="w-[64vw] max-w-[280px] shrink-0 snap-start" />
          ))}
        </Carousel>
      ) : (
        <>
          <SectionHeading eyebrow="The shop" title="Featured pieces" />
          <Reveal className="card p-8 text-center">
            <p className="font-display text-[24px] font-extrabold">First drop loading</p>
            <p className="mx-auto mt-2 max-w-md text-[14px] text-muted">Stock is being checked in hand and photographed. Follow {SITE.instagramHandle} to see it first.</p>
            <a href={SITE.instagramUrl} className="btn mt-5" target="_blank" rel="noopener">Follow {SITE.instagramHandle}</a>
          </Reveal>
        </>
      )}
    </section>
  );
}

export function CheckedInHand() {
  return (
    <section className="wrap" aria-labelledby="cih">
      <Reveal>
        <div className="relative overflow-hidden rounded-[32px] border border-gold/30 bg-gradient-to-br from-[#2a2410] via-surface to-surface p-6 sm:p-12">
          <div aria-hidden className="glow-gold absolute -right-24 -top-24 h-[420px] w-[420px]" />
          <div className="relative grid items-center gap-8 lg:grid-cols-2">
            <div>
              <CheckedStamp large />
              <h2 id="cih" className="mt-5 text-huge">Every piece checked in hand</h2>
            </div>
            <div>
              <p className="text-[17px] leading-relaxed text-fg/85">
                Every piece is checked in hand before it is listed and photographed in detail, so you can see exactly what you are buying. Tracked UK delivery on every order.
              </p>
              <Link href="/guides/how-we-check-every-piece" className="btn mt-6">How we check every piece</Link>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

export function Reviews({ reviews }: { reviews: { id: string; platform: string; author: string; body: string; url: string | null }[] }) {
  return (
    <section className="wrap" aria-labelledby="reviews">
      <SectionHeading eyebrow="Reviews" title={<span id="reviews">See our reviews on eBay and Vinted</span>} />
      {reviews.length > 0 && (
        <RevealGroup className="mb-6 grid gap-4 md:grid-cols-3">
          {reviews.map((r) => (
            <figure key={r.id} className="card h-full p-5">
              <p className="text-gold" aria-hidden>★★★★★</p>
              <blockquote className="mt-2 text-[15px] leading-relaxed">&ldquo;{r.body}&rdquo;</blockquote>
              <figcaption className="mt-4 text-[13px] text-muted">
                {r.author} · {r.url ? <a href={r.url} className="underline" target="_blank" rel="noopener">{r.platform}</a> : r.platform}
              </figcaption>
            </figure>
          ))}
        </RevealGroup>
      )}
      <Reveal className="grid gap-3 sm:grid-cols-2">
        <a href={SITE.ebayUrl} target="_blank" rel="noopener" className="card flex items-center justify-between p-5 hover:border-gold/50">
          <span><span className="block text-[12px] text-muted">eBay</span><span className="font-display text-[18px] font-extrabold">{SITE.ebayName}</span></span><span aria-hidden className="text-gold">↗</span>
        </a>
        <a href={SITE.vintedUrl} target="_blank" rel="noopener" className="card flex items-center justify-between p-5 hover:border-gold/50">
          <span><span className="block text-[12px] text-muted">Vinted</span><span className="font-display text-[18px] font-extrabold">{SITE.vintedName}</span></span><span aria-hidden className="text-gold">↗</span>
        </a>
      </Reveal>
    </section>
  );
}

export function ShopByBrand({ brands }: { brands: { slug: string; name: string }[] }) {
  if (!brands.length) return null;
  return (
    <section className="wrap" aria-labelledby="brands">
      <SectionHeading eyebrow="Shop by brand" title={<span id="brands">Brands in stock</span>} />
      <RevealGroup className="grid gap-3 sm:grid-cols-3">
        {brands.map((b) => (
          <Link key={b.slug} href={`/collections/${b.slug}`} className="card group flex h-full min-h-[110px] items-end justify-between p-5 hover:border-gold/50">
            <span className="font-display text-[24px] font-extrabold">{b.name}</span>
            <span aria-hidden className="text-xl text-gold transition-transform group-hover:translate-x-1">→</span>
          </Link>
        ))}
      </RevealGroup>
    </section>
  );
}

export function Under50({ products }: { products: PublicProduct[] }) {
  if (!products.length) return null;
  return (
    <section className="wrap" aria-label="Under £50">
      <Carousel eyebrow="Price band" title="Under £50" action={<Link href="/collections/under-50" className="hidden rounded-full border border-line bg-raised px-4 py-2 font-display text-[13px] font-bold sm:block">See all</Link>}>
        {products.map((p) => (
          <ProductCard key={p.id} product={p} className="w-[64vw] max-w-[280px] shrink-0 snap-start" />
        ))}
      </Carousel>
    </section>
  );
}

export function SellAndSource() {
  return (
    <section className="wrap grid gap-4 md:grid-cols-2" aria-label="Sell to Velq and sourcing">
      <Reveal className="h-full">
        <Link href="/sell-to-velq" className="card group relative flex h-full flex-col justify-between gap-8 overflow-hidden p-6 hover:border-gold/50 sm:p-8">
          <div aria-hidden className="glow-gold absolute -right-24 -top-24 h-72 w-72" />
          <span className="pill relative self-start">💷 Buy · Sell · Trade</span>
          <div className="relative">
            <h2 className="text-big">Sell to Velq</h2>
            <p className="mt-3 max-w-md text-[15px] text-muted">A quick and easy cash-out on your streetwear and sneakers. Send photos, we reply within 2 working days.</p>
            <span className="btn mt-6">Get an offer</span>
          </div>
        </Link>
      </Reveal>
      <Reveal className="h-full" delay={0.08}>
        <Link href="/sourcing" className="card group relative flex h-full flex-col justify-between gap-8 overflow-hidden p-6 hover:border-gold/50 sm:p-8">
          <div aria-hidden className="glow-blue absolute -right-24 -top-24 h-72 w-72" />
          <span className="pill relative self-start">🔎 Sourcing</span>
          <div className="relative">
            <h2 className="text-big">Can&apos;t find it?</h2>
            <p className="mt-3 max-w-md text-[15px] text-muted">Tell us the piece, size and budget. If we can find it, we&apos;ll come back with a price.</p>
            <span className="btn btn-ghost mt-6">Request a piece</span>
          </div>
        </Link>
      </Reveal>
    </section>
  );
}

export function InstagramSection({ giveawayPostUrl, giveawayLive }: { giveawayPostUrl: string | null; giveawayLive: boolean }) {
  return (
    <section className="wrap" aria-labelledby="ig">
      <SectionHeading eyebrow="Instagram · TikTok" title={<span id="ig">Follow the drop — {SITE.instagramHandle}</span>} />
      <div className="grid gap-4 md:grid-cols-3">
        {giveawayLive && giveawayPostUrl && (
          <Reveal>
            <a href={giveawayPostUrl} target="_blank" rel="noopener" className="card flex h-full min-h-[170px] flex-col justify-between p-6 hover:border-gold/50">
              <span className="pill self-start">📌 Pinned · free giveaway post</span>
              <span className="font-display text-[22px] font-extrabold">Follow, tag 2, share →</span>
            </a>
          </Reveal>
        )}
        <Reveal delay={0.06}>
          <a href={SITE.instagramUrl} target="_blank" rel="noopener" className="flex h-full min-h-[170px] flex-col justify-between rounded-3xl bg-gradient-to-br from-[#f58529] via-[#dd2a7b] to-[#515bd4] p-6 text-white">
            <span className="text-[13px] font-semibold opacity-90">Instagram</span>
            <span className="font-display text-[22px] font-extrabold">{SITE.instagramHandle} ↗</span>
          </a>
        </Reveal>
        <Reveal delay={0.12}>
          <a href={SITE.tiktokUrl} target="_blank" rel="noopener" className="card flex h-full min-h-[170px] flex-col justify-between p-6 hover:border-gold/50">
            <span className="text-[13px] font-semibold text-muted">TikTok</span>
            <span className="font-display text-[22px] font-extrabold">Stockroom days, every day ↗</span>
          </a>
        </Reveal>
      </div>
    </section>
  );
}

type Winner = { id: string; prize: string; firstName: string | null; town: string | null; ticket: number | null; drawAt: Date; videoUrl: string | null; image?: string };

export function WinnersStrip({ winners, nextDrawAt }: { winners: Winner[]; nextDrawAt: Date | null }) {
  return (
    <section className="wrap" aria-label="Winners">
      {winners.length ? (
        <Carousel eyebrow="Winners" title="Real winners" action={<Link href="/winners" className="hidden rounded-full border border-line bg-raised px-4 py-2 font-display text-[13px] font-bold sm:block">All winners</Link>}>
          {winners.map((w) => (
            <div key={w.id} className="card w-[70vw] max-w-[300px] shrink-0 snap-start overflow-hidden">
              {w.image && (
                <div className="relative aspect-[4/3]">
                  <Image src={w.image} alt={w.prize} fill sizes="300px" className="object-cover" />
                  <span className="absolute left-3 top-3 rounded-full bg-gold px-2.5 py-1 font-display text-[11px] font-extrabold text-base">🏆 Winner</span>
                </div>
              )}
              <div className="p-4">
                <p className="font-display text-[20px] font-extrabold">{w.firstName}{w.town ? `, ${w.town}` : ""}</p>
                <p className="mt-1 text-[13px] text-muted">{w.prize}</p>
                <p className="mt-2 text-[12px] text-dim">{w.ticket ? `Ticket #${w.ticket} · ` : ""}{drawDateLong(w.drawAt)}</p>
                {w.videoUrl && <a href={w.videoUrl} className="mt-3 inline-block text-[13px] font-bold text-gold underline" target="_blank" rel="noopener">Watch the draw ↗</a>}
              </div>
            </div>
          ))}
        </Carousel>
      ) : (
        <>
          <SectionHeading eyebrow="Winners" title="Winners wall" action={{ href: "/winners", label: "All winners" }} />
          <Reveal className="card relative overflow-hidden p-8 text-center">
            <div aria-hidden className="glow-gold absolute inset-0" />
            <p className="relative text-[48px]" aria-hidden>🏆</p>
            <p className="relative mt-2 font-display text-[clamp(1.4rem,4vw,2.2rem)] font-extrabold">First draw — {nextDrawAt ? drawDateLong(nextDrawAt) : "coming soon"}</p>
            <p className="relative mt-2 text-[15px] text-muted">The first name on this wall could be yours.</p>
          </Reveal>
        </>
      )}
    </section>
  );
}

export function EmailSection() {
  return (
    <section className="wrap" aria-labelledby="email-cap">
      <Reveal>
        <div className="relative overflow-hidden rounded-[32px] border border-line bg-surface p-6 text-center sm:p-14">
          <div aria-hidden className="glow-gold absolute inset-x-0 -top-40 mx-auto h-[400px] w-[700px]" />
          <div className="relative mx-auto max-w-xl">
            <h2 id="email-cap" className="text-big">First to know. Every drop. Every draw.</h2>
            <p className="mt-3 text-[15px] text-muted">New competitions, restocks and live-draw reminders. No spam.</p>
            <div className="mt-6 flex justify-center text-left">
              <EmailCapture source="homepage" />
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
