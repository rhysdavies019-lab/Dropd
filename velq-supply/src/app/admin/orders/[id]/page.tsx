import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { AdminTitle, Card, Flash, Input, StatusBadge, Submit, Table, type SP } from "@/components/admin/ui";
import { dateTime, gbp } from "@/lib/format";
import { dispatchOrderAction, resendOrderEmailAction } from "../../misc-actions";

type Addr = { line1?: string; line2?: string; city?: string; state?: string; postal_code?: string; country?: string; phone?: string | null };

export default async function OrderDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const o = await prisma.order.findUnique({ where: { id }, include: { items: true, tickets: { orderBy: { number: "asc" } }, competition: true, user: true, skillAttempt: true } });
  if (!o) notFound();
  const addr = (o.shippingAddress ?? null) as Addr | null;
  return (
    <>
      <AdminTitle title={`Order #${o.number}`} back={{ href: "/admin/orders", label: "Orders" }}>
        <StatusBadge status={o.status} />
      </AdminTitle>
      <Flash sp={sp} />
      <Card title="SUMMARY">
        <dl className="grid gap-x-6 gap-y-2 text-[14px] sm:grid-cols-2">
          <div><dt className="eyebrow text-smoke">Customer</dt><dd>{o.user ? `${o.user.firstName ?? ""} ${o.user.lastName ?? ""}`.trim() || "—" : "Guest"} · {o.email || "—"}</dd></div>
          <div><dt className="eyebrow text-smoke">Created / paid</dt><dd>{dateTime(o.createdAt)}{o.paidAt ? ` · paid ${dateTime(o.paidAt)}` : ""}</dd></div>
          <div><dt className="eyebrow text-smoke">Totals</dt><dd>Subtotal {gbp(o.subtotalPence)} · Delivery {gbp(o.shippingPence)}{o.creditAppliedPence ? ` · Credit −${gbp(o.creditAppliedPence)}` : ""} · <strong>Total {gbp(o.totalPence)}</strong></dd></div>
          <div><dt className="eyebrow text-smoke">Payment</dt><dd>{o.stripePaymentIntentId ?? "—"}{o.cardFunding ? ` · ${o.cardFunding} card` : ""}</dd></div>
          {o.refundReason && <div className="sm:col-span-2"><dt className="eyebrow text-[#B00020]">Refund reason</dt><dd>{o.refundReason}</dd></div>}
        </dl>
      </Card>

      {o.kind === "TICKETS" ? (
        <Card title="TICKETS">
          <p className="mb-2 text-[14px]">{o.ticketQty} × {o.competition?.title}</p>
          <p className="font-display text-[22px]">{o.tickets.length ? o.tickets.map((t) => `#${t.number}`).join("  ") : "No tickets allocated"}</p>
          {o.skillAttempt && <p className="mt-2 text-[12px] text-smoke">Skill answer: “{o.skillAttempt.chosenAnswer}” ({o.skillAttempt.correct ? "correct" : "wrong"}) at {o.skillAttempt.answeredAt ? dateTime(o.skillAttempt.answeredAt) : "—"}</p>}
        </Card>
      ) : (
        <>
          <Card title="ITEMS">
            <Table head={["Item", "Size", "Qty", "Price"]}>
              {o.items.map((i) => (
                <tr key={i.id}><td>{i.productName}</td><td>{i.size ?? "—"}</td><td>{i.quantity}</td><td>{gbp(i.unitPricePence * i.quantity)}</td></tr>
              ))}
            </Table>
          </Card>
          <Card title="DELIVERY">
            {addr ? (
              <address className="not-italic text-[14px] leading-relaxed">
                {o.shippingName}<br />{addr.line1}{addr.line2 ? <><br />{addr.line2}</> : null}<br />{addr.city}{addr.state ? `, ${addr.state}` : ""}<br />{addr.postal_code}<br />{addr.country}{addr.phone ? <><br />{addr.phone}</> : null}
              </address>
            ) : <p className="text-[14px] text-smoke">No address yet (unpaid).</p>}
            {o.trackingNumber && <p className="mt-3 text-[14px]">Tracking: <strong>{o.trackingNumber}</strong> · dispatched {o.dispatchedAt ? dateTime(o.dispatchedAt) : ""}</p>}
            {(o.status === "PAID" || o.status === "DISPATCHED") && (
              <form action={dispatchOrderAction.bind(null, o.id)} className="mt-4 flex flex-wrap items-end gap-2">
                <Input label="Royal Mail tracking number" name="tracking" required defaultValue={o.trackingNumber ?? ""} wrapClass="w-72" />
                <Submit>{o.status === "DISPATCHED" ? "Update tracking" : "Mark dispatched"}</Submit>
              </form>
            )}
          </Card>
        </>
      )}
      {(o.status === "PAID" || o.status === "DISPATCHED") && (
        <Card title="EMAIL">
          <form action={resendOrderEmailAction.bind(null, o.id)}><Submit variant="ghost">Resend confirmation email</Submit></form>
        </Card>
      )}
    </>
  );
}
