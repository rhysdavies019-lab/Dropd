import { notFound } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { AdminTitle, Badge, Card, Flash, one, SearchBar, Table, type SP } from "@/components/admin/ui";
import { dateTime } from "@/lib/format";
import { disqualifyAction } from "../../actions";

export default async function GiveawayEntries({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const g = await prisma.giveaway.findUnique({ where: { id } });
  if (!g) notFound();
  const q = one(sp.q).trim().replace(/^@/, "");
  const where: Prisma.GiveawayEntryWhereInput = { giveawayId: id };
  if (q) where.OR = [{ name: { contains: q, mode: "insensitive" } }, { emailNormalized: { contains: q.toLowerCase() } }, { instagramHandle: { contains: q.toLowerCase() } }];
  const [entries, total] = await Promise.all([prisma.giveawayEntry.findMany({ where, orderBy: { createdAt: "desc" }, take: 500 }), prisma.giveawayEntry.count({ where: { giveawayId: id } })]);
  const action = disqualifyAction.bind(null, id);
  return (
    <>
      <AdminTitle title={`Entries — ${g.title}`} back={{ href: `/admin/giveaways/${id}`, label: "Giveaway" }}>
        <a href={`/admin/export/giveaway/${id}`} className="btn min-h-[42px] px-4 text-[12px]">Export CSV</a>
      </AdminTitle>
      <Flash sp={sp} />
      <p className="mb-4 text-[13px]">{total} entries</p>
      <Card>
        <SearchBar action={`/admin/giveaways/${id}/entries`} params={{ q }} placeholder="Name, email or @handle" />
        <Table head={["Name", "Email", "Instagram", "Size", "Opt-in", "Entered", ""]} empty="No entries match.">
          {entries.map((e) => (
            <tr key={e.id} className={e.disqualified ? "opacity-50" : ""}>
              <td>{e.name}{e.disqualified && <p className="text-[11px] text-hot">{e.disqualifyNote}</p>}</td>
              <td className="break-all">{e.email}</td>
              <td><a className="underline" href={`https://www.instagram.com/${e.instagramHandle}/`} target="_blank" rel="noopener">@{e.instagramHandle}</a></td>
              <td>UK {e.size}</td>
              <td>{e.marketingOptIn ? "Yes" : "No"}</td>
              <td className="whitespace-nowrap">{dateTime(e.createdAt)}</td>
              <td>
                <form action={action} className="flex gap-1">
                  <input type="hidden" name="entryId" value={e.id} />
                  {!e.disqualified && <input name="note" placeholder="Reason" className="w-28 border border-line px-1 text-[12px] rounded-xl" aria-label="Disqualify reason" />}
                  <button className="text-[12px] font-bold underline">{e.disqualified ? "Reinstate" : "Disqualify"}</button>
                </form>
                {e.disqualified && <Badge tone="red">Out</Badge>}
              </td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
