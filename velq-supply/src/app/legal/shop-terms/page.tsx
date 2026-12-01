import type { Metadata } from "next";
import Link from "next/link";
import { LegalShell } from "@/components/content/LegalShell";
import { settingsCached } from "@/lib/data";
import { gbp } from "@/lib/format";
import { SITE } from "@/lib/site";

// ADMIN-ONLY NOTE (never shown publicly): shop terms must be checked by a lawyer before launch.

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Shop terms & returns",
  description: "Velq Supply shop terms: prices, Royal Mail tracked delivery, 14-day cancellation and returns for shop orders.",
};

export default async function ShopTermsPage() {
  const s = await settingsCached();
  const delivery = s.deliveryPricePence > 0 ? gbp(s.deliveryPricePence) : "free";
  return (
    <LegalShell title="Shop terms & returns" current="/legal/shop-terms" updated={s.updatedAt} intro="The terms for buying from the Velq Supply shop. Competition entries and giveaway prizes are covered by their own terms.">
      <h2 className="!mt-0">1. Who you&apos;re buying from</h2>
      <p>{SITE.promoter} (company no. {SITE.companyNumber}), registered office {SITE.registeredOffice}, trading as Velq Supply.</p>

      <h2>2. Your order and the contract</h2>
      <p>When you pay, you make an offer to buy. We email an order confirmation straight away, but the contract is only formed when we email to confirm your order has been dispatched. If we can&apos;t supply an item — for example if it sold out at the same moment — we refund you in full and the contract doesn&apos;t go ahead.</p>

      <h2>3. Prices</h2>
      <p>All prices are in pounds sterling (GBP) and are final. {SITE.vatNote} Delivery is shown at checkout before you pay.</p>

      <h2>4. Delivery</h2>
      <ul>
        <li>UK addresses only.</li>
        <li>Every order is sent Royal Mail Tracked — {delivery}.</li>
        <li>We email your tracking number when your order is dispatched. You can also see it in My Orders.</li>
        <li>Risk passes to you once the parcel is delivered.</li>
      </ul>

      <h2>5. Condition</h2>
      <p>Every piece is checked in hand before it&apos;s listed and photographed by us. Brand new items are unworn. Pre-owned items are described and photographed honestly, including any flaws. Please read the description and look at every photo before buying.</p>

      <h2>6. Your right to cancel — 14 days</h2>
      <p>Under the Consumer Contracts Regulations 2013 you can cancel a shop order for any reason within 14 days of the day you receive it. To cancel, tell us within those 14 days by messaging us on Instagram {SITE.instagramHandle}{s.contactEmail ? <> or emailing <a href={`mailto:${s.contactEmail}`}>{s.contactEmail}</a></> : null} with your order number.</p>
      <p>This right applies to shop orders only. Competition entries and giveaway prizes are not shop orders.</p>

      <h2>7. Returns</h2>
      <ul>
        <li>Send the item back within 14 days of telling us you&apos;re cancelling.</li>
        <li>Items must be unworn, in the same condition you received them, with all tags and packaging.</li>
        <li>Unless the item is faulty or not as described, you pay the return postage. Use a tracked service — the item is your responsibility until it reaches us.</li>
        <li>We refund the item price and the standard delivery cost within 14 days of receiving the return, to your original payment method.</li>
        <li>If an item comes back worn or damaged, we may reduce the refund to reflect the loss in value.</li>
      </ul>

      <h2>8. Faulty or not as described</h2>
      <p>Your rights under the Consumer Rights Act 2015 are not affected. If an item is faulty or not as described, contact us within 30 days of delivery for a full refund including return postage. After that, we&apos;ll repair, replace or refund in line with the law.</p>

      <h2>9. Liability</h2>
      <p>We are responsible for loss or damage you suffer that is a foreseeable result of us breaking these terms. We are not responsible for loss that was not foreseeable or for business losses. Nothing here limits liability that cannot be limited by law.</p>

      <h2>10. Law</h2>
      <p>These terms are governed by the law of England and Wales. You can bring proceedings in the courts of England and Wales, or in Scotland or Northern Ireland if you live there.</p>

      <p>
        See also: <Link href="/legal/privacy">privacy policy</Link> · <Link href="/faq">FAQ</Link>.
      </p>
    </LegalShell>
  );
}
