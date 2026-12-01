import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { AdminTitle, Card, Flash, Input, Select, Submit, Textarea, type SP } from "@/components/admin/ui";
import { penceToPounds } from "@/lib/admin/util";
import { toUkInput } from "@/lib/format";
import { saveSettingsAction } from "../misc-actions";

export default async function SettingsAdmin({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  const sp = await searchParams;
  const s = await getSettings();
  return (
    <>
      <AdminTitle title="Settings" />
      <Flash sp={sp} />
      <form action={saveSettingsAction}>
        <Card title="DRAW NIGHT">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Live draw date & time (UK)" name="liveDrawAt" type="datetime-local" required defaultValue={toUkInput(s.liveDrawAt)} hint="Drives the /live page countdown. Each competition and giveaway also has its own draw time." />
            <Input label="Instagram Live link" name="liveInstagramUrl" type="url" defaultValue={s.liveInstagramUrl} />
            <Input label="Next draw teaser" name="nextDrawTeaser" defaultValue={s.nextDrawTeaser} wrapClass="sm:col-span-2" hint="Shown when there's no live competition — no date, price or button." />
          </div>
        </Card>
        <Card title="FREE POSTAL ENTRY">
          <div className="grid gap-4">
            <Input label="Postal entry address" name="postalAddress" required defaultValue={s.postalAddress} />
            <Textarea label="Postal entry instructions" name="postalInstructions" rows={5} defaultValue={s.postalInstructions} />
          </div>
        </Card>
        <Card title="SHOP">
          <Input label="Delivery price (£) — Royal Mail Tracked" name="deliveryPrice" required inputMode="decimal" defaultValue={penceToPounds(s.deliveryPricePence)} wrapClass="max-w-xs" />
        </Card>
        <Card title="SPEND CONTROLS (DCMS CODE)">
          <div className="grid gap-4 sm:grid-cols-3">
            <Input label="Default monthly spend limit (£)" name="defaultSpendLimit" required inputMode="decimal" defaultValue={penceToPounds(s.defaultSpendLimitPence)} hint="Customers can lower theirs instantly." />
            <Input label="Credit-card monthly cap (£)" name="creditCardMonthlyCap" required inputMode="decimal" defaultValue={penceToPounds(s.creditCardMonthlyCapPence)} hint="Max £250 — enforced in code." />
            <Input label="Wrong-answer cooldown (hours)" name="skillRetryCooldownHours" type="number" min={0} max={720} required defaultValue={s.skillRetryCooldownHours} />
          </div>
        </Card>
        <Card title="REFERRALS">
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Reward" name="referralRewardType" defaultValue={s.referralRewardType} options={[["NONE", "No reward"], ["FREE_ENTRIES", "Free entries"], ["SITE_CREDIT", "Site credit"]]} hint="Never cash. Free entries still need the skill question." />
            <Input label="Amount (number of entries, or £ of credit)" name="referralRewardAmount" defaultValue={s.referralRewardType === "SITE_CREDIT" ? penceToPounds(s.referralRewardAmount) : String(s.referralRewardAmount)} />
          </div>
        </Card>
        <Card title="GIVEAWAY & CONTACT">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Giveaway age tick-box wording" name="giveawayAgeRule" required defaultValue={s.giveawayAgeRule} hint="e.g. I am 18 or over — or — I am 18+ or have a parent/guardian's permission" />
            <Input label="Contact email" name="contactEmail" type="email" defaultValue={s.contactEmail} />
          </div>
        </Card>
        <Submit>Save settings</Submit>
      </form>
    </>
  );
}
