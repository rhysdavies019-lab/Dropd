import type { Metadata } from "next";
import Link from "next/link";
import { LegalShell } from "@/components/content/LegalShell";
import { prisma } from "@/lib/db";
import { settingsCached } from "@/lib/data";
import { drawDateLong } from "@/lib/format";

// ADMIN-ONLY NOTE (never shown publicly): free entry wording must be checked by a lawyer before the first paid entry is taken.

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Free postal entry",
  description: "Enter any Velq Supply prize competition free by post. Same draw, same odds as a paid ticket. Full postcard instructions.",
};

export default async function FreeEntryPage() {
  const [s, comps] = await Promise.all([
    settingsCached(),
    prisma.competition.findMany({ where: { status: "LIVE" }, orderBy: { closesAt: "asc" } }),
  ]);
  const addressLines = s.postalAddress.split(/,\s*/);
  return (
    <LegalShell eyebrow="No purchase necessary" title="Free postal entry" current="/legal/free-entry" updated={s.updatedAt} intro="You can enter every paid competition for free by post. Same draw. Same odds. One ticket per postcard.">
      <div className="mb-10 border border-line rounded-2xl">
        <div className="bg-raised p-5 text-fg sm:p-6">
          <p className="eyebrow text-fg/60">Send your postcard to</p>
          <address className="mt-3 font-display text-[clamp(1.6rem,6vw,2.4rem)] not-italic leading-[1.05]">
            {addressLines.map((l) => (
              <span key={l} className="block">{l}</span>
            ))}
          </address>
        </div>
        <div className="p-5 sm:p-6">
          <p className="eyebrow mb-3">Write on the postcard</p>
          <ol className="grid !list-none gap-2 !space-y-0 !pl-0 text-[15px] font-semibold sm:grid-cols-2">
            {["Your full name", "Your postal address", "Your email (same as your Velq account)", "Your phone number", "The competition name", "Your answer to the skill question"].map((t, i) => (
              <li key={t} className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center bg-raised font-display text-[15px] text-fg">{i + 1}</span>
                <span className="pt-0.5">{t}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <h2 className="!mt-0">The rules</h2>
      <ul>
        <li><strong>One unenclosed postcard per entry.</strong> No envelopes. Each valid postcard gets one ticket.</li>
        <li><strong>You need a Velq account</strong> registered with the same email you write on the postcard. <Link href="/register">Create one free</Link>. Your account must show you are 18 or over.</li>
        <li><strong>It must arrive before the competition closes.</strong> Postcards that arrive after the close are not entered. Send it with plenty of time.</li>
        <li><strong>Same pool, same draw, same odds.</strong> Your ticket number comes from the same pool as paid tickets.</li>
        <li><strong>Counts towards the per-person maximum</strong> for that competition, together with any paid tickets.</li>
        <li><strong>Your answer must be correct.</strong> Postcards with a wrong answer or missing details are not entered.</li>
        <li>We log every postcard we receive and email you your ticket number once it&apos;s allocated. It will also show in My Tickets.</li>
      </ul>
      {s.postalInstructions && <p>{s.postalInstructions}</p>}

      <h2>Open competitions</h2>
      {comps.length ? (
        comps.map((c) => (
          <section key={c.id} className="mb-6 border border-line p-5 rounded-2xl">
            <p className="eyebrow text-muted">Competition name to write</p>
            <p className="mt-1 font-display text-[28px] leading-none">{c.title}</p>
            <p className="mt-3 text-[14px]">Postcards must arrive before <strong>{drawDateLong(c.closesAt)}</strong>. Live draw {drawDateLong(c.drawAt)}.</p>
            <p className="eyebrow mt-5 text-muted">Skill question</p>
            <p className="mt-1 text-[17px] font-semibold">{c.skillQuestion}</p>
            <ul className="mt-3 grid !list-none gap-1.5 !space-y-0 !pl-0 sm:grid-cols-2">
              {c.skillOptions.map((o) => (
                <li key={o} className="border border-line px-3 py-2 text-[14px] rounded-xl">{o}</li>
              ))}
            </ul>
            <p className="mt-3 text-[13px] text-muted">Write your chosen answer on the postcard.</p>
          </section>
        ))
      ) : (
        <p>No competitions are open right now. Follow us on Instagram for the next one.</p>
      )}
      <p>
        Full rules: <Link href="/legal/terms">competition terms</Link>.
      </p>
    </LegalShell>
  );
}
