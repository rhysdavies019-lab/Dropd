"use client";

type Params = Record<string, unknown>;
type W = Window & { fbq?: (...a: unknown[]) => void; ttq?: { track: (e: string, p?: Params) => void }; gtag?: (...a: unknown[]) => void };

const GA_MAP: Record<string, string> = {
  ViewContent: "view_item",
  AddToCart: "add_to_cart",
  InitiateCheckout: "begin_checkout",
  Purchase: "purchase",
  Lead: "generate_lead",
};
const TT_MAP: Record<string, string> = {
  ViewContent: "ViewContent",
  AddToCart: "AddToCart",
  InitiateCheckout: "InitiateCheckout",
  Purchase: "CompletePayment",
  Lead: "SubmitForm",
};

/**
 * One call fires the same event to Meta Pixel, TikTok Pixel and GA4 — whichever are configured.
 * Lead events carry `lead_type`: giveaway | competition | email_signup | sell_to_velq | sourcing.
 */
export function track(event: keyof typeof GA_MAP, params: Params = {}) {
  if (typeof window === "undefined") return;
  const w = window as W;
  try {
    w.fbq?.("track", event, params);
    w.ttq?.track(TT_MAP[event] ?? event, params);
    w.gtag?.("event", GA_MAP[event] ?? event, params);
  } catch {
    /* analytics must never break the page */
  }
}
