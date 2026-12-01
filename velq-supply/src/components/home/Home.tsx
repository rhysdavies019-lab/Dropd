import Image from "next/image";
import Link from "next/link";
import type { Competition, Giveaway } from "@prisma/client";
import { Carousel } from "@/components/Carousel";
import { CompetitionCard } from "@/components/comp/CompetitionCard";
import { ProductCard } from "@/components/shop/ProductCard";
import { TicketSelector } from "@/components/comp/TicketSelector";
import { Countdown } from "@/components/comp/Countdown";
import { EmailCapture } from "@/components/EmailCapture";
import { Reveal } from "@/components/motion/Reveal";
import type { PublicProduct } from "@/lib/shop";
import { ago, type ActivityItem } from "@/lib/activity";
import { drawDateLong, gbp, pct } from "@/lib/format";
import { isOpen } from "@/lib/entries";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/cn";

function Svg({ d, size = 20 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}
const P = {
  ticket: "M3 8a2 2 0 002-2h14a2 2 0 002 2v2a2 2 0 000 4v2a2 2 0 00-2 2H5a2 2 0 00-2-2v-2a2 2 0 000-4zM13 6v12",
  check: "M9 12l2 2 4-4M12 22a10 10 0 100-20 10 10 0 000 20z",
  live: "M23 7l-7 5 7 5V7zM1 5h15v14H1z",
  shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 12l2 2 4-4",
  truck: "M1 3h15v13H1zM16 8h4l3 3v5h-7M5.5 21a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM18.5 21a2.5 2.5 0 100-5 2.5 2.5 0 000 5z",
  building: "M3 21h18M5 21V7l7-4 7 4v14M9 21v-4h6v4",
  gift: "M4 9h16v4H4zM5 13v8h14v-8M12 9v12M12 9S10.5 4 8 5.5 9 9 12 9zm0 0s1.5-5 4-3.5S15 9 12 9z",
  cash: "M3 6h18v12H3zM12 15a3 3 0 100-6 3 3 0 000 6z",
  q: "M9.1 9a3 3 0 015.8 1c0 2-3 3-3 3M12 17h.01M12 22a10 10 0 100-20 10 10 0 000 20z",
};

/* ── Hero ─────────────────────────────────────────────────────────────── */
export function Hero({ c }: { c: Competition }) {
  const open = isOpen(c);
  const p = pct(c.soldCount, c.ticketCap);
  return (
    <section className="wrap pt-6" aria-labelledby="hero-title">
      <div className="relative overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-[#1b1f36] via-surface to-surface">
        <div className="grid lg:grid-cols-2">
          <div className="relative aspect-[4/3] lg:order-2 lg:aspect-auto">
            <Image src={c.images[0] ?? "/prizes/shell-1.jpg"} alt={`${c.prizeName} — the prize`} fill priority sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-surface via-transparent to-transparent lg:bg-gradient-to-r" aria-hidden />
          </div>
          <div className="relative p-5 pt-2 sm:p-10 lg:p-14">
            <span className="pill">
              <span className={cn("h-1.5 w-1.5 rounded-full", open ? "bg-gold" : "bg-dim")} aria-hidden />
              {open ? "Live now · Guaranteed draw" : c.status === "DRAWN" ? "Drawn" : "Entries closed"}
            </span>
            <h1 id="hero-title" className="mt-5 text-[clamp(2.1rem,6.4vw,3.6rem)] font-extrabold leading-[1.04] tracking-[-0.035em]">
              {c.headline}.
              {c.cashHeadline && <span className="block text-gold">{c.cashHeadline.replace(/^or/, "Or")}.</span>}
            </h1>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-fg/80 sm:text-[16px]">
              {gbp(c.ticketPricePence)} a ticket. Only {c.ticketCap} tickets. Drawn live on Instagram {drawDateLong(c.drawAt)} — however many sell.
            </p>
            <div className="mt-6 max-w-md">
              <TicketSelector slug={c.slug} pricePence={c.ticketPricePence} maxPerPerson={c.maxPerPerson} remaining={c.ticketCap - c.soldCount} open={open} pctSold={p} contentName={c.title} />
            </div>
            <div className="mt-5 max-w-md">
              <div className="flex items-center justify-between text-[13px] font-medium">
                <span>
                  <span className="text-gold">{c.soldCount}</span> <span className="text-muted">of {c.ticketCap} sold</span>
                </span>
                {open && <Countdown to={c.closesAt.toISOString()} variant="inline" />}
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-fg/10">
                <div className="h-full rounded-full bg-gold" style={{ width: `${Math.max(p, c.soldCount ? 2 : 0)}%` }} />
              </div>
            </div>
            <p className="mt-5 text-[13px] text-muted">
              {c.valueLine} · <Link href={`/competitions/${c.slug}`} className="font-semibold text-fg underline underline-offset-2">Full details</Link> ·{" "}
              <Link href="/legal/free-entry" className="font-semibold text-fg underline underline-offset-2">Free postal entry</Link>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── How it works ─────────────────────────────────────────────────────── */
export function HowItWorks({ image }: { image?: string }) {
  const steps = [
    { t: "Pick your tickets", d: "Choose how many you want. Every ticket gets its own number from a fixed pool.", icon: P.ticket, img: image },
    { t: "Answer one question", d: "A quick multiple-choice question before you pay. Get it right and you're in the draw.", icon: P.q },
    { t: "Watch it drawn live", d: `Drawn live on Instagram ${SITE.instagramHandle} on the date shown, however many tickets sell.`, icon: P.live },
  ];
  return (
    <section className="wrap" aria-labelledby="hiw">
      <h2 id="hiw" className="mb-8 text-center text-[clamp(1.9rem,4.5vw,2.6rem)] font-extrabold tracking-[-0.03em]">How it works</h2>
      <div className="grid gap-4 md:grid-cols-3">
        {steps.map((s, i) => (
          <Reveal key={s.t} delay={i * 0.06} className="card overflow-hidden">
            <div className="relative flex aspect-[16/10] items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_50%_60%,#2a2f4a,#14172a_70%)]">
              {s.img ? <Image src={s.img} alt="" fill sizes="33vw" className="object-cover opacity-90" /> : <span className="text-gold/90"><Svg d={s.icon} size={64} /></span>}
              <span className="absolute left-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-gold text-[14px] font-bold text-base">{i + 1}</span>
            </div>
            <div className="p-6">
              <h3 className="text-[18px] font-bold">{s.t}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-muted">{s.d}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ── Rows ─────────────────────────────────────────────────────────────── */
export function CompetitionsRow({ comps, giveaway, giveawayEntered }: { comps: Competition[]; giveaway: Giveaway | null; giveawayEntered: number }) {
  return (
    <section className="wrap" aria-label="Competitions">
      <Carousel title="Competitions" action={<Link href="/competitions" className="hidden text-[14px] font-semibold text-muted hover:text-fg sm:block">View all</Link>}>
        {comps.map((c) => (
          <CompetitionCard key={c.id} c={c} className="w-[78vw] max-w-[320px] shrink-0 snap-start" />
        ))}
        {giveaway && (
          <Link href={`/giveaway/${giveaway.slug}`} className="card group block w-[78vw] max-w-[320px] shrink-0 snap-start overflow-hidden transition-colors hover:border-fg/20">
            <div className="relative aspect-[4/3] overflow-hidden bg-white">
              {giveaway.images[0] && <Image src={giveaway.images[0]} alt={giveaway.prizeName} fill sizes="320px" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />}
              <span className="absolute right-3 top-3 rounded-md bg-gold px-2 py-1 text-[11px] font-bold text-base">No purchase needed</span>
            </div>
            <div className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="line-clamp-1 font-display text-[16px] font-bold">{giveaway.title}</p>
                  <p className="mt-1 flex items-center gap-1.5 text-[13px] font-medium text-muted">
                    <span className="h-2 w-2 rounded-full bg-gold" aria-hidden /> Free giveaway
                  </p>
                </div>
                <p className="shrink-0 font-display text-[17px] font-bold text-gold">Free</p>
              </div>
              <p className="mt-3 text-[12px] font-medium text-muted">{giveawayEntered} entered</p>
            </div>
          </Link>
        )}
      </Carousel>
    </section>
  );
}

export function ProductsRow({ products }: { products: PublicProduct[] }) {
  if (!products.length) return null;
  return (
    <section className="wrap" aria-label="Just landed">
      <Carousel title="Just landed" action={<Link href="/shop" className="hidden text-[14px] font-semibold text-muted hover:text-fg sm:block">Shop all</Link>}>
        {products.map((p, i) => (
          <ProductCard key={p.id} product={p} priority={i < 2} className="w-[58vw] max-w-[240px] shrink-0 snap-start" />
        ))}
      </Carousel>
    </section>
  );
}

/* ── Live activity (real data, gamba-style table) ─────────────────────── */
export function LiveActivity({ items }: { items: ActivityItem[] }) {
  if (!items.length) return null;
  return (
    <section className="wrap" aria-labelledby="live-activity">
      <div className="mb-4 flex items-center gap-2">
        <span className="relative flex h-2 w-2" aria-hidden>
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-live opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-live" />
        </span>
        <h2 id="live-activity" className="section-title">Live activity</h2>
      </div>
      <div className="card overflow-hidden">
        <ul className="divide-y divide-line">
          {items.slice(0, 6).map((i) => (
            <li key={i.id} className="flex items-center justify-between gap-4 px-4 py-3 text-[14px]">
              <span className="flex min-w-0 items-center gap-3">
                <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg", i.kind === "winner" ? "bg-gold text-base" : "bg-raised text-muted")}>
                  <Svg d={i.kind === "giveaway" ? P.gift : i.kind === "winner" ? P.check : P.ticket} size={16} />
                </span>
                <span className="truncate">
                  <span className="font-semibold">{i.who}</span> <span className="text-muted">{i.what}</span>
                </span>
              </span>
              <span className="shrink-0 text-[12px] font-medium text-dim">{ago(i.at)}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ── Trust ───────────────────────────────────────────────────────────── */
export function Trust({ cap }: { cap: number }) {
  const items = [
    [P.check, "Guaranteed draw", "Drawn on the date, however many sell"],
    [P.ticket, `Fixed ${cap} tickets`, "Never extended, never rolled over"],
    [P.shield, "Checked in hand", "Every piece inspected before it lists"],
    [P.truck, "Tracked UK delivery", "Royal Mail tracked on every order"],
  ];
  return (
    <section className="wrap" aria-label="Why Velq">
      <div className="card grid gap-5 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-4">
        {items.map(([d, t, s]) => (
          <div key={t} className="flex items-center gap-3">
            <span className="icon-tile"><Svg d={d} /></span>
            <div>
              <p className="text-[14px] font-bold">{t}</p>
              <p className="text-[12px] font-medium text-muted">{s}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ── Feature panels ──────────────────────────────────────────────────── */
function Panel({ icon, eyebrow, title, children, image, imageAlt, badge }: { icon: string; eyebrow: string; title: string; children: React.ReactNode; image?: string; imageAlt?: string; badge?: string }) {
  return (
    <section className="wrap">
      <Reveal className="relative overflow-hidden rounded-3xl border border-line bg-[radial-gradient(ellipse_at_85%_20%,rgba(255,194,61,0.14),transparent_55%),linear-gradient(180deg,#1b1f36,#171a2b)]">
        <div className="grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-[1.3fr_1fr] lg:p-14">
          <div>
            <span className="icon-tile"><Svg d={icon} /></span>
            <p className="mt-6 text-[13px] font-bold uppercase tracking-[0.12em] text-gold">{eyebrow}</p>
            <h2 className="mt-3 text-[clamp(1.8rem,4.2vw,2.6rem)] font-extrabold leading-[1.08] tracking-[-0.03em]">{title}</h2>
            <div className="mt-4 max-w-lg text-[15px] leading-relaxed text-fg/75">{children}</div>
          </div>
          {image && (
            <div className="relative mx-auto aspect-square w-full max-w-[340px] rotate-[3deg] overflow-hidden rounded-3xl border border-line bg-white shadow-[0_30px_60px_-20px_rgba(0,0,0,.7)]">
              <Image src={image} alt={imageAlt ?? ""} fill sizes="340px" className="object-cover" />
              {badge && <span className="absolute bottom-3 left-3 rounded-lg bg-base/90 px-3 py-1.5 text-[13px] font-bold text-gold">{badge}</span>}
            </div>
          )}
        </div>
      </Reveal>
    </section>
  );
}

export function GiveawayPanel({ g, entered }: { g: Giveaway; entered: number }) {
  return (
    <Panel icon={P.gift} eyebrow="Free giveaway" title={g.headline} image={g.images[0]} imageAlt={g.prizeName} badge={`${entered} entered`}>
      <p>{g.subheadline} Drawn live {drawDateLong(g.drawAt)}, in the same live as the main draw.</p>
      <Link href={`/giveaway/${g.slug}`} className="btn mt-6 rounded-full">Enter free</Link>
      <p className="mt-3 text-[12px] text-dim">{g.disclaimer}</p>
    </Panel>
  );
}

export function SellPanel() {
  return (
    <Panel icon={P.cash} eyebrow="Buy · Sell · Trade" title="Sell to Velq for a quick and easy cash-out">
      <p>Send us photos of your streetwear or sneakers. We reply within 2 working days. Can&apos;t find something? We&apos;ll source it.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/sell-to-velq" className="btn rounded-full">Get an offer</Link>
        <Link href="/sourcing" className="btn btn-ghost rounded-full">Request a piece</Link>
      </div>
    </Panel>
  );
}

/* ── Winners ─────────────────────────────────────────────────────────── */
type Winner = { id: string; prize: string; firstName: string | null; town: string | null; ticket: number | null; drawAt: Date; videoUrl: string | null; image?: string };
export function Winners({ winners, nextDrawAt }: { winners: Winner[]; nextDrawAt: Date | null }) {
  if (!winners.length) {
    return (
      <section className="wrap" aria-labelledby="winners">
        <h2 id="winners" className="section-title mb-4">Winners</h2>
        <div className="card flex items-center gap-4 p-5">
          <span className="icon-tile"><Svg d={P.check} /></span>
          <p className="text-[14px]">
            <span className="font-bold">First draw {nextDrawAt ? drawDateLong(nextDrawAt) : "coming soon"}.</span> <span className="text-muted">The first name here could be yours.</span>
          </p>
        </div>
      </section>
    );
  }
  return (
    <section className="wrap" aria-label="Winners">
      <Carousel title="Recent winners" action={<Link href="/winners" className="hidden text-[14px] font-semibold text-muted hover:text-fg sm:block">View all</Link>}>
        {winners.map((w) => (
          <div key={w.id} className="card w-[64vw] max-w-[260px] shrink-0 snap-start overflow-hidden">
            {w.image && (
              <div className="relative aspect-square bg-raised">
                <Image src={w.image} alt={w.prize} fill sizes="260px" className="object-cover" />
                <span className="absolute right-2 top-2 rounded-md bg-gold px-2 py-1 text-[10px] font-bold text-base">★ Winner</span>
              </div>
            )}
            <div className="p-4">
              <p className="font-display text-[15px] font-bold">{w.firstName}{w.town ? `, ${w.town}` : ""}</p>
              <p className="mt-1 line-clamp-1 text-[13px] text-muted">{w.prize}</p>
              {w.videoUrl && <a href={w.videoUrl} target="_blank" rel="noopener" className="mt-2 inline-block text-[13px] font-semibold text-gold">Watch the draw →</a>}
            </div>
          </div>
        ))}
      </Carousel>
    </section>
  );
}

/* ── Closing CTA ─────────────────────────────────────────────────────── */
export function ClosingCta({ hero }: { hero: Competition | null }) {
  return (
    <section className="wrap">
      <Reveal className="relative overflow-hidden rounded-3xl border border-line bg-[radial-gradient(ellipse_at_50%_0%,rgba(255,194,61,0.16),transparent_60%),#171a2b] px-6 py-14 text-center sm:py-20">
        <h2 className="text-[clamp(2rem,5vw,3rem)] font-extrabold tracking-[-0.035em]">{hero ? `Your first ticket is ${gbp(hero.ticketPricePence)}` : "Next drop loading"}</h2>
        <p className="mx-auto mt-3 max-w-md text-[15px] text-muted">Get every new draw, restock and live reminder first. No spam, unsubscribe any time.</p>
        <div className="mt-8 flex justify-center text-left">
          <EmailCapture source="homepage" />
        </div>
        {hero && (
          <p className="mt-6 text-[14px]">
            <Link href={`/competitions/${hero.slug}`} className="font-semibold text-gold">Enter the {hero.title} draw →</Link>
          </p>
        )}
      </Reveal>
    </section>
  );
}
