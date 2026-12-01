import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { AdminTitle, Card, Flash, StatusBadge, Table, type SP } from "@/components/admin/ui";
import { dateTime } from "@/lib/format";

export default async function GiveawaysAdmin({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  const sp = await searchParams;
  const gs = await prisma.giveaway.findMany({ orderBy: { drawAt: "desc" }, include: { _count: { select: { entries: true } } } });
  return (
    <>
      <AdminTitle title="Giveaways">
        <Link href="/admin/giveaways/new" className="btn min-h-[42px] px-4 text-[12px]">New giveaway</Link>
      </AdminTitle>
      <Flash sp={sp} />
      <Card>
        <Table head={["Giveaway", "Status", "Entries", "Closes", ""]} empty="No giveaways yet.">
          {gs.map((g) => (
            <tr key={g.id}>
              <td><Link className="font-semibold underline" href={`/admin/giveaways/${g.id}`}>{g.title}</Link><p className="text-[12px] text-muted">/giveaway/{g.slug}</p></td>
              <td><StatusBadge status={g.status} /></td>
              <td>{g._count.entries}</td>
              <td className="whitespace-nowrap">{dateTime(g.closesAt)}</td>
              <td className="whitespace-nowrap"><Link className="underline" href={`/admin/giveaways/${g.id}`}>Edit</Link> · <Link className="underline" href={`/admin/giveaways/${g.id}/entries`}>Entries</Link> · <Link className="underline" href={`/admin/giveaways/${g.id}/draw`}>Draw</Link></td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
