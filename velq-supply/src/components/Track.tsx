"use client";
import { useEffect } from "react";
import { track } from "@/lib/analytics";

/** Fires an analytics event once on mount (e.g. ViewContent on product / competition pages, Purchase on success). */
export function Track({ event, params, onceKey }: { event: Parameters<typeof track>[0]; params?: Record<string, unknown>; onceKey?: string }) {
  useEffect(() => {
    if (onceKey) {
      try {
        if (sessionStorage.getItem(onceKey)) return;
        sessionStorage.setItem(onceKey, "1");
      } catch {}
    }
    track(event, params);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
