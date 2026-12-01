import Image from "next/image";
import Link from "next/link";
import type { Competition, Giveaway } from "@prisma/client";
import { CompTradingCard, CardBack } from "@/components/fx/TradingCard";
import { HoloCard } from "@/components/fx/HoloCard";
import { TearPack } from "@/components/fx/TearPack";
import { Odometer } from "@/components/fx/Odometer";
import { WordReveal } from "@/components/fx/WordReveal";
import { DeckFan } from "@/components/fx/DeckFan";
import { Reveal } from "@/components/motion/Reveal";
import { ProductCard } from "@/components/shop/ProductCard";
import { GiveawayForm } from "@/components/giveaway/GiveawayForm";
import { Countdown } from "@/components/comp/Countdown";
import { EmailCapture } from "@/components/EmailCapture";
import type { PublicProduct } from "@/lib/shop";
import { drawDateLong, drawDateShort } from "@/lib/format";
import { SITE } from "@/lib/site";

function Title({ eyebrow, children, action }: { eyebrow: string; children: React.ReactNode; action?: { href: string; label: string } }) {
  return (
    <Reveal className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="eyebrow mb-2 text-gold">{eyebrow}</p>
        <h2 className="font-mega text-[clamp(2.6rem,9vw,6rem)] leading-[0.9]">{children}</h2>
      </div>
      {action && (
        <Link href={action.href} className="group flex items-center gap-2 font-display text-[14px] font-bold">
          {action.label}
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold text-base transition-transform group-hover:translate-x-1" aria-hidden>→</span>
        </Link>
      )}
    </Reveal>
  );
}

export function LiveDrops({ comps, teaser }: { comps: Competition[]; teaser: string }) {
  return (
    <section className="wrap" aria-label="Live competitions">
      <Title eyebrow="Live drops" action={{ href: "/competitions", label: "All draws" }}>
        Pick a card
      </Title>
      <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-6 overflow-x-auto px-4 pb-6 pt-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3">
        {comps.map((c, i) => (
          <Reveal key={c.id} delay={i * 0.08} className="w-[76vw] max-w-[360px] shrink-0 snap-center sm:w-auto sm:max-w-none">
            <CompTradingCard c={c} no={i + 1} />
          </Reveal>
        ))}
        <Reveal delay={comps.length * 0.08} className="w-[76vw] max-w-[360px] shrink-0 snap-center sm:w-auto sm:max-w-none">
          <CardBack title={teaser} sub={`Follow ${SITE.instagramHandle} to see it first`} href={SITE.instagramUrl} />
        </Reveal>
      </div>
    </section>
  );
}

