import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { effectiveSpendLimit } from "@/lib/spend";
import { BADGES } from "@/lib/badges";
import { dateTime, gbp } from "@/lib/format";
import { absoluteUrl } from "@/lib/site";
import { PageHeader } from "@/components/ui";
import { AccountNav } from "@/components/AccountNav";
import { CopyLink, ProfileForm, SpendLimitForm } from "@/components/AccountForms";
import type { BadgeType } from "@prisma/client";
import { cn } from "@/lib/cn";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Account", robots: { index: false } };

export default async function AccountPage() {
  const user = await requireUser("/account");
  const [settings, badges, referrals] = await Promise.all([
    getSettings(),
    prisma.badge.findMany({ where: { userId: user.id } }),
    prisma.referral.findMany({ where: { referrerId: user.id } }),
  ]);
  const limit = effectiveSpendLimit(user, settings);
  const have = new Set(badges.map((b) => b.type));
  const rewardText =
    settings.referralRewardType === "FREE_ENTRIES" && settings.referralRewardAmount > 0
      ? `${settings.referralRewardAmount} free entr${settings.referralRewardAmount === 1 ? "y" : "ies"}`
      : settings.referralRewardType === "SITE_CREDIT" && settings.referralRewardAmount > 0
        ? `${gbp(settings.referralRewardAmount)} site credit`
        : null;
  const pendingText =
    user.pendingSpendLimitPence != null && user.pendingSpendLimitAt && user.pendingSpendLimitAt > new Date()
      ? `Increase to ${gbp(user.pendingSpendLimitPence)} takes effect ${dateTime(user.pendingSpendLimitAt)}.`
      : null;

  return (
    <>
      <PageHeader eyebrow={`Signed in as ${user.email}`} title="Account" />
      <AccountNav active="/account" />
      <section className="wrap grid gap-12 py-10 lg:grid-cols-2">
        <div className="space-y-12">
          <div>
            <h2 className="mb-5 text-[34px]">Your details</h2>
            <ProfileForm
              d={{
                firstName: user.firstName ?? "",
                lastName: user.lastName ?? "",
                phone: user.phone ?? "",
                town: user.town ?? "",
                dob: user.dob ? user.dob.toISOString().slice(0, 10) : "",
                dobLocked: Boolean(user.dob),
                entryWallOptIn: user.entryWallOptIn,
                marketingOptIn: user.marketingOptIn,
              }}
            />
          </div>
          <div id="spend" className="scroll-mt-28">
            <h2 className="mb-2 text-[34px]">Spend limit</h2>
            <p className="mb-5 text-[14px] text-muted">Currently {gbp(limit)} a month on competition entries. Credit-card entries are capped at {gbp(settings.creditCardMonthlyCapPence)} a month for everyone.</p>
            <SpendLimitForm currentPounds={limit / 100} pending={pendingText} />
          </div>
        </div>
        <div className="space-y-12">
          <div>
            <h2 className="mb-2 text-[34px]">Badges</h2>
            <p className="mb-5 text-[14px] text-muted">Just for show. No cash value and no advantage in any draw.</p>
            <ul className="grid grid-cols-2 gap-2">
              {(Object.keys(BADGES) as BadgeType[]).map((t) => (
                <li key={t} className={cn("border p-4 rounded-2xl", have.has(t) ? "border-gold/50 bg-gold/10 text-fg shadow-glow" : "border-dashed border-line text-muted")}>
                  <p className="font-display text-[22px] leading-none">{BADGES[t].label}</p>
                  <p className="mt-2 text-[12px]">{BADGES[t].blurb}</p>
                  {have.has(t) && <span className="mt-3 inline-block h-2.5 w-2.5 rotate-45 bg-gold" aria-label="Earned" />}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="mb-2 text-[34px]">Refer a mate</h2>
            <p className="mb-5 text-[14px] text-muted">
              {rewardText ? `When someone signs up with your link and makes their first order, you get ${rewardText}.` : "Share your link — referral rewards switch on soon."} Rewards are never cash. Free entries still need the skill question.
            </p>
            <CopyLink url={absoluteUrl(`/?ref=${user.referralCode}`)} />
            <p className="mt-3 text-[13px]">
              Referred: {referrals.length} · Rewarded: {referrals.filter((r) => r.status === "REWARDED").length}
            </p>
            {(user.freeEntryCredits > 0 || user.siteCreditPence > 0) && (
              <p className="mt-2 text-[13px] font-semibold">
                Balance: {user.freeEntryCredits} free entr{user.freeEntryCredits === 1 ? "y" : "ies"} · {gbp(user.siteCreditPence)} site credit
              </p>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
