import type { Db, Tx } from "./db";
import { canonicalEmail, normalisePhone } from "./format";
import { getSettings } from "./settings";

/** Links a new account to a referrer. Self-referrals and duplicate accounts are recorded as BLOCKED. */
export async function recordReferral(db: Db | Tx, referredId: string, code: string) {
  const [referrer, referred] = await Promise.all([
    db.user.findUnique({ where: { referralCode: code.toUpperCase() } }),
    db.user.findUnique({ where: { id: referredId } }),
  ]);
  if (!referrer || !referred || referred.referredById) return null;
  const existing = await db.referral.findUnique({ where: { referredId } });
  if (existing) return existing;

  let blockReason: string | null = null;
  if (referrer.id === referred.id) blockReason = "Self-referral";
  else if (canonicalEmail(referrer.email) === canonicalEmail(referred.email)) blockReason = "Duplicate account (same email)";
  else if (referrer.phone && referred.phone && normalisePhone(referrer.phone) === normalisePhone(referred.phone)) blockReason = "Duplicate account (same phone)";

  await db.user.update({ where: { id: referredId }, data: { referredById: referrer.id } }).catch(() => null);
  return db.referral.create({
    data: { referrerId: referrer.id, referredId, status: blockReason ? "BLOCKED" : "PENDING", blockReason },
  });
}

/**
 * Rewards the referrer once the referred account's first paid order completes.
 * Rewards are free entries or site credit only (set in admin) — never cash.
 */
export async function maybeRewardReferral(db: Db | Tx, referredId: string) {
  const ref = await db.referral.findUnique({ where: { referredId }, include: { referrer: true, referred: true } });
  if (!ref || ref.status !== "PENDING") return;
  // Late duplicate check — phone may have been added after sign-up.
  if (ref.referrer.phone && ref.referred.phone && normalisePhone(ref.referrer.phone) === normalisePhone(ref.referred.phone)) {
    await db.referral.update({ where: { id: ref.id }, data: { status: "BLOCKED", blockReason: "Duplicate account (same phone)" } });
    return;
  }
  const s = await getSettings(db);
  if (s.referralRewardType === "NONE" || s.referralRewardAmount <= 0) return;
  const claimed = await db.referral.updateMany({ where: { id: ref.id, status: "PENDING" }, data: { status: "REWARDED", rewardType: s.referralRewardType, rewardAmount: s.referralRewardAmount, rewardedAt: new Date() } });
  if (!claimed.count) return;
  if (s.referralRewardType === "FREE_ENTRIES") {
    await db.user.update({ where: { id: ref.referrerId }, data: { freeEntryCredits: { increment: s.referralRewardAmount } } });
  } else if (s.referralRewardType === "SITE_CREDIT") {
    await db.user.update({ where: { id: ref.referrerId }, data: { siteCreditPence: { increment: s.referralRewardAmount } } });
  }
}
