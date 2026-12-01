import type { Metadata } from "next";
import Link from "next/link";
import { LegalShell } from "@/components/content/LegalShell";
import { liveGiveaway, settingsCached } from "@/lib/data";
import { drawDateLong } from "@/lib/format";
import { SITE } from "@/lib/site";

// ADMIN-ONLY NOTE (never shown publicly): giveaway terms must be checked by a lawyer before launch.

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Giveaway terms",
  description: "Terms for the Velq Supply free giveaway: free entry only, three steps, one entry per person, UK residents, random live draw.",
};

export default async function GiveawayTermsPage() {
  const [g, s] = await Promise.all([liveGiveaway(), settingsCached()]);
  return (
    <LegalShell title="Giveaway terms" current="/legal/giveaway-terms" updated={g?.updatedAt ?? s.updatedAt} intro="Free entry. No purchase needed. These terms cover the Velq Supply free giveaway.">
      {g && (
        <table className="table-spec mb-6">
          <tbody>
            <tr><th scope="row">Giveaway</th><td>{g.title}</td></tr>
            <tr><th scope="row">Prize</th><td>{g.prizeName}</td></tr>
            <tr><th scope="row">Closes</th><td>{drawDateLong(g.closesAt)}</td></tr>
            <tr><th scope="row">Live draw</th><td>{drawDateLong(g.drawAt)}, Instagram {SITE.instagramHandle}</td></tr>
            <tr><th scope="row">Cost to enter</th><td>Free. No purchase necessary.</td></tr>
          </tbody>
        </table>
      )}

      <h2>1. The promoter</h2>
      <p>The promoter is {SITE.promoter} (company no. {SITE.companyNumber}), registered office {SITE.registeredOffice}, trading as Velq Supply.</p>

      <h2>2. The prize</h2>
      <p>{g ? g.description || g.prizeName : "The prize is described on the giveaway page."} The winner chooses their size from the stock we hold when the giveaway closes. There is no cash alternative. The prize is not transferable.</p>
      {g?.disclaimer && <p>{g.disclaimer}</p>}

      <h2>3. How to enter — free only</h2>
      <p>There is only one way to enter, and it is free. No payment, no card details and no purchase are ever needed. Entry has three steps:</p>
      <ol>
        <li>Enter your name, email, Instagram handle and the UK size you would pick on the giveaway page.</li>
        <li>Follow {SITE.instagramHandle} on Instagram.</li>
        <li>Tag 2 friends and share the giveaway post on Instagram.</li>
      </ol>
      <p>We check the follow before the draw. Ticking the marketing box is optional and has no effect on your entry.</p>

      <h2>4. One entry per person</h2>
      <p>One entry per person. We check this on both email address and Instagram handle. Duplicate, automated or bulk entries are disqualified.</p>

      <h2>5. Who can enter</h2>
      <ul>
        <li>UK residents only.</li>
        <li>Entrants must confirm: &ldquo;{s.giveawayAgeRule}&rdquo;.</li>
        <li>Our employees and their household members cannot enter.</li>
      </ul>

      <h2>6. Close and draw</h2>
      <p>
        The giveaway closes {g ? <strong>{drawDateLong(g.closesAt)}</strong> : "at the time shown on the giveaway page"}. One winner is picked at random from all valid entries in a live draw on Instagram {SITE.instagramHandle}
        {g ? <> on <strong>{drawDateLong(g.drawAt)}</strong></> : null}. Before publishing a result we check the winner completed every step. If they didn&apos;t, we redraw.
      </p>

      <h2>7. Winner, claim and delivery</h2>
      <ul>
        <li>We contact the winner by email and Instagram after the draw.</li>
        <li>The winner has 14 days to reply and confirm their size and UK delivery address. If they don&apos;t, we redraw.</li>
        <li>The prize is sent by tracked delivery to a UK address.</li>
        <li>We publish the winner&apos;s first name and town, and the draw video.</li>
      </ul>

      <h2>8. Separate from our paid competitions</h2>
      <p>This giveaway is not connected to our paid prize competitions. Buying competition tickets or shop items does not affect your chance of winning the giveaway, and giveaway prizes are not shop orders.</p>

      <h2>9. Instagram</h2>
      <p>This giveaway is not sponsored, endorsed or run by Instagram or Meta. Velq Supply is not affiliated with or endorsed by adidas or Yeezy.</p>

      <h2>10. Your data and the law</h2>
      <p>
        We use your entry details only to run the giveaway and contact the winner, plus marketing emails only if you ticked the box. See our <Link href="/legal/privacy">privacy policy</Link>. These terms are governed by the law of England and Wales.
      </p>
    </LegalShell>
  );
}
