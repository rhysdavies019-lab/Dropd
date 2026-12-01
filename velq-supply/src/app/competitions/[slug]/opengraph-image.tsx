import { prisma } from "@/lib/db";
import { ogCard, ogSize } from "@/lib/og";
import { drawDateShort, gbp } from "@/lib/format";

export const runtime = "nodejs";
export const size = ogSize;
export const contentType = "image/png";
export const alt = "Velq Supply competition";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const c = await prisma.competition.findUnique({ where: { slug: (await params).slug } });
  if (!c) return ogCard({ eyebrow: "COMPETITIONS", title: "Velq Supply" });
  return ogCard({
    eyebrow: `${gbp(c.ticketPricePence)} A TICKET`,
    title: c.headline,
    sub: c.cashHeadline ?? undefined,
    banner: `Guaranteed live draw — ${drawDateShort(c.drawAt)} — Instagram @velqsupplyuk`,
  });
}
