import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { heroCompetition, liveGiveaway, settingsCached } from "@/lib/data";
import { drawDateLong, gbp, ukDateKey } from "@/lib/format";
import { SITE } from "@/lib/site";
import { liveWindow } from "./phase";
import { Countdown } from "@/components/comp/Countdown";
import { EmailCapture } from "@/components/EmailCapture";
import { Reveal } from "@/components/motion/Reveal";
import { GiantWordmark } from "@/components/motion/GiantWordmark";
import { CheckInButton, EntryWallToggle } from "@/components/content/LiveForms";
import { InstagramCta } from "@/components/content/InstagramCta";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Live draw",
  description: "Velq Supply's live draw night — countdown, entry wall, the Instagram Live link and the published result.",
};

async function entryWall(competitionId: string | undefined) {
  if (!competitionId) return [];
  const users = await prisma.user.findMany({
    where: { entryWallOptIn: true, blocked: false, tickets: { some: { competitionId } } },
    select: { firstName: true },
    orderBy: { createdAt: "asc" },
    take: 500,
  });
  const seen = new Set<string>();
  const names: string[] = [];
  for (const u of users) {
    const n = (u.firstName ?? "").trim().split(/\s+/)[0];
    if (!n) continue;
    const key = n.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    names.push(n.charAt(0).toUpperCase() + n.slice(1));
  }
  return names;
}

