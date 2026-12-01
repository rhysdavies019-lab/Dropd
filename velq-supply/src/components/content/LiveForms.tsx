"use client";
import { useActionState } from "react";
import { checkIn, setEntryWall, type LiveActionState } from "@/app/actions/live";
import { cn } from "@/lib/cn";

export function CheckInButton({ checkedIn }: { checkedIn: boolean }) {
  const [state, action, pending] = useActionState<LiveActionState, FormData>(checkIn, {});
  if (checkedIn || state.ok) {
    return <p role="status" className="border-2 border-gold bg-ink p-4 text-[14px] font-semibold text-paper">{state.message ?? "You're checked in for tonight's draw."}</p>;
  }
  return (
    <form action={action}>
      <button type="submit" disabled={pending} className="btn btn-light w-full sm:w-auto">{pending ? "Checking in…" : "Check in to the live draw"}</button>
      {state.error && <p role="alert" className="mt-2 text-[13px] font-semibold text-paper">{state.error}</p>}
    </form>
  );
}

export function EntryWallToggle({ optedIn, tone = "dark" }: { optedIn: boolean; tone?: "dark" | "light" }) {
  const [state, action, pending] = useActionState<LiveActionState, FormData>(setEntryWall, {});
  const on = state.ok ? state.message?.includes("is on") : optedIn;
  const light = tone === "light";
  return (
    <form action={action} className={cn("flex flex-col gap-2 sm:flex-row sm:items-center", light ? "text-paper" : "text-ink")}>
      <input type="hidden" name="optIn" value={on ? "off" : "on"} />
      <button type="submit" disabled={pending} className={cn("btn min-h-[44px] px-4 text-[12px]", light ? "btn-ghost-light" : "btn-ghost")}>
        {pending ? "Saving…" : on ? "Remove my first name" : "Add my first name to the wall"}
      </button>
      <p className={cn("text-[12px]", light ? "text-paper/60" : "text-smoke")}>{state.message ?? "First name only. Shows if you hold a ticket. Change it any time."}</p>
    </form>
  );
}
