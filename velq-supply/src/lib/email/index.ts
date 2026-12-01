import { Resend } from "resend";
import { SITE, absoluteUrl } from "../site";

export type EmailMessage = { to: string; subject: string; html: string; text: string; replyTo?: string };

export interface Mailer {
  send(msg: EmailMessage): Promise<void>;
}

class ResendMailer implements Mailer {
  private client: Resend;
  constructor(key: string) {
    this.client = new Resend(key);
  }
  async send(msg: EmailMessage) {
    const { error } = await this.client.emails.send({
      from: process.env.EMAIL_FROM || "Velq Supply <onboarding@resend.dev>",
      to: msg.to,
      subject: msg.subject,
      html: msg.html,
      text: msg.text,
      replyTo: msg.replyTo,
    });
    if (error) console.error("[email] Resend error", error);
  }
}

class ConsoleMailer implements Mailer {
  async send(msg: EmailMessage) {
    if (process.env.NODE_ENV !== "test") console.info(`[email → ${msg.to}] ${msg.subject}\n${msg.text}\n`);
  }
}

export class MemoryMailer implements Mailer {
  sent: EmailMessage[] = [];
  async send(msg: EmailMessage) {
    this.sent.push(msg);
  }
}

let mailer: Mailer | null = null;
export function getMailer(): Mailer {
  mailer ??= process.env.RESEND_API_KEY ? new ResendMailer(process.env.RESEND_API_KEY) : new ConsoleMailer();
  return mailer;
}
export function setMailer(m: Mailer) {
  mailer = m;
}

/** Never let an email failure break a payment or entry. */
export async function sendSafe(msg: EmailMessage) {
  try {
    await getMailer().send(msg);
  } catch (e) {
    console.error("[email] failed", e);
  }
}

// ─── Layout ──────────────────────────────────────────────────────────────────

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function layout(opts: { heading: string; lines: string[]; cta?: { label: string; href: string }; footnote?: string }) {
  const body = opts.lines.map((l) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.5;color:#0A0A0A">${l}</p>`).join("");
  const cta = opts.cta
    ? `<p style="margin:24px 0"><a href="${opts.cta.href}" style="background:#0A0A0A;color:#fff;text-decoration:none;padding:14px 22px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;font-size:13px;display:inline-block">${esc(opts.cta.label)}</a></p>`
    : "";
  const html = `<!doctype html><html><body style="margin:0;background:#F7F3EA;font-family:Arial,Helvetica,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#F7F3EA;padding:24px 12px"><tr><td align="center">
<table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#fff;border:2px solid #0A0A0A">
<tr><td style="background:#0A0A0A;padding:18px 24px;color:#fff;font-weight:900;letter-spacing:.04em;font-size:20px;line-height:1">VELQ<br><span style="font-size:11px;letter-spacing:.32em">SUPPLY</span></td></tr>
<tr><td style="padding:28px 24px">
<h1 style="margin:0 0 18px;font-size:26px;line-height:1.05;text-transform:uppercase;color:#0A0A0A">${esc(opts.heading)}</h1>
${body}${cta}
${opts.footnote ? `<p style="margin:18px 0 0;font-size:12px;line-height:1.5;color:#6B6B6B">${opts.footnote}</p>` : ""}
</td></tr>
<tr><td style="padding:16px 24px;border-top:1px solid #E5E5E5;font-size:11px;line-height:1.5;color:#6B6B6B">
${SITE.promoter} · Company no. ${SITE.companyNumber} · ${SITE.registeredOffice}<br>
Instagram <a href="${SITE.instagramUrl}" style="color:#0A0A0A">${SITE.instagramHandle}</a> · ${esc(SITE.responsibleLine)}
</td></tr></table></td></tr></table></body></html>`;
  const strip = (s: string) => s.replace(/<br\s*\/?>/g, "\n").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&pound;/g, "£");
  const text = [opts.heading.toUpperCase(), "", ...opts.lines.map(strip), opts.cta ? `${opts.cta.label}: ${opts.cta.href}` : "", opts.footnote ? strip(opts.footnote) : "", "", `${SITE.promoter} · Company no. ${SITE.companyNumber}`]
    .filter((l) => l !== undefined)
    .join("\n");
  return { html, text };
}

export { esc, absoluteUrl };
