import type { EmailList } from "@prisma/client";
import { prisma } from "@/lib/db";
import { adminOr403, csvResponse, forbidden } from "@/lib/admin/csv-response";
import { toCsv } from "@/lib/admin/util";

export const dynamic = "force-dynamic";
const LISTS = ["COMPETITION", "GIVEAWAY", "SHOP", "DROP_LIST"];

/** One list per export — lists are never merged. */
export async function GET(_req: Request, { params }: { params: Promise<{ list: string }> }) {
  if (!(await adminOr403())) return forbidden();
  const { list } = await params;
  if (!LISTS.includes(list)) return new Response("Unknown list", { status: 404 });
  const subs = await prisma.emailSubscriber.findMany({ where: { list: list as EmailList }, orderBy: { createdAt: "asc" } });
  return csvResponse(`velq-${list.toLowerCase()}-list.csv`, toCsv([["email", "source", "consent_at"], ...subs.map((s) => [s.email, s.source, s.consentAt])]));
}
