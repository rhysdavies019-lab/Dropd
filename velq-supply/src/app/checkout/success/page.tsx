import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { SuccessView } from "@/components/comp/SuccessView";
import { PackReveal } from "@/components/comp/PackReveal";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Confirmed", robots: { index: false } };

export default async function SuccessPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  let body: React.ReactNode = (
    <div>
      <p className="font-display text-[40px]">Nothing to show</p>
      <Link href="/" className="btn btn-light mt-6">Back to Velq</Link>
    </div>
  );
  if (sp.order) body = <SuccessView orderId={sp.order} />;
  else if (sp.reward) {
    const user = await getCurrentUser();
    const c = await prisma.competition.findUnique({ where: { slug: sp.reward } });
    const n = Number(sp.n);
    const owns = user && c && (await prisma.ticket.findFirst({ where: { competitionId: c.id, userId: user.id, number: n } }));
    if (owns && c) {
      body = (
        <div className="space-y-8">
          <div>
            <p className="eyebrow text-paper/60">Free entry confirmed</p>
            <h1 className="mt-2 text-[clamp(2.6rem,9vw,5rem)] leading-[0.9]">You&apos;re in the draw</h1>
          </div>
          <PackReveal numbers={[n]} title={c.title} />
          <Link href="/my-tickets" className="btn btn-light">My tickets</Link>
        </div>
      );
    }
  }
  return (
    <section className="grain relative min-h-[70svh] bg-ink text-paper">
      <div className="wrap max-w-3xl py-12 sm:py-16">{body}</div>
    </section>
  );
}
