"use server";
import type { LeadStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { adminAction } from "@/lib/admin/action";
import { AdminError, intField, optStr, poundsToPence, requiredPence, str } from "@/lib/admin/util";
import { fromUkInput } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { sendDispatchEmail, sendOrderConfirmation, sendTicketConfirmation } from "@/lib/email/templates";

// ─── Orders ──────────────────────────────────────────────────────────────────

export async function dispatchOrderAction(orderId: string, fd: FormData) {
  await requireAdmin();
  return adminAction(`/admin/orders/${orderId}`, async () => {
    const tracking = str(fd.get("tracking")).toUpperCase();
    if (!/^[A-Z0-9 -]{6,40}$/.test(tracking)) throw new AdminError("Enter the Royal Mail tracking number.");
    const o = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
    if (o.kind !== "SHOP") throw new AdminError("Only shop orders are dispatched.");
    if (!["PAID", "DISPATCHED"].includes(o.status)) throw new AdminError(`A ${o.status} order can't be dispatched.`);
    await prisma.order.update({ where: { id: orderId }, data: { status: "DISPATCHED", trackingNumber: tracking, dispatchedAt: o.dispatchedAt ?? new Date() } });
    await sendDispatchEmail({ to: o.email, number: o.number, tracking });
    return `Marked dispatched — tracking ${tracking} emailed to ${o.email}.`;
  }, ["/my-orders"]);
}

export async function resendOrderEmailAction(orderId: string) {
  await requireAdmin();
  return adminAction(`/admin/orders/${orderId}`, async () => {
    const o = await prisma.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true, tickets: { orderBy: { number: "asc" } }, competition: true, user: true } });
    if (o.status === "PENDING" || o.status === "CANCELLED") throw new AdminError("This order wasn't paid — there's no confirmation to resend.");
    if (o.status === "REFUNDED") throw new AdminError("This order was refunded.");
    if (o.kind === "TICKETS") {
      if (!o.competition || !o.tickets.length) throw new AdminError("No tickets on this order.");
      await sendTicketConfirmation({ to: o.email, firstName: o.user?.firstName, competition: o.competition.title, numbers: o.tickets.map((t) => t.number), drawAt: o.competition.drawAt, totalPence: o.totalPence });
    } else {
      await sendOrderConfirmation({ to: o.email, number: o.number, items: o.items.map((i) => ({ name: i.productName, size: i.size, qty: i.quantity, pricePence: i.unitPricePence })), shippingPence: o.shippingPence, totalPence: o.totalPence });
      if (o.status === "DISPATCHED" && o.trackingNumber) await sendDispatchEmail({ to: o.email, number: o.number, tracking: o.trackingNumber });
    }
    return `Confirmation re-sent to ${o.email}.`;
  });
}

// ─── Leads ───────────────────────────────────────────────────────────────────

export async function updateLeadAction(leadId: string, fd: FormData) {
  await requireAdmin();
  return adminAction(`/admin/leads#lead-${leadId}`, async () => {
    const status = str(fd.get("status")) as LeadStatus;
    if (!["NEW", "SOURCING", "FOUND", "CLOSED"].includes(status)) throw new AdminError("Pick a status.");
    await prisma.lead.update({ where: { id: leadId }, data: { status, adminNotes: optStr(fd.get("adminNotes")) } });
    return "Lead updated.";
  });
}

// ─── Referrals / users ───────────────────────────────────────────────────────

export async function blockReferralAction(referralId: string, fd: FormData) {
  await requireAdmin();
  return adminAction("/admin/referrals", async () => {
    const r = await prisma.referral.findUniqueOrThrow({ where: { id: referralId } });
    if (r.status !== "PENDING") throw new AdminError(`This referral is already ${r.status}.`);
    await prisma.referral.update({ where: { id: referralId }, data: { status: "BLOCKED", blockReason: optStr(fd.get("reason")) ?? "Blocked by admin" } });
    return "Referral blocked.";
  });
}

export async function toggleUserBlockAction(userId: string) {
  await requireAdmin();
  return adminAction(`/admin/users?id=${userId}`, async () => {
    const u = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    await prisma.user.update({ where: { id: userId }, data: { blocked: !u.blocked } });
    return u.blocked ? `${u.email} unblocked.` : `${u.email} blocked — they can't enter competitions.`;
  });
}

