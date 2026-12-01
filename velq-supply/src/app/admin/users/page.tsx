import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { AdminTitle, Badge, Card, Flash, Input, one, SearchBar, StatusBadge, Submit, Table, type SP } from "@/components/admin/ui";
import { BADGES } from "@/lib/badges";
import { dateOnly, dateTime, gbp } from "@/lib/format";
import { penceToPounds } from "@/lib/admin/util";
import { adjustCreditsAction, toggleUserBlockAction } from "../misc-actions";

export default async function UsersAdmin({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = one(sp.q).trim();
  const id = one(sp.id);
  const users = q
    ? await prisma.user.findMany({ where: { OR: [{ email: { contains: q, mode: "insensitive" } }, { firstName: { contains: q, mode: "insensitive" } }, { lastName: { contains: q, mode: "insensitive" } }] }, take: 50, orderBy: { createdAt: "desc" } })
    : await prisma.user.findMany({ take: 25, orderBy: { createdAt: "desc" } });
  const u = id
    ? await prisma.user.findUnique({
        where: { id },
        include: { badges: true, orders: { orderBy: { createdAt: "desc" }, take: 30, include: { competition: { select: { title: true } } } }, tickets: { include: { competition: { select: { title: true } } }, orderBy: [{ competitionId: "asc" }, { number: "asc" }] } },
      })
    : null;
  const byComp = new Map<string, number[]>();
  u?.tickets.forEach((t) => byComp.set(t.competition.title, [...(byComp.get(t.competition.title) ?? []), t.number]));
  return (
    <>
      <AdminTitle title="Users" />
      <Flash sp={sp} />
      {u && (
        <Card title={`ACCOUNT — ${u.email}`}>
          <div className="mb-3 flex flex-wrap gap-2">{u.blocked && <Badge tone="red">Blocked</Badge>}{u.badges.map((b) => <Badge key={b.id} tone="gold">{BADGES[b.type].label}</Badge>)}</div>
          <dl className="grid gap-2 text-[14px] sm:grid-cols-3">
            <div><dt className="eyebrow text-muted">Name</dt><dd>{[u.firstName, u.lastName].filter(Boolean).join(" ") || "—"}</dd></div>
            <div><dt className="eyebrow text-muted">Phone</dt><dd>{u.phone ?? "—"}</dd></div>
            <div><dt className="eyebrow text-muted">Date of birth</dt><dd>{u.dob ? dateOnly(u.dob) : "—"}</dd></div>
            <div><dt className="eyebrow text-muted">Town</dt><dd>{u.town ?? "—"}</dd></div>
            <div><dt className="eyebrow text-muted">Referral code</dt><dd>{u.referralCode}</dd></div>
            <div><dt className="eyebrow text-muted">Joined</dt><dd>{dateTime(u.createdAt)}</dd></div>
            <div><dt className="eyebrow text-muted">Spend limit</dt><dd>{u.spendLimitPence != null ? gbp(u.spendLimitPence) : "Default"}</dd></div>
            <div><dt className="eyebrow text-muted">Marketing</dt><dd>{u.marketingOptIn ? "Opted in" : "No"}</dd></div>
          </dl>
          <h3 className="eyebrow mb-2 mt-5">Tickets</h3>
          {byComp.size ? [...byComp].map(([title, nums]) => <p key={title} className="text-[14px]"><strong>{title}:</strong> {nums.map((n) => `#${n}`).join(", ")}</p>) : <p className="text-[14px] text-muted">None.</p>}
          <h3 className="eyebrow mb-2 mt-5">Orders</h3>
          <Table head={["#", "Type", "Status", "Total", "When"]} empty="No orders.">
            {u.orders.map((o) => (
              <tr key={o.id}><td><Link className="underline" href={`/admin/orders/${o.id}`}>{o.number}</Link></td><td>{o.kind === "TICKETS" ? `${o.ticketQty} × ${o.competition?.title}` : "Shop"}</td><td><StatusBadge status={o.status} /></td><td>{gbp(o.totalPence)}</td><td>{dateTime(o.createdAt)}</td></tr>
            ))}
          </Table>
          <form action={adjustCreditsAction.bind(null, u.id)} className="mt-5 flex flex-wrap items-end gap-2">
            <Input label="Free entries" name="freeEntryCredits" type="number" min={0} defaultValue={u.freeEntryCredits} wrapClass="w-32" />
            <Input label="Site credit (£)" name="siteCredit" inputMode="decimal" defaultValue={penceToPounds(u.siteCreditPence)} wrapClass="w-36" />
            <Submit variant="ghost">Update rewards</Submit>
          </form>
          <form action={toggleUserBlockAction.bind(null, u.id)} className="mt-4">
            <Submit variant={u.blocked ? "ghost" : "danger"}>{u.blocked ? "Unblock account" : "Block account"}</Submit>
          </form>
        </Card>
      )}
      <Card>
        <SearchBar action="/admin/users" params={{ q }} placeholder="Search email or name" />
        <Table head={["Email", "Name", "Joined", ""]} empty="No users found.">
          {users.map((x) => (
            <tr key={x.id}>
              <td className="break-all">{x.email} {x.blocked && <Badge tone="red">Blocked</Badge>}</td>
              <td>{[x.firstName, x.lastName].filter(Boolean).join(" ")}</td>
              <td className="whitespace-nowrap">{dateTime(x.createdAt)}</td>
              <td><Link className="underline" href={`/admin/users?id=${x.id}${q ? `&q=${encodeURIComponent(q)}` : ""}`}>Open</Link></td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
