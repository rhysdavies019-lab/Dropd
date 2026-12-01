import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { AdminTitle, Card, Flash, Stat, StatusBadge, Submit, Table, type SP } from "@/components/admin/ui";
import { BADGES } from "@/lib/badges";
import { dateTime, gbp } from "@/lib/format";
import { blockReferralAction } from "../misc-actions";
import Link from "next/link";

export default async function ReferralsAdmin({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  const sp = await searchParams;
  const [refs, badgeCounts, rewarded, settings] = await Promise.all([
    prisma.referral.findMany({ orderBy: { createdAt: "desc" }, take: 300, include: { referrer: true, referred: true } }),
    prisma.badge.groupBy({ by: ["type"], _count: true }),
    prisma.user.findMany({ where: { OR: [{ freeEntryCredits: { gt: 0 } }, { siteCreditPence: { gt: 0 } }] }, orderBy: { email: "asc" } }),
    getSettings(),
  ]);
  return (
    <>
      <AdminTitle title="Referrals & badges" />
      <Flash sp={sp} />
      <p className="mb-4 text-[14px]">
        Current reward: <strong>{settings.referralRewardType === "NONE" ? "None" : settings.referralRewardType === "FREE_ENTRIES" ? `${settings.referralRewardAmount} free entr${settings.referralRewardAmount === 1 ? "y" : "ies"}` : `${gbp(settings.referralRewardAmount)} site credit`}</strong> — change it in <Link className="underline" href="/admin/settings">Settings</Link>. Rewards are never cash; free entries still need the skill question.
      </p>
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Object.entries(BADGES).map(([type, b]) => (
          <Stat key={type} label={b.label} value={badgeCounts.find((c) => c.type === type)?._count ?? 0} />
        ))}
      </div>
      <Card title="REFERRALS">
        <Table head={["When", "Referrer", "Referred", "Status", "Reward / reason", ""]} empty="No referrals yet.">
          {refs.map((r) => (
            <tr key={r.id}>
              <td className="whitespace-nowrap">{dateTime(r.createdAt)}</td>
              <td className="break-all">{r.referrer.email}</td>
              <td className="break-all">{r.referred.email}</td>
              <td><StatusBadge status={r.status} /></td>
              <td className="text-[12px]">{r.status === "REWARDED" ? `${r.rewardType === "SITE_CREDIT" ? gbp(r.rewardAmount ?? 0) : `${r.rewardAmount} entries`}` : r.blockReason ?? "Waiting for first paid order"}</td>
              <td>
                {r.status === "PENDING" && (
                  <form action={blockReferralAction.bind(null, r.id)} className="flex gap-1">
                    <input name="reason" placeholder="Reason" className="w-28 border border-line px-1 text-[12px] rounded-xl" aria-label="Block reason" />
                    <Submit variant="ghost" className="min-h-[32px] px-2">Block</Submit>
                  </form>
                )}
              </td>
            </tr>
          ))}
        </Table>
      </Card>
      <Card title="ACCOUNTS HOLDING REWARDS">
        <Table head={["Account", "Free entries", "Site credit", ""]} empty="No outstanding rewards.">
          {rewarded.map((u) => (
            <tr key={u.id}>
              <td className="break-all">{u.email}</td>
              <td>{u.freeEntryCredits}</td>
              <td>{gbp(u.siteCreditPence)}</td>
              <td><Link className="underline" href={`/admin/users?id=${u.id}`}>Manage</Link></td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
