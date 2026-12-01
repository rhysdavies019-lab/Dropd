import { gbp, drawDateLong } from "./format";
import { SITE } from "./site";

export type FaqGroup = { title: string; items: { q: string; a: string }[] };

export type FaqInput = {
  ticketPricePence: number | null;
  maxPerPerson: number | null;
  ticketCap: number | null;
  cashAlternativePence: number | null;
  drawAt: Date | null;
  deliveryPricePence: number;
  creditCapPence: number;
  postalAddress: string;
  giveawayAgeRule: string;
};

/**
 * Every Q&A on /faq. Plain text so the visible answers and the FAQPage schema are identical.
 * Figures come from the live competition and settings — nothing is hard-coded.
 */
export function buildFaq(f: FaqInput): FaqGroup[] {
  const price = f.ticketPricePence != null ? gbp(f.ticketPricePence) : "the price shown";
  const max = f.maxPerPerson ?? "the maximum shown";
  const cash = f.cashAlternativePence ? gbp(f.cashAlternativePence, { trim: true }) : null;
  const draw = f.drawAt ? drawDateLong(f.drawAt) : "the date shown on the competition page";
  const delivery = f.deliveryPricePence > 0 ? gbp(f.deliveryPricePence) : "free";

  return [
    {
      title: "Entering competitions",
      items: [
        { q: "How do I enter a competition?", a: `Pick how many tickets you want (${price} each), sign in or create an account, answer the skill question and pay through Stripe. Your ticket numbers are emailed to you and listed in My Tickets.` },
        { q: "Who can enter?", a: "UK residents aged 18 or over. You give your date of birth when you enter, and we reject anyone under 18. Our employees and their households can't enter." },
        { q: "How many tickets can I buy?", a: `Up to ${max} per person per competition. That limit includes any free postal entries.${f.ticketCap ? ` Each competition has a fixed number of tickets — ${f.ticketCap} for the current draw — and it never goes up.` : ""}` },
        { q: "Is this gambling or a lottery?", a: "No. Our paid draws are prize competitions under the Gambling Act 2005: every entrant must answer a skill question correctly, and there is a free postal entry route with the same chance of winning." },
      ],
    },
    {
      title: "Skill question",
      items: [
        { q: "What is the skill question?", a: "One multiple-choice question you answer before you pay. The answer options are shuffled for each entrant. You need to get it right to reach checkout." },
        { q: "What happens if I get it wrong?", a: "Your entry doesn't go through and you aren't charged. Every answer is logged. You can try again later, after a short cooling-off period." },
      ],
    },
    {
      title: "Free postal entry",
      items: [
        { q: "Can I enter for free?", a: `Yes. Send one unenclosed postcard per entry to ${f.postalAddress} with your full name, postal address, email, phone number, the competition name and your answer to the skill question. You need a Velq account registered with the same email. It must arrive before the competition closes.` },
        { q: "Do free entries have the same chance?", a: "Yes. A correct postal entry gets a ticket number from the same pool, in the same draw, with exactly the same odds as a paid ticket. One ticket per postcard." },
      ],
    },
    {
      title: "The draw",
      items: [
        { q: "When is the draw?", a: `The current draw is ${draw}, live on Instagram ${SITE.instagramHandle}. It happens on that date however many tickets sell. No extensions, no rollovers.` },
        { q: "How is the winner picked?", a: "Live on Instagram, using a verifiable random number generator over the ticket numbers allocated. The draw is filmed and saved, and we keep an exportable entry list and draw log." },
        { q: "Where are the results published?", a: "On the Winners page and the live draw page the same night — winner's first name and town only, the winning ticket number and a link to the draw video." },
      ],
    },
    {
      title: "Winning",
      items: [
        { q: "How will I know if I've won?", a: "We contact the winner within 48 hours by email (and Instagram if you entered through it). You then have 14 days to claim and confirm your size or the cash alternative." },
        { q: "Can I take cash instead?", a: cash ? `Where a competition offers a cash alternative it's shown on the page — ${cash} for the current draw. Tell us when you claim.` : "Where a competition offers a cash alternative it's shown on the competition page. Tell us when you claim." },
        { q: "What if I want a size you don't have?", a: "On draws where the winner picks any size, we order your size from our supplier once you've claimed. That's why delivery can take up to 28 days from your claim. If the size we hold suits you, it can go out straight away." },
        { q: "Do you check ID before sending a prize?", a: "Yes. No prize or cash is sent until the winner passes identity verification: photo ID, proof of address and ownership of the payment account used. Fraud and anti-money-laundering checks may apply where justified. Entering only needs your date of birth." },
        { q: "What if the winner doesn't claim?", a: "If a prize isn't claimed within 14 days, we redraw from the remaining correct entries." },
      ],
    },
    {
      title: "Payments, refunds and spend limits",
      items: [
        { q: "Can I get a refund on tickets?", a: "Entries are non-refundable unless we cancel a competition. If a competition sells out while you're paying, or an order would take you over a limit, you're refunded automatically and no tickets are allocated." },
        { q: "Is there a spending limit?", a: `Yes. Credit-card entries are capped at ${gbp(f.creditCapPence, { trim: true })} a month per customer, in line with the DCMS Voluntary Code of Good Practice for Prize Draw Operators. You can also set your own monthly limit in your account — lowering it works instantly, raising it takes 24 hours. Your spend totals are always shown in My Tickets.` },
        { q: "Is payment secure?", a: "Payments are handled by Stripe — card, Apple Pay and Google Pay. We never see or store your card details." },
      ],
    },
    {
      title: "Shop orders",
      items: [
        { q: "How much is delivery?", a: `UK delivery is Royal Mail Tracked — ${delivery}. Every order gets a tracking number once it's dispatched.` },
        { q: "Can I return a shop order?", a: "Yes. For shop orders you have 14 days from delivery to cancel under the Consumer Contracts Regulations. Items must come back unworn with tags. We refund within 14 days of receiving the return. Competition entries and giveaway prizes aren't shop orders." },
        { q: "Is everything authentic?", a: "Every piece is checked in hand before it's listed and photographed in detail, so you can see exactly what you're buying — labels, tags, stitching and any flaws." },
        { q: "Are prices final?", a: `Yes. All prices are in GBP. ${SITE.vatNote}` },
      ],
    },
    {
      title: "Free giveaway",
      items: [
        { q: "How do I enter the free giveaway?", a: `Three steps: enter your name, email, Instagram handle and the UK size you'd pick; follow ${SITE.instagramHandle} on Instagram; tag 2 friends and share the giveaway post. No payment, no card.` },
        { q: "Who can enter the giveaway?", a: `UK residents who confirm: "${f.giveawayAgeRule}". One entry per person, checked on email and Instagram handle.` },
        { q: "Is the giveaway connected to the paid competitions?", a: "No. It's completely separate: no purchase needed, no skill question, no ticket numbers. Buying tickets doesn't improve your chance in the giveaway." },
      ],
    },
  ];
}
