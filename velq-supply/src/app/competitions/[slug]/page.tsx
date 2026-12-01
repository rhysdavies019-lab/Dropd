import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser, getAdmin } from "@/lib/auth";
import { isOpen } from "@/lib/entries";
import { settingsCached } from "@/lib/data";
import { drawDateLong, gbp, pct } from "@/lib/format";
import { SITE } from "@/lib/site";
import { Gallery } from "@/components/comp/Gallery";
import { SoldBar } from "@/components/comp/SoldBar";
import { Countdown } from "@/components/comp/Countdown";
import { TicketSelector } from "@/components/comp/TicketSelector";
import { Reveal } from "@/components/motion/Reveal";
import { EmailCapture } from "@/components/EmailCapture";
import { JsonLd } from "@/components/JsonLd";
import { Track } from "@/components/Track";
import { DraftBanner } from "@/components/DraftBanner";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

/** Public sees LIVE / CLOSED / DRAWN. The admin can also preview a DRAFT. */
async function load(slug: string) {
  const c = await prisma.competition.findUnique({ where: { slug } });
  if (!c) return null;
  if (["LIVE", "CLOSED", "DRAWN"].includes(c.status)) return c;
  return (await getAdmin().catch(() => null)) ? c : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await load((await params).slug);
  if (!c) return {};
  const description = `${c.headline}${c.cashHeadline ? ` — ${c.cashHeadline}` : ""}. ${gbp(c.ticketPricePence)} a ticket, ${c.ticketCap} tickets max. Guaranteed live draw ${drawDateLong(c.drawAt)} on Instagram.`;
  return {
    title: c.title,
    description,
    openGraph: { title: `${c.headline} — ${gbp(c.ticketPricePence)} a ticket`, description, images: [{ url: `/competitions/${c.slug}/opengraph-image`, width: 1200, height: 630 }] },
  };
}