export async function adjustCreditsAction(userId: string, fd: FormData) {
  await requireAdmin();
  return adminAction(`/admin/users?id=${userId}`, async () => {
    const freeEntryCredits = intField(fd.get("freeEntryCredits"), "Free entries", { min: 0, max: 1000 })!;
    const siteCreditPence = poundsToPence(fd.get("siteCredit"), "Site credit") ?? 0;
    await prisma.user.update({ where: { id: userId }, data: { freeEntryCredits, siteCreditPence } });
    return "Rewards updated.";
  });
}

// ─── Reviews ─────────────────────────────────────────────────────────────────

export async function saveReviewAction(fd: FormData) {
  await requireAdmin();
  return adminAction("/admin/reviews", async () => {
    const id = optStr(fd.get("id"));
    const platform = str(fd.get("platform"));
    if (!["eBay", "Vinted"].includes(platform)) throw new AdminError("Platform must be eBay or Vinted.");
    const data = { platform, author: str(fd.get("author")), body: str(fd.get("body")), url: optStr(fd.get("url")), published: fd.get("published") === "on" };
    if (!data.author || !data.body) throw new AdminError("Author and review text are required — copy a real review word for word.");
    if (data.url && !/^https:\/\//.test(data.url)) throw new AdminError("Link must start with https://");
    if (id) await prisma.review.update({ where: { id }, data });
    else await prisma.review.create({ data });
    return id ? "Review saved." : "Review added.";
  });
}

export async function deleteReviewAction(id: string) {
  await requireAdmin();
  return adminAction("/admin/reviews", async () => {
    await prisma.review.delete({ where: { id } });
    return "Review deleted.";
  });
}

// ─── Settings ────────────────────────────────────────────────────────────────

export async function saveSettingsAction(fd: FormData) {
  await requireAdmin();
  return adminAction("/admin/settings", async () => {
    const liveDrawAt = str(fd.get("liveDrawAt"));
    if (!liveDrawAt) throw new AdminError("Live draw date is required.");
    const rewardType = str(fd.get("referralRewardType"));
    if (!["NONE", "FREE_ENTRIES", "SITE_CREDIT"].includes(rewardType)) throw new AdminError("Pick a referral reward type.");
    const rewardAmount =
      rewardType === "SITE_CREDIT" ? poundsToPence(fd.get("referralRewardAmount"), "Referral reward") ?? 0 : rewardType === "FREE_ENTRIES" ? intField(fd.get("referralRewardAmount"), "Referral reward", { min: 0, max: 35 })! : 0;
    const cap = requiredPence(fd.get("creditCardMonthlyCap"), "Credit card monthly cap");
    if (cap > 25000) throw new AdminError("The DCMS code caps credit-card entries at £250 a month — it can't be set higher.");
    const ig = str(fd.get("liveInstagramUrl"));
    if (ig && !/^https:\/\//.test(ig)) throw new AdminError("Instagram live URL must start with https://");
    const contactEmail = str(fd.get("contactEmail"));
    if (contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) throw new AdminError("Enter a valid contact email.");
    await getSettings();
    await prisma.setting.update({
      where: { id: 1 },
      data: {
        liveDrawAt: fromUkInput(liveDrawAt),
        liveInstagramUrl: ig,
        deliveryPricePence: requiredPence(fd.get("deliveryPrice"), "Delivery price"),
        postalAddress: str(fd.get("postalAddress")),
        postalInstructions: str(fd.get("postalInstructions")),
        referralRewardType: rewardType,
        referralRewardAmount: rewardAmount,
        defaultSpendLimitPence: requiredPence(fd.get("defaultSpendLimit"), "Default spend limit"),
        creditCardMonthlyCapPence: cap,
        skillRetryCooldownHours: intField(fd.get("skillRetryCooldownHours"), "Skill retry cooldown", { min: 0, max: 720 })!,
        giveawayAgeRule: str(fd.get("giveawayAgeRule")) || "I am 18 or over",
        contactEmail,
        nextDrawTeaser: str(fd.get("nextDrawTeaser")),
      },
    });
    return "Settings saved.";
  }, ["/live", "/legal/free-entry", "/legal/terms", "/competitions", "/cart"]);
}
