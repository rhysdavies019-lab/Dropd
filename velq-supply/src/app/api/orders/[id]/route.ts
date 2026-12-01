import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Polled by the success page while the webhook does its work. Ticket orders only show to their owner. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: { tickets: { orderBy: { number: "asc" }, select: { number: true } }, competition: true, items: true },
  });
  if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (order.kind === "TICKETS") {
    const user = await getCurrentUser();
    if (!user || user.id !== order.userId) return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const c = order.competition;
  return NextResponse.json({
    kind: order.kind,
    status: order.status,
    number: order.number,
    totalPence: order.totalPence,
    refundReason: order.refundReason,
    tickets: order.tickets.map((t) => t.number),
    competition: c ? { title: c.title, slug: c.slug, soldCount: c.soldCount, ticketCap: c.ticketCap, drawAt: c.drawAt.toISOString() } : null,
    items: order.items.map((i) => ({ name: i.productName, size: i.size, qty: i.quantity, pricePence: i.unitPricePence })),
  });
}
