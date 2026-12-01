import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { AdminTitle, Card, Table } from "@/components/admin/ui";

const LISTS = [
  ["COMPETITION", "Competition list", "Opted in while entering a competition"],
  ["GIVEAWAY", "Giveaway list", "Ticked the optional marketing box on a giveaway entry"],
  ["SHOP", "Shop list", "Opted in from the shop"],
  ["DROP_LIST", "Drop list", "Signed up via email capture / Notify me"],
] as const;

export default async function ListsAdmin() {
  await requireAdmin();
  const counts = await prisma.emailSubscriber.groupBy({ by: ["list"], _count: true });
  return (
    <>
      <AdminTitle title="Email lists" />
      <p className="mb-4 text-[14px] text-muted">Each list is separate and exported on its own. Never merge lists or email people for something they didn&apos;t sign up to without fresh consent.</p>
      <Card>
        <Table head={["List", "Source", "Subscribers", ""]}>
          {LISTS.map(([key, label, src]) => (
            <tr key={key}>
              <td className="font-semibold">{label}</td>
              <td className="text-[12px] text-muted">{src}</td>
              <td>{counts.find((c) => c.list === key)?._count ?? 0}</td>
              <td><a className="underline" href={`/admin/export/list/${key}`}>Export CSV</a></td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
