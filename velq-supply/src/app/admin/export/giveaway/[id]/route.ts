import { prisma } from "@/lib/db";
import { adminOr403, csvResponse, forbidden } from "@/lib/admin/csv-response";
import { toCsv } from "@/lib/admin/util";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await adminOr403();
  if (!admin) return forbidden();
  const { id } = await params;
  const g = await prisma.giveaway.findUnique({ where: { id } });
  if (!g) return new Response("Not found", { status: 404 });
  const entries = await prisma.giveawayEntry.findMany({ where: { giveawayId: id }, orderBy: { createdAt: "asc" } });
  await prisma.drawLog.create({ data: { giveawayId: id, action: "export", actor: admin.email, details: { entries: entries.length } } });
  const rows = [
    ["entry_no", "name", "email", "instagram", "size", "marketing_opt_in", "disqualified", "entered_at"],
    ...entries.map((e, i) => [i + 1, e.name, e.email, `@${e.instagramHandle}`, e.size, e.marketingOptIn ? "yes" : "no", e.disqualified ? "yes" : "no", e.createdAt]),
  ];
  return csvResponse(`${g.slug}-entries-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(rows));
}
