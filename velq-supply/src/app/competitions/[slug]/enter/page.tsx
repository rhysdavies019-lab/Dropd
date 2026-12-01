import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { isOpen } from "@/lib/entries";
import { drawDateLong, gbp } from "@/lib/format";
import { DetailsForm, QuestionForm } from "@/components/comp/EntryForms";
import { getSettings } from "@/lib/settings";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Enter", robots: { index: false } };

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | undefined>> };

export default async function EnterPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const qty = Math.max(1, parseInt(sp.qty || "1", 10) || 1);
  const user = await requireUser(`/competitions/${slug}/enter?qty=${qty}`);
  const c = await prisma.competition.findUnique({ where: { slug } });
  if (!c || c.status === "DRAFT" || c.status === "ARCHIVED") notFound();
  const settings = await getSettings();

  const shell = (step: string, title: string, children: React.ReactNode) => (
    <section className="bg-surface">
      <div className="wrap max-w-2xl py-10 sm:py-14">
        <Link href={`/competitions/${slug}`} className="eyebrow text-muted">← {c.title}</Link>
        <p className="eyebrow mt-6 text-muted">{step}</p>
        <h1 className="mt-2 text-[clamp(2.4rem,8vw,4rem)] leading-[0.9]">{title}</h1>
        <div className="mt-8">{children}</div>
      </div>
    </section>
  );

  if (sp.wrong) {
    const hours = settings.skillRetryCooldownHours;
    return shell("Skill question", "Not quite", (
      <div className="space-y-5">
        <p className="text-[16px] leading-relaxed">That answer wasn&apos;t right, so you haven&apos;t been entered and you haven&apos;t been charged.</p>
        <p className="text-[15px] text-muted">You can try again in {hours} hour{hours === 1 ? "" : "s"}. In the meantime, the free giveaway is open to everyone.</p>
        <div className="flex flex-wrap gap-2">
          <Link href={`/competitions/${slug}`} className="btn">Back to the competition</Link>
          <Link href="/giveaway/free-yeezy-slides" className="btn btn-ghost">Free giveaway</Link>
        </div>
      </div>
    ));
  }

  if (!isOpen(c)) {
    return shell("Entries closed", "This competition is closed", (
      <p className="text-[16px]">The draw is {drawDateLong(c.drawAt)} on Instagram {SITE.instagramHandle}. <Link href={`/competitions/${slug}`} className="underline">See the competition</Link>.</p>
    ));
  }

  if (sp.attempt) {
    const attempt = await prisma.skillAttempt.findUnique({ where: { id: sp.attempt } });
    if (!attempt || attempt.userId !== user.id || attempt.competitionId !== c.id || attempt.answeredAt) {
      return shell("Skill question", "Start again", (
        <Link href={`/competitions/${slug}/enter?qty=${qty}`} className="btn">Start a new entry</Link>
      ));
    }
    return shell("Step 2 of 3 — skill question", "Answer to enter", (
      <QuestionForm slug={slug} attemptId={attempt.id} qty={qty} mode={sp.mode === "free" ? "free" : "paid"} credit={sp.credit === "1"} question={attempt.question} options={attempt.options} pricePence={c.ticketPricePence} />
    ));
  }

  const mine = await prisma.ticket.count({ where: { competitionId: c.id, userId: user.id } });
  const max = Math.max(0, Math.min(c.maxPerPerson - mine, c.ticketCap - c.soldCount));
  if (max === 0) {
    return shell("Entry limit", mine >= c.maxPerPerson ? "You've hit the max" : "Sold out", (
      <p className="text-[16px]">{mine >= c.maxPerPerson ? `You hold ${mine} tickets — the max is ${c.maxPerPerson} per person.` : "Every ticket has gone."} <Link href="/my-tickets" className="underline">View my tickets</Link></p>
    ));
  }
  return shell("Step 1 of 3 — your details", `${c.headline}`, (
    <>
      <p className="-mt-4 mb-6 text-[14px] text-muted">
        {gbp(c.ticketPricePence)} a ticket · Live draw {drawDateLong(c.drawAt)} · Prefer not to pay? <Link href="/legal/free-entry" className="underline">Enter free by post</Link>
      </p>
      <DetailsForm
        slug={slug}
        qty={qty}
        max={max}
        pricePence={c.ticketPricePence}
        freeEntries={user.freeEntryCredits}
        creditPence={user.siteCreditPence}
        defaults={{ firstName: user.firstName ?? "", lastName: user.lastName ?? "", phone: user.phone ?? "", dob: user.dob ? user.dob.toISOString().slice(0, 10) : "", town: user.town ?? "" }}
      />
    </>
  ));
}
