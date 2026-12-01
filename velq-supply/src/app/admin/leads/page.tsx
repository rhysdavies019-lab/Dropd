import type { LeadType, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { AdminTitle, Badge, Card, Flash, one, Select, StatusBadge, Submit, type SP } from "@/components/admin/ui";
import { dateTime } from "@/lib/format";
import { updateLeadAction } from "../misc-actions";

export default async function LeadsAdmin({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  const sp = await searchParams;
  const type = one(sp.type);
  const status = one(sp.status);
  const where: Prisma.LeadWhereInput = { ...(type ? { type: type as LeadType } : {}), ...(status ? { status: status as "NEW" } : {}) };
  const leads = await prisma.lead.findMany({ where, orderBy: { createdAt: "desc" }, take: 200 });
  return (
    <>
      <AdminTitle title="Leads" />
      <Flash sp={sp} />
      <form className="mb-4 flex flex-wrap items-end gap-2">
        <Select label="Type" name="type" defaultValue={type} options={[["", "All"], ["SELL", "Sell to Velq"], ["SOURCING", "Sourcing"]]} wrapClass="w-44" />
        <Select label="Status" name="status" defaultValue={status} options={[["", "All"], "NEW", "SOURCING", "FOUND", "CLOSED"]} wrapClass="w-36" />
        <button className="btn min-h-[48px] px-4 text-[12px]">Filter</button>
      </form>
      {leads.length === 0 && <Card><p className="text-[14px] text-muted">No leads yet.</p></Card>}
      {leads.map((l) => (
        <Card key={l.id} id={`lead-${l.id}`}>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Badge tone={l.type === "SELL" ? "ink" : "navy"}>{l.type === "SELL" ? "Sell to Velq" : "Sourcing"}</Badge>
            <StatusBadge status={l.status} />
            <span className="text-[12px] text-muted">{dateTime(l.createdAt)}</span>
          </div>
          <p className="font-display text-[26px] leading-none">{l.brand} — {l.item}</p>
          <dl className="mt-3 grid gap-x-6 gap-y-1 text-[14px] sm:grid-cols-2">
            <div><dt className="inline font-semibold">Name: </dt><dd className="inline">{l.name}</dd></div>
            <div><dt className="inline font-semibold">Contact: </dt><dd className="inline break-all">{[l.email, l.phone, l.instagram && `@${l.instagram.replace(/^@/, "")}`].filter(Boolean).join(" · ")}</dd></div>
            {l.size && <div><dt className="inline font-semibold">Size: </dt><dd className="inline">{l.size}</dd></div>}
            {l.condition && <div><dt className="inline font-semibold">Condition: </dt><dd className="inline">{l.condition}</dd></div>}
            {l.askingPrice && <div><dt className="inline font-semibold">Asking: </dt><dd className="inline">{l.askingPrice}</dd></div>}
            {l.preference && <div><dt className="inline font-semibold">Wants: </dt><dd className="inline">{l.preference}</dd></div>}
            {l.maxBudget && <div><dt className="inline font-semibold">Max budget: </dt><dd className="inline">{l.maxBudget}</dd></div>}
            {l.notes && <div className="sm:col-span-2"><dt className="inline font-semibold">Notes: </dt><dd className="inline whitespace-pre-line">{l.notes}</dd></div>}
          </dl>
          {l.photos.length > 0 && (
            <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
              {l.photos.map((src, i) => (
                <li key={src}>
                  <a href={src} target="_blank" rel="noopener" className="block aspect-square overflow-hidden border border-line bg-raised rounded-xl">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt={`Lead photo ${i + 1}`} className="h-full w-full object-cover" loading="lazy" />
                  </a>
                </li>
              ))}
            </ul>
          )}
          <form action={updateLeadAction.bind(null, l.id)} className="mt-4 grid gap-2 sm:grid-cols-[160px_1fr_auto] sm:items-end">
            <Select label="Status" name="status" defaultValue={l.status} options={["NEW", "SOURCING", "FOUND", "CLOSED"]} />
            <div><label className="label" htmlFor={`n-${l.id}`}>Admin notes</label><input id={`n-${l.id}`} name="adminNotes" defaultValue={l.adminNotes ?? ""} className="field" /></div>
            <Submit>Save</Submit>
          </form>
        </Card>
      ))}
    </>
  );
}
