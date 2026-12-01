import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { Reveal, RevealGroup } from "@/components/motion/Reveal";
import { WinnerCard } from "@/components/content/WinnerCard";
import { InstagramCta } from "@/components/content/InstagramCta";
import { heroCompetition, publishedWinners } from "@/lib/data";
import { drawDateLong } from "@/lib/format";
import Link from "next/link";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Winners",
  description: "Every Velq Supply winner — first name, town, prize, ticket number and the live draw video. Real results only.",
};

export default async function WinnersPage() {
  const [winners, hero] = await Promise.all([publishedWinners(100), heroCompetition()]);
  const nextDraw = hero && hero.status !== "DRAWN" ? hero.drawAt : null;
  return (
    <>
      <PageHeader eyebrow="Winners wall" title="Winners" intro="Every winner is drawn live on Instagram. First name and town only — and a link to the video so you can watch it happen." />
      <section className="bg-raised py-12 sm:py-16">
        <div className="wrap">
          {winners.length ? (
            <RevealGroup className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {winners.map((w) => (
                <WinnerCard key={`${w.kind}-${w.id}`} w={w} />
              ))}
            </RevealGroup>
          ) : (
            <Reveal className="border border-line bg-surface p-8 sm:p-12 rounded-2xl">
              <p className="font-display text-[clamp(2.2rem,7vw,4.5rem)] leading-[0.92]">FIRST DRAW — {nextDraw ? drawDateLong(nextDraw).toUpperCase() : "COMING SOON"}.</p>
              <p className="mt-4 text-[18px]">The first name on this wall could be yours.</p>
              <div className="mt-6 flex flex-wrap gap-2">
                {hero && hero.status === "LIVE" && <Link href={`/competitions/${hero.slug}`} className="btn">Enter the draw</Link>}
                <Link href="/live" className="btn btn-ghost">Live draw page</Link>
              </div>
            </Reveal>
          )}
          {winners.length > 0 && nextDraw && (
            <Reveal className="mt-8 border border-line bg-surface p-6 rounded-2xl">
              <p className="font-display text-[28px] leading-none">Next draw: {drawDateLong(nextDraw)}</p>
            </Reveal>
          )}
        </div>
      </section>
      <InstagramCta title="Watch every draw live" line="Every draw is filmed live on Instagram and saved, so anyone can watch it back." />
    </>
  );
}
