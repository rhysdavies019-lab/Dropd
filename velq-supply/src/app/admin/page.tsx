import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { AdminTitle, Card, Stat, StatusBadge, Table } from "@/components/admin/ui";
import { dateTime, gbp, pct, ukDateKey, fromUkInput } from "@/lib/format";

export default async function AdminDashboard() {
  await requireAdmin();
  const todayStart = fromUkInput(`${ukDateKey(new Date())}T00:00`);
  const [ticketsSold, ticketRevenue, shopRevenue, comps, ticketsToday, giveawayToday, giveawayEntries, ordersPaid, ordersToDispatch, newLeads, recentOrders] = await Promise.all([
    prisma.ticket.count(),
    prisma.order.aggregate({ _sum: { totalPence: true }, where: { kind: "TICKETS", status: "PAID" } }),
    prisma.order.aggregate({ _sum: { totalPence: true }, where: { kind: "SHOP", status: { in: ["PAID", "DISPATCHED"] } } }),
    prisma.competition.findMany({ where: { status: { in: ["LIVE", "CLOSED"] } }, orderBy: { drawAt: "asc" } }),
    prisma.ticket.count({ where: { createdAt: { gte: todayStart } } }),
    prisma.giveawayEntry.count({ where: { createdAt: { gte: todayStart } } }),
    prisma.giveawayEntry.count(),
    prisma.order.count({ where: { status: { in: ["PAID", "DISPATCHED"] } } }),
    prisma.order.count({ where: { kind: "SHOP", status: "PAID" } }),
    prisma.lead.count({ where: { status: "NEW" } }),
    prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { competition: { select: { title: true } } } }),
  ]);
  const ticketPence = ticketRevenue._sum.totalPence ?? 0;
  const shopPence = shopRevenue._sum.totalPence ?? 0;
  return (
    <>
      <AdminTitle title="Dashboard" />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Tickets sold" value={ticketsSold} sub={`${ticketsToday} today`} />
        <Stat label="Revenue" value={gbp(ticketPence + shopPence)} sub={`Tickets ${gbp(ticketPence)} · Shop ${gbp(shopPence)}`} />
        <Stat label="Entries today" value={ticketsToday + giveawayToday} sub={`${ticketsToday} tickets · ${giveawayToday} giveaway`} />
        <Stat label="Giveaway entries" value={giveawayEntries} />
        <Stat label="Paid orders" value={ordersPaid} />
        <Stat label="To dispatch" value={<Link href="/admin/orders?kind=SHOP&status=PAID" className="underline">{ordersToDispatch}</Link>} />
        <Stat label="New leads" value={<Link href="/admin/leads" className="underline">{newLeads}</Link>} />
      </div>
      <Card title="LIVE & CLOSED COMPETITIONS">
        <Table head={["Competition", "Status", "Sold", "% sold", "Closes", ""]} empty="No live competitions.">
          {comps.map((c) => (
            <tr key={c.id}>
              <td className="font-semibold">{c.title}</td>
              <td><StatusBadge status={c.status} /></td>
              <td className="tabular">{c.soldCount} / {c.ticketCap}</td>
              <td>
                <div className="flex items-center gap-2">
                  <div className="h-2 w-24 bg-fg/10"><div className="h-2 bg-raised" style={{ width: `${pct(c.soldCount, c.ticketCap)}%` }} /></div>
                  {pct(c.soldCount, c.ticketCap)}%
                </div>
              </td>
              <td className="whitespace-nowrap">{dateTime(c.closesAt)}</td>
              <td className="whitespace-nowrap"><Link className="underline" href={`/admin/competitions/${c.id}/entries`}>Entries</Link> · <Link className="underline" href={`/admin/competitions/${c.id}/draw`}>Draw</Link></td>
            </tr>
          ))}
        </Table>
      </Card>
      <Card title="LATEST ORDERS">
        <Table head={["#", "Type", "Status", "Email", "Total", "When"]}>
          {recentOrders.map((o) => (
            <tr key={o.id}>
              <td><Link className="underline" href={`/admin/orders/${o.id}`}>{o.number}</Link></td>
              <td>{o.kind === "TICKETS" ? `${o.ticketQty} × ${o.competition?.title ?? "tickets"}` : "Shop"}</td>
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
