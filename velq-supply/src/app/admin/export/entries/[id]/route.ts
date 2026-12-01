import { prisma } from "@/lib/db";
import { adminOr403, csvResponse, forbidden } from "@/lib/admin/csv-response";
import { toCsv } from "@/lib/admin/util";

export const dynamic = "force-dynamic";

/** Every allocated ticket — the list exported before the live draw. ?draw=1 logs it as the official pre-draw export. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await adminOr403();
  if (!admin) return forbidden();
  const { id } = await params;
  const c = await prisma.competition.findUnique({ where: { id } });
  if (!c) return new Response("Not found", { status: 404 });
  const tickets = await prisma.ticket.findMany({ where: { competitionId: id }, include: { user: true }, orderBy: { number: "asc" } });
  if (new URL(req.url).searchParams.get("draw") === "1") {
    await prisma.drawLog.create({ data: { competitionId: id, action: "export", actor: admin.email, details: { tickets: tickets.length, soldCount: c.soldCount } } });
  }
  const rows = [["ticket_number", "first_name", "last_name", "email", "source", "allocated_at"], ...tickets.map((t) => [t.number, t.user.firstName, t.user.lastName, t.user.email, t.source, t.createdAt])];
  return csvResponse(`${c.slug}-entries-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(rows));
}
