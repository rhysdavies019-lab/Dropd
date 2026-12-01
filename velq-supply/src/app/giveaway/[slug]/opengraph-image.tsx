import { prisma } from "@/lib/db";
import { ogCard, ogSize } from "@/lib/og";
import { drawDateShort } from "@/lib/format";

export const runtime = "nodejs";
export const size = ogSize;
export const contentType = "image/png";
export const alt = "Velq Supply free giveaway";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const g = await prisma.giveaway.findUnique({ where: { slug: (await params).slug } });
  if (!g) return ogCard({ eyebrow: "FREE GIVEAWAY", title: "Velq Supply", tone: "cream" });
  return ogCard({ eyebrow: "FREE ENTRY", title: g.headline, sub: "No purchase needed", banner: `Live draw — ${drawDateShort(g.drawAt)}`, tone: "cream" });
}