export default async function LivePage() {
  const [settings, hero, giveaway, user] = await Promise.all([settingsCached(), heroCompetition(), liveGiveaway(), getCurrentUser().catch(() => null)]);
  const win = liveWindow(settings.liveDrawAt);
  const resultsPublished = Boolean(hero?.resultPublishedAt);
  const phase = win.phase === "live" && resultsPublished ? "after" : win.phase;

  const [names, checkedIn, holdsTicket] = await Promise.all([
    entryWall(hero?.id),
    user ? prisma.liveCheckIn.findUnique({ where: { userId_drawDate: { userId: user.id, drawDate: ukDateKey(settings.liveDrawAt) } } }) : null,
    user && hero ? prisma.ticket.count({ where: { userId: user.id, competitionId: hero.id } }) : 0,
  ]);

  const results = [
    hero?.resultPublishedAt ? { key: "c", label: "Competition", prize: hero.prizeName, first: hero.winnerFirstName, town: hero.winnerTown, ticket: hero.winnerTicket, video: hero.drawVideoUrl, image: hero.images[0] } : null,
    giveaway?.resultPublishedAt ? { key: "g", label: "Free giveaway", prize: giveaway.prizeName, first: giveaway.winnerFirstName, town: giveaway.winnerTown, ticket: null, video: giveaway.drawVideoUrl, image: giveaway.images[0] } : null,
  ].filter(Boolean) as { key: string; label: string; prize: string; first: string | null; town: string | null; ticket: number | null; video: string | null; image?: string }[];

  return (
    <>
      <section className="grain relative overflow-hidden bg-raised text-fg">
        <GiantWordmark tone="light" className="top-1/2 -translate-y-1/2" />
        <div className="wrap relative z-10 py-14 sm:py-20">
          <p className="pill mb-4 ">
            {phase === "before" ? "Draw night" : phase === "live" ? "Live now" : "Results"}
          </p>
          <h1 className="text-huge">{phase === "before" ? "Live draw" : phase === "live" ? "We're live" : "The results"}</h1>
          <p className="mt-4 text-[16px] text-fg/80">
            {drawDateLong(settings.liveDrawAt)} — live on Instagram {SITE.instagramHandle}.
          </p>

          {phase === "before" && (
            <div className="mt-8 flex flex-col gap-6 sm:flex-row sm:items-end">
              <Countdown to={settings.liveDrawAt.toISOString()} label="Live in" endedLabel="Starting" />
              <a href={settings.liveInstagramUrl} target="_blank" rel="noopener" className="btn btn-light">Follow {SITE.instagramHandle} ↗</a>
            </div>
          )}

          {phase === "live" && (
            <div className="mt-8 space-y-5">
              <a href={settings.liveInstagramUrl} target="_blank" rel="noopener" className="btn btn-light min-h-[64px] w-full text-[16px] sm:w-auto sm:px-10">
                Watch the Instagram Live ↗
              </a>
              {user ? (
                <CheckInButton checkedIn={Boolean(checkedIn)} />
              ) : (
                <p className="text-[14px] text-fg/80">
                  <Link href="/login?next=/live" className="font-semibold text-fg underline">Log in</Link> to check in and earn the Live Draw Attendee badge.
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      {phase !== "after" && (
        <section className="bg-surface py-12 sm:py-16" aria-labelledby="drawing">
          <div className="wrap">
            <Reveal>
              <p className="eyebrow mb-3 text-muted">On the night</p>
              <h2 id="drawing" className="text-big">What&apos;s being drawn</h2>
            </Reveal>
            <div className="mt-8 grid gap-4 md:grid-cols-2">
              {hero && (
                <Reveal>
                  <Link href={`/competitions/${hero.slug}`} className="grid h-full grid-cols-[110px_1fr] gap-4 border border-line p-4 sm:grid-cols-[150px_1fr] rounded-2xl">
                    <div className="relative aspect-[4/5] bg-raised">{hero.images[0] && <Image src={hero.images[0]} alt={hero.prizeName} fill sizes="150px" className="object-cover" />}</div>
                    <div>
                      <p className="eyebrow text-muted">Competition · {gbp(hero.ticketPricePence)} a ticket</p>
                      <p className="mt-2 font-display text-[26px] leading-none">{hero.title}</p>
                      <p className="mt-2 text-[13px]">{hero.soldCount} / {hero.ticketCap} sold{hero.cashAlternativePence ? ` · or ${gbp(hero.cashAlternativePence, { trim: true })} cash` : ""}</p>
                    </div>
                  </Link>
                </Reveal>
              )}
              {giveaway && (
                <Reveal delay={0.08}>
                  <Link href={`/giveaway/${giveaway.slug}`} className="grid h-full grid-cols-[110px_1fr] gap-4 border border-line bg-raised p-4 sm:grid-cols-[150px_1fr] rounded-2xl">
                    <div className="relative aspect-square bg-surface">{giveaway.images[0] && <Image src={giveaway.images[0]} alt={giveaway.prizeName} fill sizes="150px" className="object-cover" />}</div>
                    <div>
                      <p className="eyebrow text-muted">Free giveaway · no purchase needed</p>
                      <p className="mt-2 font-display text-[26px] leading-none">{giveaway.title}</p>
                      <p className="mt-2 text-[13px]">Drawn in the same live.</p>
                    </div>
                  </Link>
                </Reveal>
              )}
            </div>
          </div>
        </section>
      )}

      {phase !== "after" && (
        <section className="border-y border-line bg-raised py-12 sm:py-16" aria-labelledby="wall">
          <div className="wrap">
            <Reveal>
              <p className="eyebrow mb-3 text-muted">Entry wall · opt-in</p>
              <h2 id="wall" className="text-big">In the draw</h2>
            </Reveal>
            {names.length ? (
              <Reveal className="mt-6 flex flex-wrap gap-2">
                {names.map((n) => (
                  <span key={n} className="border border-line bg-surface px-3 py-1.5 font-display text-[22px] leading-none rounded-2xl">{n}</span>
                ))}
              </Reveal>
            ) : (
              <p className="mt-6 text-[15px] text-muted">No names yet. Entrants can add their first name below.</p>
            )}
            <div className="mt-6">
              {user ? (
                holdsTicket ? <EntryWallToggle optedIn={user.entryWallOptIn} /> : <p className="text-[13px] text-muted">Hold a ticket in the draw to add your first name.</p>
              ) : (
                <p className="text-[13px] text-muted">
                  Entered? <Link href="/login?next=/live" className="font-semibold text-fg underline">Log in</Link> to add your first name.
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {phase === "after" && (
        <section className="bg-surface py-12 sm:py-16" aria-labelledby="results">
          <div className="wrap">
            <h2 id="results" className="sr-only">Results</h2>
            {results.length ? (
              <div className="grid gap-4 md:grid-cols-2">
                {results.map((r) => (
                  <Reveal key={r.key}>
                    <article className="h-full border border-line rounded-2xl">
                      {r.image && (
                        <div className="relative aspect-[16/10] border-b border-line">
                          <Image src={r.image} alt={r.prize} fill sizes="50vw" className="object-cover" />
                        </div>
                      )}
                      <div className="p-5">
                        <p className="eyebrow text-muted">{r.label} winner</p>
                        <p className="mt-2 font-display text-[40px] leading-none">{r.first}{r.town ? `, ${r.town}` : ""}</p>
                        <p className="mt-2 text-[14px] font-semibold">{r.prize}</p>
                        {r.ticket && <p className="mt-1 text-[13px] text-muted">Winning ticket #{r.ticket}</p>}
                        {r.video && <a href={r.video} target="_blank" rel="noopener" className="eyebrow mt-4 inline-block border-b border-line">Watch the draw ↗</a>}
                      </div>
                    </article>
                  </Reveal>
                ))}
              </div>
            ) : (
              <Reveal className="border border-line p-8 rounded-2xl">
                <p className="font-display text-[34px] leading-none">Results being confirmed</p>
                <p className="mt-3 text-[15px] text-muted">The result appears here as soon as it&apos;s published. Watch the draw back on Instagram.</p>
              </Reveal>
            )}
            <Reveal className="mt-8 border border-line bg-raised p-6 text-fg sm:p-8 rounded-2xl">
              <p className="eyebrow text-fg/60">Coming back</p>
              <p className="mt-2 font-display text-[clamp(1.8rem,5vw,3rem)] leading-none">{settings.nextDrawTeaser}</p>
              <div className="mt-5"><EmailCapture list="COMPETITION" source="live-next-draw" tone="light" cta="Notify me" /></div>
            </Reveal>
          </div>
        </section>
      )}

      {phase === "before" && (
        <section className="bg-navy py-12 text-fg sm:py-16" aria-labelledby="notify">
          <div className="wrap grid items-end gap-8 lg:grid-cols-2">
            <Reveal>
              <p className="eyebrow mb-3 text-fg/60">Reminder</p>
              <h2 id="notify" className="text-big">Don&apos;t miss the draw</h2>
              <p className="mt-3 text-[15px] text-fg/80">We&apos;ll email you before we go live.</p>
            </Reveal>
            <Reveal delay={0.08}>
              <EmailCapture list="COMPETITION" source="live-notify" tone="light" cta="Notify me" />
            </Reveal>
          </div>
        </section>
      )}
      <InstagramCta title={`Watch live — ${SITE.instagramHandle}`} line="Every draw is filmed live and saved. Results go up here the same night." tone="cream" />
    </>
  );
}
