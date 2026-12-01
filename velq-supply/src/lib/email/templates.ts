import { layout, esc, absoluteUrl, sendSafe } from "./index";
import { drawDateLong, gbp } from "../format";
import { SITE } from "../site";

export async function sendTicketConfirmation(p: { to: string; firstName?: string | null; competition: string; numbers: number[]; drawAt: Date; totalPence: number; free?: boolean }) {
  const { html, text } = layout({
    heading: "You're in the draw",
    lines: [
      `${p.firstName ? `${esc(p.firstName)}, your` : "Your"} entry for <strong>${esc(p.competition)}</strong> is confirmed.`,
      `Ticket number${p.numbers.length > 1 ? "s" : ""}: <strong>${p.numbers.map((n) => `#${n}`).join(", ")}</strong>`,
      p.free ? "Entry type: free entry." : `Paid: ${gbp(p.totalPence)}.`,
      `Guaranteed live draw: <strong>${drawDateLong(p.drawAt)}</strong> on Instagram ${SITE.instagramHandle}.`,
    ],
    cta: { label: "View my tickets", href: absoluteUrl("/my-tickets") },
    footnote: "Prizes are only released after the winner passes identity verification (photo ID, proof of address and payment-account ownership).",
  });
  await sendSafe({ to: p.to, subject: `Your tickets: ${p.competition}`, html, text });
}

export async function sendPostalTicketConfirmation(p: { to: string; competition: string; number: number; drawAt: Date }) {
  const { html, text } = layout({
    heading: "Postal entry received",
    lines: [
      `We've logged your postcard for <strong>${esc(p.competition)}</strong>.`,
      `Ticket number: <strong>#${p.number}</strong> — same draw, same odds as a paid ticket.`,
      `Live draw: <strong>${drawDateLong(p.drawAt)}</strong> on Instagram ${SITE.instagramHandle}.`,
    ],
    cta: { label: "View my tickets", href: absoluteUrl("/my-tickets") },
  });
  await sendSafe({ to: p.to, subject: `Postal entry logged: ${p.competition}`, html, text });
}

export async function sendRefundNotice(p: { to: string; what: string; reason: string; totalPence: number }) {
  const { html, text } = layout({
    heading: "Your payment has been refunded",
    lines: [
      `We couldn't complete your order for <strong>${esc(p.what)}</strong>.`,
      `Reason: ${esc(p.reason)}`,
      `A full refund of ${gbp(p.totalPence)} is on its way to your card. It usually shows within 5–10 working days.`,
    ],
    footnote: "Questions? Message us on Instagram — we reply fast.",
  });
  await sendSafe({ to: p.to, subject: "Refund issued — Velq Supply", html, text });
}

export async function sendGiveawayConfirmation(p: { to: string; name: string; prize: string; size: string; drawAt: Date; slug: string; instagramPostUrl?: string | null }) {
  const { html, text } = layout({
    heading: "You're in — free entry confirmed",
    lines: [
      `${esc(p.name)}, you're entered to win <strong>${esc(p.prize)}</strong>.`,
      `Size chosen: <strong>UK ${esc(p.size)}</strong>.`,
      `Live draw: <strong>${drawDateLong(p.drawAt)}</strong> on Instagram ${SITE.instagramHandle}.`,
      `Make sure you follow ${SITE.instagramHandle}, then tag 2 friends and share the giveaway post.`,
    ],
    cta: p.instagramPostUrl ? { label: "Open the giveaway post", href: p.instagramPostUrl } : { label: "Back to the giveaway", href: absoluteUrl(`/giveaway/${p.slug}`) },
    footnote: "No purchase necessary. One entry per person.",
  });
  await sendSafe({ to: p.to, subject: `You're entered: ${p.prize}`, html, text });
}

