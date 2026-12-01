import type { Db, Tx } from "./db";
import { ukMonthStart } from "./format";
import type { Settings } from "./settings";

/** Paid competition spend this calendar month (UK time), in pence. */
export async function monthlyEntrySpend(db: Db | Tx, userId: string, now = new Date()) {
  const agg = await db.order.aggregate({
    _sum: { totalPence: true },
    where: { userId, kind: "TICKETS", status: "PAID", paidAt: { gte: ukMonthStart(now) } },
  });
  return agg._sum.totalPence ?? 0;
}

/** Paid competition spend on CREDIT cards this calendar month — DCMS code £250 cap. */
export async function monthlyCreditCardSpend(db: Db | Tx, userId: string, now = new Date()) {
  const agg = await db.order.aggregate({
    _sum: { totalPence: true },
    where: { userId, kind: "TICKETS", status: "PAID", cardFunding: "credit", paidAt: { gte: ukMonthStart(now) } },
  });
  return agg._sum.totalPence ?? 0;
}

/** The customer's effective monthly limit. Raises only take effect 24h after being requested. */
export function effectiveSpendLimit(
  user: { spendLimitPence: number | null; pendingSpendLimitPence: number | null; pendingSpendLimitAt: Date | null },
  settings: Pick<Settings, "defaultSpendLimitPence">,
  now = new Date(),
) {
  const current = user.spendLimitPence ?? settings.defaultSpendLimitPence;
  if (user.pendingSpendLimitPence != null && user.pendingSpendLimitAt && user.pendingSpendLimitAt <= now) {
    return user.pendingSpendLimitPence;
  }
  return current;
}