export default async function CompetitionPage({ params }: Props) {
  const { slug } = await params;
  const c = await load(slug);
  if (!c) notFound();
  const [user, settings] = await Promise.all([getCurrentUser().catch(() => null), settingsCached()]);
  const mine = user ? await prisma.ticket.findMany({ where: { competitionId: c.id, userId: user.id }, orderBy: { number: "asc" }, select: { number: true } }) : [];
  const open = isOpen(c);
  const remaining = c.ticketCap - c.soldCount;
  const spec = (c.specTable as { label: string; value: string }[]) ?? [];
  const faq = (c.faq as { q: string; a: string }[]) ?? [];
  const published = Boolean(c.resultPublishedAt);
  const myChanceNow = mine.length && c.soldCount ? ((mine.length / c.soldCount) * 100).toFixed(1) : null;

  const rows: [string, string][] = [
    ...spec.map((r) => [r.label, r.value] as [string, string]),
    ...(c.cashAlternativePence ? [["Cash alternative", gbp(c.cashAlternativePence, { trim: true })] as [string, string]] : []),
    ["Ticket", gbp(c.ticketPricePence)],
    ["Max tickets", String(c.ticketCap)],
    ["Max per person", String(c.maxPerPerson)],
    ["Closes", drawDateLong(c.closesAt)],
    ["Live draw", `${drawDateLong(c.drawAt)} — Instagram ${SITE.instagramHandle}`],
  ];

  return (
    <>
      {c.status === "DRAFT" && <DraftBanner kind="competition" />}
      <Track event="ViewContent" params={{ content_name: c.title, content_type: "competition", value: c.ticketPricePence / 100, currency: "GBP" }} />
      <section className="wrap pt-4 sm:pt-6">
        <div className="card grain relative isolate grid gap-8 overflow-hidden [&>*]:min-w-0 p-4 sm:p-8 lg:grid-cols-2 lg:gap-12 lg:p-12">
          <div aria-hidden className="glow-gold pointer-events-none absolute -right-40 -top-40 -z-10 h-[520px] w-[520px] opacity-70" />
          <div>
            <Gallery images={c.images} alt={c.prizeName} />
          </div>
          <div className="flex flex-col gap-5">
            <p className="pill self-start ">{open ? "Live now · Guaranteed draw" : published ? "Result published" : "Entries closed"}</p>
            <h1 className="relative text-[clamp(2.1rem,6.5vw,4rem)] leading-[1.02]">{c.headline}</h1>
            {c.cashHeadline && <p className="-mt-1 font-display text-[clamp(2rem,6vw,3.2rem)] leading-none">{c.cashHeadline}</p>}
            {c.tagline && <p className="text-[16px] font-semibold text-fg/85">{c.tagline}</p>}
            <p className="font-display text-[clamp(3.5rem,14vw,6rem)] leading-[0.85]">
              {gbp(c.ticketPricePence)} <span className="text-[0.4em]">A TICKET</span>
            </p>
            {c.valueLine && <p className="-mt-2 text-[14px] font-semibold text-fg/85">{c.valueLine}</p>}

            {published ? (
              <div className="border-2 border-gold p-5 rounded-2xl">
                <p className="eyebrow text-gold">Winner</p>
                <p className="mt-2 font-display text-[44px] leading-none">
                  {c.winnerFirstName}
                  {c.winnerTown ? `, ${c.winnerTown}` : ""}
                </p>
                <p className="mt-2 text-[14px]">Winning ticket #{c.winnerTicket} · Drawn live {drawDateLong(c.drawAt)}</p>
                {c.drawVideoUrl && (
                  <a href={c.drawVideoUrl} target="_blank" rel="noopener" className="btn btn-light mt-4">
                    Watch the draw ↗
                  </a>
                )}
              </div>
            ) : (
              <>
                <SoldBar sold={c.soldCount} cap={c.ticketCap} />
                {mine.length > 0 && (
                  <div className="border border-fg/30 p-4 text-[14px] rounded-xl">
                    <p className="eyebrow mb-1 text-fg/60">Your odds — live from the database</p>
                    <p>
                      You hold <strong>{mine.length}</strong> ticket{mine.length === 1 ? "" : "s"} ({mine.map((t) => `#${t.number}`).join(", ")}).
                      {myChanceNow && (
                        <>
                          {" "}
                          Right now that&apos;s {mine.length} in {c.soldCount} ({myChanceNow}%). At sell-out: {mine.length} in {c.ticketCap} ({((mine.length / c.ticketCap) * 100).toFixed(1)}%).
                        </>
                      )}
                    </p>
                  </div>
                )}
                {open && (
                  <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
                    <Countdown to={c.closesAt.toISOString()} />
                    <p className="text-[13px] text-fg/80">
                      Closes <strong className="text-fg">{drawDateLong(c.closesAt)}</strong>
                    </p>
                  </div>
                )}
                <p className="border-l-4 border-gold pl-3 text-[13px] font-bold uppercase leading-snug tracking-[0.08em]">
                  GUARANTEED DRAW — {drawDateLong(c.drawAt)} — LIVE on Instagram {SITE.instagramHandle} — regardless of how many sell
                </p>
                <TicketSelector slug={c.slug} pricePence={c.ticketPricePence} maxPerPerson={c.maxPerPerson} remaining={remaining} open={open} pctSold={pct(c.soldCount, c.ticketCap)} contentName={c.title} />
                <p className="text-[13px] text-fg/75">
                  Free postal entry: one unenclosed postcard per entry — same draw, same odds.{" "}
                  <Link href="/legal/free-entry" className="underline">
                    Free entry instructions
                  </Link>
                </p>
              </>
            )}
            {!open && !published && (
              <div className="border border-fg/30 p-5 rounded-xl">
                <p className="font-display text-[28px] leading-none">{settings.nextDrawTeaser}</p>
                <p className="mt-2 text-[14px] text-fg/75">Get told the moment the next draw opens.</p>
                <div className="mt-4">
                  <EmailCapture list="COMPETITION" source={`next-draw:${c.slug}`} tone="light" cta="Notify me" />
                </div>
              </div>
            )}
            {c.prizeOptionsText && <p className="text-[14px] leading-relaxed text-fg/80">{c.prizeOptionsText}</p>}
            {c.disclaimer && <p className="text-[12px] text-fg/55">{c.disclaimer}</p>}
          </div>
        </div>
      </section>

      <section className="wrap grid gap-12 py-14 lg:grid-cols-[1.1fr_1fr] lg:py-20">
        <div className="space-y-14">
          <Reveal>
            <h2 className="mb-5 text-big">The prize</h2>
            <table className="table-spec">
              <tbody>
                {rows.map(([k, v]) => (
                  <tr key={k}>
                    <th scope="row">{k}</th>
                    <td>{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Reveal>
          {c.whyCopy && (
            <Reveal>
              <h2 className="mb-4 text-big">Why this {/jacket/i.test(c.title) ? "jacket" : "prize"}</h2>
              <p className="max-w-prose text-[16px] leading-relaxed">{c.whyCopy}</p>
            </Reveal>
          )}
          <Reveal>
            <h2 className="mb-5 text-big">How to enter</h2>
            <ol className="grid gap-px border border-line bg-raised sm:grid-cols-3 rounded-2xl">
              {[
                ["01", "Choose tickets", `${gbp(c.ticketPricePence)} each, max ${c.maxPerPerson} per person.`],
                ["02", "Answer the question", "One multiple-choice skill question before you pay. Wrong answer — no payment, no entry."],
                ["03", "Watch it live", `Drawn live on Instagram ${SITE.instagramHandle}, ${drawDateLong(c.drawAt)}.`],
              ].map(([n, t, d]) => (
                <li key={n} className="bg-surface p-5">
                  <p className="font-display text-[44px] leading-none text-outline">{n}</p>
                  <p className="mt-3 font-display text-[22px]">{t}</p>
                  <p className="mt-2 text-[14px] text-muted">{d}</p>
                </li>
              ))}
            </ol>
          </Reveal>
          <Reveal className="border border-line bg-raised p-6 rounded-2xl">
            <h2 className="text-[32px]">Free postal entry</h2>
            <p className="mt-3 text-[15px] leading-relaxed">
              Send one unenclosed postcard per entry to <strong>{settings.postalAddress}</strong> with your full name, postal address, email, phone number, the competition name and your answer to the skill question.
              You need a Velq account registered with the same email, and it must arrive before the competition closes. Same draw, same odds, one ticket per postcard.
            </p>
            <Link href="/legal/free-entry" className="btn mt-5">Full free entry instructions</Link>
          </Reveal>
          {faq.length > 0 && (
            <Reveal>
              <h2 className="mb-5 text-big">FAQ</h2>
              <div className="divide-y divide-line border-y border-line">
                {faq.map((f) => (
                  <details key={f.q} className="group py-4">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16px] font-semibold">
                      {f.q}
                      <span aria-hidden className="text-2xl transition-transform group-open:rotate-45">+</span>
                    </summary>
                    <p className="mt-3 text-[15px] leading-relaxed text-muted">{f.a}</p>
                  </details>
                ))}
              </div>
            </Reveal>
          )}
        </div>
        <aside className="space-y-8">
          {c.valueScreenshot && (
            <Reveal>
              <div id="stockx" className="scroll-mt-28">
                <p className="eyebrow mb-3 text-muted">StockX — live check</p>
                <div className="relative aspect-[4/3] border border-line bg-surface rounded-2xl">
                  <Image src={c.valueScreenshot} alt="StockX listing screenshot for this jacket" fill sizes="(max-width: 1024px) 100vw, 40vw" className="object-contain" />
                </div>
                {c.valueLine && <p className="mt-3 text-[14px] font-semibold">{c.valueLine}</p>}
              </div>
            </Reveal>
          )}
          <Reveal>
            <div className="border border-line p-6 rounded-2xl">
              <h2 className="text-[32px]">Terms in brief</h2>
              <ul className="mt-4 list-disc space-y-2 pl-5 text-[14px] leading-relaxed">
                <li>Prize competition — skill question and free postal entry route apply. 18+ UK residents only. Employees and their households can&apos;t enter.</li>
                <li>Fixed close: {drawDateLong(c.closesAt)}. No extensions, no rollovers. Draw happens on the stated date regardless of tickets sold.</li>
                <li>Draw: live on Instagram {SITE.instagramHandle}, verifiable random number generator over allocated ticket numbers, filmed and saved.</li>
                <li>Winner contacted within 48 hours; 14 days to claim and confirm size or the {gbp(c.cashAlternativePence, { trim: true })} cash alternative. Unclaimed → redraw.</li>
                <li>No prize or cash is released until the winner passes ID verification (photo ID, proof of address, payment-account ownership).</li>
                <li>Tracked delivery within 28 days of claim. Sizes we don&apos;t hold are ordered from our supplier on claim.</li>
                <li>Entries are non-refundable unless we cancel. Credit-card entries capped at £250 a month. Set your own spend limit in your account.</li>
              </ul>
              <Link href="/legal/terms" className="btn btn-ghost mt-5 w-full">Read the full terms</Link>
            </div>
          </Reveal>
        </aside>
      </section>
      {faq.length > 0 && (
        <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }} />
      )}
    </>
  );
}
