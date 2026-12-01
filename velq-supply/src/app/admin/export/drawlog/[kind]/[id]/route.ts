import { prisma } from "@/lib/db";
import { adminOr403, csvResponse, forbidden } from "@/lib/admin/csv-response";
import { toCsv } from "@/lib/admin/util";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  if (!(await adminOr403())) return forbidden();
  const { kind, id } = await params;
  const where = kind === "giveaway" ? { giveawayId: id } : { competitionId: id };
  const logs = await prisma.drawLog.findMany({ where, orderBy: { createdAt: "asc" } });
  const rows = [["time", "action", "actor", "details"], ...logs.map((l) => [l.createdAt, l.action, l.actor, JSON.stringify(l.details)])];
  return csvResponse(`draw-log-${kind}-${id}.csv`, toCsv(rows));
}
