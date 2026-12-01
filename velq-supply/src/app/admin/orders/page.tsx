import Link from "next/link";
import type { OrderKind, OrderStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { AdminTitle, Card, Flash, one, SearchBar, Select, StatusBadge, Table, type SP } from "@/components/admin/ui";
import { dateTime, gbp } from "@/lib/format";

export default async function OrdersAdmin({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = one(sp.q).trim().replace(/^#/, "");
  const kind = one(sp.kind);
  const status = one(sp.status);
  const where: Prisma.OrderWhereInput = {
    ...(kind ? { kind: kind as OrderKind } : {}),
    ...(status ? { status: status as OrderStatus } : { status: { not: "CANCELLED" } }),
    ...(q ? { OR: [...(/^\d+$/.test(q) ? [{ number: parseInt(q, 10) }] : []), { email: { contains: q, mode: "insensitive" as const } }] } : {}),
  };
  const orders = await prisma.order.findMany({ where, orderBy: { createdAt: "desc" }, take: 200, include: { competition: { select: { title: true } }, items: true } });
  return (
    <>
      <AdminTitle title="Orders" />
      <Flash sp={sp} />
      <Card>
        <SearchBar action="/admin/orders" params={{ q }} placeholder="Order number or email">
          <Select label="Type" name="kind" defaultValue={kind} options={[["", "All"], ["SHOP", "Shop"], ["TICKETS", "Tickets"]]} wrapClass="w-32" />
          <Select label="Status" name="status" defaultValue={status} options={[["", "All (not cancelled)"], "PENDING", "PAID", "DISPATCHED", "REFUNDED", "CANCELLED"]} wrapClass="w-44" />
        </SearchBar>
        <Table head={["#", "Type", "What", "Status", "Email", "Total", "Created"]} empty="No orders match.">
          {orders.map((o) => (
            <tr key={o.id}>
              <td><Link className="font-semibold underline" href={`/admin/orders/${o.id}`}>{o.number}</Link></td>
              <td>{o.kind === "SHOP" ? "Shop" : "Tickets"}</td>
              <td className="text-[12px]">{o.kind === "TICKETS" ? `${o.ticketQty} × ${o.competition?.title}` : o.items.map((i) => `${i.productName}${i.size ? ` (${i.size})` : ""}`).join(", ")}</td>
              <td><StatusBadge status={o.status} /></td>
              <td className="break-all">{o.email || "—"}</td>
              <td>{gbp(o.totalPence)}</td>
              <td className="whitespace-nowrap">{dateTime(o.createdAt)}</td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