export async function sendOrderConfirmation(p: { to: string; number: number; items: { name: string; size?: string | null; qty: number; pricePence: number }[]; shippingPence: number; totalPence: number }) {
  const rows = p.items.map((i) => `${esc(i.name)}${i.size ? ` — UK/size ${esc(i.size)}` : ""} × ${i.qty} — ${gbp(i.pricePence * i.qty)}`);
  const { html, text } = layout({
    heading: `Order #${p.number} confirmed`,
    lines: [...rows, `Delivery (Royal Mail tracked): ${gbp(p.shippingPence)}`, `<strong>Total: ${gbp(p.totalPence)}</strong>`, "Every piece is checked in hand before it ships. We'll email your tracking number when it's on its way."],
    cta: { label: "View my orders", href: absoluteUrl("/my-orders") },
    footnote: SITE.vatNote,
  });
  await sendSafe({ to: p.to, subject: `Order #${p.number} confirmed — Velq Supply`, html, text });
}

export async function sendDispatchEmail(p: { to: string; number: number; tracking: string }) {
  const { html, text } = layout({
    heading: `Order #${p.number} is on its way`,
    lines: [`Shipped with Royal Mail Tracked.`, `Tracking number: <strong>${esc(p.tracking)}</strong>`],
    cta: { label: "Track with Royal Mail", href: `https://www.royalmail.com/track-your-item#/tracking-results/${encodeURIComponent(p.tracking)}` },
  });
  await sendSafe({ to: p.to, subject: `Dispatched: order #${p.number}`, html, text });
}

export async function sendLeadConfirmation(p: { to: string; type: "SELL" | "SOURCING"; item: string }) {
  const sell = p.type === "SELL";
  const { html, text } = layout({
    heading: sell ? "Got it — we'll be in touch" : "We're on the hunt",
    lines: sell
      ? [`Thanks for offering us <strong>${esc(p.item)}</strong>.`, "We'll reply within 2 working days. We don't promise a price or that we'll buy until we've seen the piece."]
      : [`We've logged your request for <strong>${esc(p.item)}</strong>.`, "If we can find it, we'll come back to you with a price. No obligation either way."],
    cta: { label: `Follow ${SITE.instagramHandle}`, href: SITE.instagramUrl },
  });
  await sendSafe({ to: p.to, subject: sell ? "Sell to Velq — request received" : "Sourcing request received", html, text });
}

export async function sendAdminLeadAlert(p: { type: "SELL" | "SOURCING"; summary: string[] }) {
  const to = process.env.ADMIN_NOTIFY_EMAIL;
  if (!to) return;
  const { html, text } = layout({
    heading: p.type === "SELL" ? "New Sell to Velq lead" : "New sourcing lead",
    lines: p.summary.map(esc),
    cta: { label: "Open in admin", href: absoluteUrl("/admin/leads") },
  });
  await sendSafe({ to, subject: `[Velq] New ${p.type === "SELL" ? "Sell to Velq" : "sourcing"} lead`, html, text });
}

export async function sendWinnerEmail(p: { to: string; name: string; prize: string; cashAlternativePence?: number; isGiveaway: boolean; ticket?: number }) {
  const lines = [
    `${esc(p.name)} — you've won <strong>${esc(p.prize)}</strong>${p.ticket ? ` with ticket #${p.ticket}` : ""}.`,
    p.isGiveaway
      ? "Reply within 14 days to confirm your size and delivery address."
      : `Reply within 14 days to confirm your size, or choose the ${gbp(p.cashAlternativePence ?? 0)} cash alternative.`,
    "Before any prize is sent or paid we need to verify your identity: photo ID, proof of address and ownership of the payment account used (where relevant). Fraud and anti-money-laundering checks may apply.",
    "Delivery is Royal Mail tracked, within 28 days of your claim. Sizes we don't hold are ordered from our supplier once you claim.",
  ];
  const { html, text } = layout({ heading: "You've won", lines, footnote: "Unclaimed after 14 days, we redraw from the remaining correct entries." });
  await sendSafe({ to: p.to, subject: "You've won — Velq Supply", html, text });
}

export async function sendDrawReminder(p: { to: string; competition: string; drawAt: Date }) {
  const { html, text } = layout({
    heading: "Draw night",
    lines: [`The live draw for <strong>${esc(p.competition)}</strong> is <strong>${drawDateLong(p.drawAt)}</strong>.`, `Watch live on Instagram ${SITE.instagramHandle}.`],
    cta: { label: "Go to the live page", href: absoluteUrl("/live") },
  });
  await sendSafe({ to: p.to, subject: `Tonight: ${p.competition} live draw`, html, text });
}
