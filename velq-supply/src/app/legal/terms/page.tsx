import type { Metadata } from "next";
import Link from "next/link";
import { LegalShell } from "@/components/content/LegalShell";
import { heroCompetition, settingsCached } from "@/lib/data";
import { drawDateLong, gbp } from "@/lib/format";
import { SITE } from "@/lib/site";

// ADMIN-ONLY NOTE (never shown publicly): these terms must be checked by a lawyer before the first paid entry is taken.

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Competition terms",
  description: "Terms and conditions for Velq Supply prize competitions: eligibility, skill question, free postal entry, the live draw, prizes, ID verification and spend limits.",
};

export default async function TermsPage() {
  const [c, s] = await Promise.all([heroCompetition(), settingsCached()]);
  const cap = gbp(s.creditCardMonthlyCapPence, { trim: true });
  return (
    <LegalShell title="Competition terms" current="/legal/terms" updated={s.updatedAt} intro="The rules for every paid Velq Supply prize competition. Please read them before you enter.">
      {c && (
        <>
          <h2 className="!mt-0">Current competition</h2>
          <table className="table-spec mb-6">
            <tbody>
              <tr><th scope="row">Prize</th><td>{c.prizeName}</td></tr>
              {c.cashAlternativePence > 0 && <tr><th scope="row">Cash alternative</th><td>{gbp(c.cashAlternativePence)}</td></tr>}
              <tr><th scope="row">Ticket price</th><td>{gbp(c.ticketPricePence)}</td></tr>
              <tr><th scope="row">Total tickets</th><td>{c.ticketCap} (fixed)</td></tr>
              <tr><th scope="row">Max per person</th><td>{c.maxPerPerson}, including postal entries</td></tr>
              <tr><th scope="row">Closes</th><td>{drawDateLong(c.closesAt)}</td></tr>
              <tr><th scope="row">Live draw</th><td>{drawDateLong(c.drawAt)}, Instagram {SITE.instagramHandle}</td></tr>
            </tbody>
          </table>
          {c.prizeOptionsText && <p>{c.prizeOptionsText}</p>}
        </>
      )}

      <h2>1. The promoter</h2>
      <p>The promoter is {SITE.promoter}, a company registered in England and Wales (company no. {SITE.companyNumber}), registered office {SITE.registeredOffice}, trading as Velq Supply (&ldquo;we&rdquo;, &ldquo;us&rdquo;).</p>

      <h2>2. What these competitions are</h2>
      <p>Our paid competitions are prize competitions under the Gambling Act 2005. They are not lotteries. Every entrant must answer a skill question correctly, and there is a free postal entry route which gives exactly the same chance of winning as a paid entry.</p>
      <p>We follow the DCMS Voluntary Code of Good Practice for Prize Draw Operators (20 November 2025).</p>

      <h2>3. Who can enter</h2>
      <ul>
        <li>You must be 18 or over and live in the United Kingdom. You must give your date of birth when you enter; entries from anyone under 18 are rejected.</li>
        <li>Our employees, their household members and anyone professionally connected with the competition cannot enter.</li>
        <li>You need a Velq Supply account. One account per person. We may close duplicate or fraudulent accounts and void their entries.</li>
      </ul>

      <h2>4. How to enter</h2>
      <h3>Paid entry online</h3>
      <ol>
        <li>Choose your tickets on the competition page.</li>
        <li>Sign in, confirm your details (name, email, phone, date of birth), and confirm you are 18+, a UK resident and accept these terms.</li>
        <li>Answer the multiple-choice skill question. If your answer is wrong, you are not entered and not charged.</li>
        <li>Pay through Stripe. Your ticket numbers are allocated once payment is confirmed and emailed to you.</li>
      </ol>
      <h3>Free postal entry</h3>
      <p>
        Send one unenclosed postcard per entry to {s.postalAddress}. Full instructions, including what to write, are on the <Link href="/legal/free-entry">free entry page</Link>. A valid postal entry gets one ticket from the same pool, in the same draw, with the same chance of winning. Postal entries count towards the per-person maximum.
      </p>

      <h2>5. The skill question</h2>
      <p>Each competition has one multiple-choice question. The answer options are shown in a random order for each entrant. Every attempt, the answer given and the result are logged. Only entries with a correct answer are entered into the draw. After a wrong answer you may need to wait before trying again.</p>

      <h2>6. Tickets, limits and close</h2>
      <ul>
        <li>Each competition has a fixed number of tickets and a maximum per person, shown on the competition page. The number of tickets never increases.</li>
        <li>Ticket numbers are allocated in sequence. If a competition sells out, or an order would take you over the per-person maximum or a spend limit, while you are paying, no tickets are allocated and you are refunded in full automatically.</li>
        <li>Each competition closes at the stated time. There are no extensions and no rollovers.</li>
      </ul>

      <h2>7. Spend limits</h2>
      <ul>
        <li>Entries paid by credit card are capped at {cap} per customer per calendar month, across all our competitions. A credit-card payment over this cap is refunded and not entered.</li>
        <li>You can set your own monthly spend limit in your account. Lowering it takes effect immediately; raising it takes effect after 24 hours.</li>
        <li>Your spend totals are shown in My Tickets. Please enter responsibly.</li>
      </ul>

      <h2>8. The draw</h2>
      <ul>
        <li>The draw takes place on the stated date and time, regardless of how many tickets are sold.</li>
        <li>It is streamed live on Instagram {SITE.instagramHandle}. The winning ticket is selected with a verifiable random number generator over all ticket numbers allocated (paid and postal). The draw is filmed and the recording kept.</li>
        <li>Before the draw we export the full entry list. We keep a draw log of the winning ticket, the winner and the video link.</li>
      </ul>

      <h2>9. The prize</h2>
      <ul>
        <li>The prize is described on the competition page. Where a cash alternative is offered, the winner may choose it instead of the prize.</li>
        <li>Where the winner may choose any size, sizes we don&apos;t hold are ordered from our supplier once the prize is claimed.</li>
        <li>The prize is not transferable. No alternative is offered except any stated cash alternative, unless the prize becomes unavailable for reasons beyond our control, in which case we will offer a prize of equal or greater value.</li>
        <li>We are not affiliated with or endorsed by the brands whose products we offer as prizes.</li>
      </ul>

      <h2>10. Winning and claiming</h2>
      <ul>
        <li>We contact the winner within 48 hours of the draw, using the email (and phone or Instagram, where given) on their account.</li>
        <li>The winner has 14 days from our first contact to claim and to confirm their size or the cash alternative.</li>
        <li>If a prize is not claimed within 14 days, or the winner is found to be ineligible, we redraw from the remaining correct entries.</li>
      </ul>

      <h2>11. Identity verification before any prize is released</h2>
      <p>No prize, and no cash alternative, is sent or paid until the winner has passed identity verification. We will ask for photographic ID, proof of address and proof that they own the payment account used to enter. Where justified we may also carry out anti-money-laundering, counter-terrorist financing, fraud, sanctions and politically-exposed-person checks, including source-of-funds checks. We may withhold a prize if verification is not completed or fails.</p>

      <h2>12. Delivery</h2>
      <p>Prizes are sent by tracked delivery to a UK address within 28 days of the claim. Cash alternatives are paid by bank transfer to an account in the winner&apos;s name.</p>

      <h2>13. Refunds and cancellation</h2>
      <p>Entries are non-refundable, except where we cancel a competition or an order is refunded automatically under section 6 or 7. If we have to cancel a competition for reasons beyond our control, every paid entry is refunded in full.</p>

      <h2>14. Publicity</h2>
      <p>We publish the winner&apos;s first name, town, winning ticket number and the draw video. We will never publish a winner&apos;s surname, email or address.</p>

      <h2>15. Liability</h2>
      <p>Nothing in these terms limits our liability for death or personal injury caused by negligence, for fraud, or any liability that cannot be limited by law. We are not responsible for entries that are lost, delayed or incomplete because of technical failures outside our control, or postal entries that are lost or arrive late.</p>

      <h2>16. Your data</h2>
      <p>We use your details to run the competition, verify eligibility and contact winners. See our <Link href="/legal/privacy">privacy policy</Link>.</p>

      <h2>17. Law</h2>
      <p>These terms are governed by the law of England and Wales, and the courts of England and Wales have jurisdiction. If you live in Scotland or Northern Ireland, you may also bring proceedings in your local courts.</p>

      <h2>Shop orders</h2>
      <p>Buying from our shop is covered by separate <Link href="/legal/shop-terms">shop terms and returns</Link>.</p>
    </LegalShell>
  );
}