export function GiveawayPack({ g, entered, ageRule, mainDrawHref }: { g: Giveaway; entered: number; ageRule: string; mainDrawHref?: string }) {
  const open = g.status === "LIVE" && g.closesAt > new Date();
  return (
    <section className="wrap" aria-labelledby="free-pack">
      <TearPack label="Free pack · no purchase needed">
        <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-b from-[#16245e] to-surface">
          <div aria-hidden className="glow-blue absolute -right-24 -top-24 h-[480px] w-[480px]" />
          <div className="relative grid gap-10 p-5 pt-12 sm:p-10 sm:pt-14 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14">
            <div className="flex flex-col items-center gap-6 lg:items-start">
              <HoloCard className="w-[min(70vw,300px)] rounded-[22px]">
                <div className="foil-blue rounded-[22px] p-[5px]">
                  <div className="overflow-hidden rounded-[18px] bg-[#0d0f1c]">
                    <div className="flex items-center justify-between px-3 py-2.5">
                      <span className="font-display text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#9fc0ff]">Free draw</span>
                      <span className="font-mega text-[13px] text-fg/60">No. 000</span>
                    </div>
                    <div className="relative mx-2 aspect-square overflow-hidden rounded-[12px] bg-white">
                      {g.images[0] && <Image src={g.images[0]} alt={g.prizeName} fill sizes="300px" className="object-cover" />}
                    </div>
                    <p className="px-3 pt-3 font-display text-[15px] font-extrabold">{g.prizeName}</p>
                    <p className="px-3 pb-3 pt-1 text-[11px] font-bold uppercase tracking-wider text-muted">Winner picks their size</p>
                  </div>
                </div>
              </HoloCard>
              <div className="text-center lg:text-left">
                <p className="font-mega text-[64px] leading-none text-[#9fc0ff]">
                  <Odometer value={entered} />
                </p>
                <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-muted">entered so far</p>
              </div>
            </div>
            <div>
              <h2 id="free-pack" className="font-mega text-[clamp(2.6rem,8vw,5.5rem)] leading-[0.9]">{g.headline}</h2>
              <p className="mt-3 text-[15px] text-muted">{g.subheadline} Drawn live {drawDateLong(g.drawAt)}.</p>
              {open && <Countdown to={g.closesAt.toISOString()} className="mt-5" />}
              <div className="mt-8">
                {open ? (
                  <GiveawayForm giveawayId={g.id} slug={g.slug} sizes={g.sizesOffered} ageRule={ageRule} compact mainDrawHref={mainDrawHref} />
                ) : (
                  <Link href={`/giveaway/${g.slug}`} className="btn">See the result</Link>
                )}
              </div>
              <p className="mt-5 text-[12px] text-dim">
                {g.disclaimer} <Link href="/legal/giveaway-terms" className="underline">Terms</Link>
              </p>
            </div>
          </div>
        </div>
      </TearPack>
    </section>
  );
}

export function FeaturedHand({ products }: { products: PublicProduct[] }) {
  return (
    <section className="wrap overflow-x-clip" aria-label="Featured pieces">
      <Title eyebrow="The shop" action={products.length ? { href: "/shop", label: "Shop all" } : undefined}>
        Featured pieces
      </Title>
      {products.length ? (
        <DeckFan>
          {products.slice(0, 5).map((p, i) => (
            <ProductCard key={p.id} product={p} priority={i < 2} />
          ))}
        </DeckFan>
      ) : (
        <DeckFan>
          {[0, 1, 2].map((i) => (
            <CardBack key={i} title={i === 1 ? "First drop loading" : "Checked in hand"} sub={i === 1 ? `Follow ${SITE.instagramHandle}` : undefined} />
          ))}
        </DeckFan>
      )}
    </section>
  );
}

export function CheckedStatement() {
  return (
    <section className="wrap" aria-label="Checked in hand">
      <p className="eyebrow mb-6 flex items-center gap-2 text-gold">
        <span className="h-2 w-2 rotate-45 bg-gold" aria-hidden /> Checked in hand
      </p>
      <WordReveal
        className="max-w-5xl font-display text-[clamp(1.8rem,5.4vw,4rem)] font-extrabold leading-[1.08] tracking-[-0.03em]"
        text="Every piece is checked in hand before it is listed and photographed in detail, so you can see exactly what you are buying. Tracked UK delivery on every order."
        highlight={["checked", "hand", "exactly"]}
      />
      <Reveal className="mt-8">
        <Link href="/guides/how-we-check-every-piece" className="btn btn-ghost">How we check every piece</Link>
      </Reveal>
    </section>
  );
}

type Winner = { id: string; prize: string; firstName: string | null; town: string | null; ticket: number | null; drawAt: Date; videoUrl: string | null; image?: string };

export function WinnersWall({ winners, nextDrawAt }: { winners: Winner[]; nextDrawAt: Date | null }) {
  return (
    <section className="wrap" aria-label="Winners">
      <Title eyebrow="Winners" action={{ href: "/winners", label: "Winners wall" }}>
        {winners.length ? "Real winners" : "Your name here?"}
      </Title>
      {winners.length ? (
        <div className="no-scrollbar -mx-4 flex snap-x gap-5 overflow-x-auto px-4 pb-4">
          {winners.map((w) => (
            <HoloCard key={w.id} className="w-[64vw] max-w-[280px] shrink-0 snap-start rounded-[22px]">
              <div className="foil-gold rounded-[22px] p-[5px]">
                <div className="overflow-hidden rounded-[18px] bg-[#0d0f1c]">
                  {w.image && (
                    <div className="relative aspect-square">
                      <Image src={w.image} alt={w.prize} fill sizes="280px" className="object-cover" />
                    </div>
                  )}
                  <div className="p-4">
                    <p className="font-mega text-[28px] leading-none text-gold">{w.firstName}{w.town ? `, ${w.town}` : ""}</p>
                    <p className="mt-2 text-[13px] text-muted">{w.prize}</p>
                    <p className="mt-1 text-[12px] text-dim">{w.ticket ? `Ticket #${w.ticket} · ` : ""}{drawDateShort(w.drawAt)}</p>
                    {w.videoUrl && <a href={w.videoUrl} target="_blank" rel="noopener" className="mt-3 inline-block text-[13px] font-bold text-gold underline">Watch the draw ↗</a>}
                  </div>
                </div>
              </div>
            </HoloCard>
          ))}
        </div>
      ) : (
        <div className="grid items-center gap-8 md:grid-cols-[auto_1fr]">
          <CardBack className="mx-auto w-[min(60vw,260px)]" title="Winner No. 001" sub="Revealed live on Instagram" />
          <Reveal>
            <p className="font-mega text-[clamp(2rem,6vw,4.5rem)] leading-[0.95]">First draw — {nextDrawAt ? drawDateLong(nextDrawAt) : "coming soon"}</p>
            <p className="mt-3 text-[17px] text-muted">The first name on this wall could be yours.</p>
          </Reveal>
        </div>
      )}
    </section>
  );
}

export function BigLinks() {
  const links = [
    { href: "/sell-to-velq", big: "Sell to Velq", small: "Quick and easy cash-out on your streetwear and sneakers. We reply within 2 working days." },
    { href: "/sourcing", big: "Sourcing", small: "Can't find it? Tell us the piece, size and budget — we'll hunt it down." },
    { href: "/shop", big: "Shop", small: "Every piece checked in hand. Tracked UK delivery." },
  ];
  return (
    <section className="wrap" aria-label="More from Velq">
      <ul className="border-t border-line">
        {links.map((l) => (
          <li key={l.href} className="border-b border-line">
            <Link href={l.href} className="group relative flex items-center justify-between gap-6 overflow-hidden py-6 sm:py-8">
              <span aria-hidden className="absolute inset-0 origin-left scale-x-0 bg-gold transition-transform duration-500 ease-[cubic-bezier(.7,0,.2,1)] group-hover:scale-x-100" />
              <span className="relative">
                <span className="font-mega block text-[clamp(2.6rem,10vw,7rem)] leading-[0.9] transition-colors group-hover:text-base">{l.big}</span>
                <span className="mt-2 block max-w-md text-[14px] text-muted transition-colors group-hover:text-base/80">{l.small}</span>
              </span>
              <span aria-hidden className="relative text-[40px] text-gold transition-all group-hover:translate-x-2 group-hover:text-base">→</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Social({ giveawayPostUrl, reviews = [] }: { giveawayPostUrl: string | null; reviews?: { id: string; platform: string; author: string; body: string; url: string | null }[] }) {
  return (
    <section className="wrap grid gap-10 lg:grid-cols-2" aria-label="Follow and reviews">
      <Reveal>
        <p className="eyebrow mb-3 text-gold">Follow the drop</p>
        <a href={giveawayPostUrl || SITE.instagramUrl} target="_blank" rel="noopener" className="font-mega block text-[clamp(2.4rem,8vw,5rem)] leading-[0.9] hover:text-gold">
          {SITE.instagramHandle} ↗
        </a>
        <p className="mt-3 max-w-md text-[15px] text-muted">Stockroom days, new pieces before they list, and every draw filmed live. {giveawayPostUrl ? "The free giveaway post is pinned." : ""}</p>
        <a href={SITE.tiktokUrl} target="_blank" rel="noopener" className="mt-4 inline-block text-[14px] font-bold underline">TikTok ↗</a>
      </Reveal>
      <Reveal delay={0.08}>
        <p className="eyebrow mb-3 text-gold">Reviews</p>
        <p className="font-display text-[22px] font-extrabold">See our reviews on eBay and Vinted</p>
        {reviews.map((r) => (
          <blockquote key={r.id} className="mt-4 border-l-2 border-gold pl-4 text-[15px] leading-relaxed">
            &ldquo;{r.body}&rdquo;
            <footer className="mt-1 text-[12px] text-muted">{r.author} · {r.url ? <a href={r.url} className="underline" target="_blank" rel="noopener">{r.platform}</a> : r.platform}</footer>
          </blockquote>
        ))}
        <div className="mt-4 flex flex-wrap gap-2">
          <a href={SITE.ebayUrl} target="_blank" rel="noopener" className="btn btn-ghost">eBay · {SITE.ebayName} ↗</a>
          <a href={SITE.vintedUrl} target="_blank" rel="noopener" className="btn btn-ghost">Vinted · {SITE.vintedName} ↗</a>
        </div>
      </Reveal>
    </section>
  );
}

export function DropList() {
  return (
    <section className="wrap" aria-labelledby="drop-list">
      <Reveal className="relative overflow-hidden rounded-[32px] bg-gold p-6 text-base sm:p-12">
        <div className="grid items-end gap-8 lg:grid-cols-2">
          <h2 id="drop-list" className="font-mega text-[clamp(2.6rem,9vw,6rem)] leading-[0.88]">First to know. Every drop.</h2>
          <div className="[&_.field]:border-base/20 [&_.field]:bg-white [&_.field]:text-base [&_.btn]:bg-base [&_.btn]:text-fg [&_.check]:text-base/80">
            <EmailCapture source="homepage" />
          </div>
        </div>
      </Reveal>
    </section>
  );
}
