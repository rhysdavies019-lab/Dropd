import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { AdminTitle, Badge, Card, Flash, StatusBadge, Table, type SP } from "@/components/admin/ui";
import { dateTime, gbp } from "@/lib/format";

export default async function CompetitionsAdmin({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  const sp = await searchParams;
  const comps = await prisma.competition.findMany({ orderBy: [{ status: "asc" }, { drawAt: "desc" }] });
  return (
    <>
      <AdminTitle title="Competitions">
        <Link href="/admin/competitions/new" className="btn min-h-[42px] px-4 text-[12px]">New competition</Link>
      </AdminTitle>
      <Flash sp={sp} />
      <Card>
        <Table head={["Competition", "Status", "Sold", "Price", "Closes", "Draw", ""]} empty="No competitions yet.">
          {comps.map((c) => (
            <tr key={c.id}>
              <td>
                <Link href={`/admin/competitions/${c.id}`} className="font-semibold underline">{c.title}</Link> {c.isHero && <Badge tone="gold">Hero</Badge>}
                <p className="text-[12px] text-muted">/{c.slug}</p>
              </td>
              <td><StatusBadge status={c.status} /></td>
              <td className="tabular">{c.soldCount}/{c.ticketCap}</td>
              <td>{gbp(c.ticketPricePence)}</td>
              <td className="whitespace-nowrap">{dateTime(c.closesAt)}</td>
              <td className="whitespace-nowrap">{dateTime(c.drawAt)}</td>
              <td className="whitespace-nowrap">
                <Link className="underline" href={`/admin/competitions/${c.id}`}>Edit</Link> · <Link className="underline" href={`/admin/competitions/${c.id}/entries`}>Entries</Link> · <Link className="underline" href={`/admin/competitions/${c.id}/draw`}>Draw</Link>
              </td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
