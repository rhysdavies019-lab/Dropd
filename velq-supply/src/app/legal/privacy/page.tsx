import type { Metadata } from "next";
import { LegalShell } from "@/components/content/LegalShell";
import { settingsCached } from "@/lib/data";
import { SITE } from "@/lib/site";

// ADMIN-ONLY NOTE (never shown publicly): privacy policy must be checked by a lawyer before the first paid entry is taken.

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "How Velq Supply collects and uses your personal data under UK GDPR — and your rights.",
};

export default async function PrivacyPage() {
  const s = await settingsCached();
  const contact = s.contactEmail ? (
    <>
      email <a href={`mailto:${s.contactEmail}`}>{s.contactEmail}</a>
    </>
  ) : (
    <>
      send us a direct message on Instagram <a href={SITE.instagramUrl}>{SITE.instagramHandle}</a> or write to us at {SITE.registeredOffice}
    </>
  );
  return (
    <LegalShell title="Privacy policy" current="/legal/privacy" updated={s.updatedAt} intro="What we collect, why, and what you can do about it. We never sell your data.">
      <h2 className="!mt-0">Who we are</h2>
      <p>
        {SITE.promoter} (company no. {SITE.companyNumber}), registered office {SITE.registeredOffice}, trading as Velq Supply, is the data controller for personal data collected through this website. To contact us about your data, {contact}.
      </p>

      <h2>What we collect and why</h2>
      <table className="table-spec">
        <tbody>
          <tr><th scope="row">Your account</th><td>Name, email, password (handled by our login provider — we never see it), phone, town. To run your account and contact you about your entries and orders.</td></tr>
          <tr><th scope="row">Date of birth</th><td>To confirm you are 18 or over before you can enter a paid competition.</td></tr>
          <tr><th scope="row">Competition entries</th><td>Tickets, skill-question answers, postal entries, spend totals and limits, badges and check-ins. To run fair competitions, enforce limits and keep an auditable record of every draw.</td></tr>
          <tr><th scope="row">Winner verification</th><td>Photo ID, proof of address and proof of payment-account ownership, plus fraud, anti-money-laundering and sanctions checks where justified. Only collected from winners, before a prize is released.</td></tr>
          <tr><th scope="row">Orders</th><td>Items bought, delivery name, address and phone, order and tracking numbers. To deliver your order and handle returns. Card details go straight to Stripe — we never see or store them.</td></tr>
          <tr><th scope="row">Giveaway entries</th><td>Name, email, Instagram handle and size. To run the giveaway, enforce one entry per person and contact the winner.</td></tr>
          <tr><th scope="row">Sell to Velq and sourcing</th><td>Your contact details, item details, asking price or budget, and any photos you upload. To reply to your request.</td></tr>
          <tr><th scope="row">Referrals</th><td>Who referred whom. To apply referral rewards and stop self-referral or duplicate accounts.</td></tr>
          <tr><th scope="row">Analytics</th><td>If enabled, the Meta Pixel, TikTok Pixel and Google Analytics record pages viewed and actions such as starting checkout or entering a giveaway. To measure what works and show relevant ads.</td></tr>
        </tbody>
      </table>

      <h2>Our lawful bases</h2>
      <ul>
        <li><strong>Contract</strong> — to provide your account, entries, orders and prizes.</li>
        <li><strong>Legal obligation</strong> — age checks, winner verification, fraud and anti-money-laundering checks, and keeping tax and accounting records.</li>
        <li><strong>Legitimate interests</strong> — keeping draws fair and auditable, preventing fraud and duplicate accounts, and improving the site.</li>
        <li><strong>Consent</strong> — marketing emails and non-essential analytics. You can withdraw consent at any time.</li>
      </ul>

      <h2>Marketing</h2>
      <p>Marketing emails are opt-in only. The box is always separate and never pre-ticked, and nothing you enter or buy depends on it. Each list (competitions, giveaway, shop, drop list) is kept separate, and we never merge them without your consent. Every email has an unsubscribe link. <strong>We never sell your data.</strong></p>

      <h2>Who we share it with</h2>
      <p>Only the services we need to run Velq, under contracts that protect your data:</p>
      <ul>
        <li>Supabase — database, login and file storage.</li>
        <li>Stripe — payments and refunds.</li>
        <li>Resend — sending emails.</li>
        <li>Vercel — website hosting.</li>
        <li>Royal Mail — delivering orders and prizes.</li>
        <li>Meta, TikTok and Google — analytics and advertising, only if enabled.</li>
        <li>Identity-verification providers and professional advisers, where needed to verify a winner or meet a legal obligation.</li>
      </ul>
      <p>Some of these providers may process data outside the UK. Where they do, we rely on UK adequacy regulations or the UK International Data Transfer Agreement / Addendum.</p>

      <h2>How long we keep it</h2>
      <ul>
        <li>Competition entries and draw records: 6 years after the draw, so every draw stays auditable.</li>
        <li>Orders: 6 years, for tax and accounting.</li>
        <li>Winner verification documents: 6 years after the prize is released, where required for anti-money-laundering records; otherwise deleted once verification is complete.</li>
        <li>Giveaway entries: 12 months after the draw.</li>
        <li>Sell to Velq and sourcing requests: 12 months after the request is closed.</li>
        <li>Marketing lists: until you unsubscribe.</li>
      </ul>

      <h2>Your rights</h2>
      <p>Under UK GDPR you can ask to access your data, correct it, delete it, restrict or object to how we use it, and take a copy of it. To use any of these rights, {contact}. We reply within one month.</p>
      <p>If you&apos;re unhappy with how we handle your data, you can complain to the Information Commissioner&apos;s Office (ICO) at ico.org.uk or on 0303 123 1113.</p>

      <h2>Cookies</h2>
      <p>We use essential cookies to keep you logged in, remember your bag and remember referral links. Analytics cookies are only set if the relevant pixels are enabled.</p>
    </LegalShell>
  );
}
