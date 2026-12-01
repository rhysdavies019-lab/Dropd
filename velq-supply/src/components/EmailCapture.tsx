"use client";
import { useActionState, useEffect, useRef } from "react";
import { subscribe, type FormState } from "@/app/actions/subscribe";
import { track } from "@/lib/analytics";
import { cn } from "@/lib/cn";

export function EmailCapture({ list = "DROP_LIST", source, tone = "dark", cta = "Join the drop list" }: { list?: "COMPETITION" | "GIVEAWAY" | "SHOP" | "DROP_LIST"; source: string; tone?: "dark" | "light"; cta?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(subscribe, {});
  const fired = useRef(false);
  useEffect(() => {
    if (state.ok && !fired.current) {
      fired.current = true;
      track("Lead", { lead_type: "email_signup", list, source });
    }
  }, [state.ok, list, source]);
  const light = tone === "light";
  if (state.ok) return <p role="status" className={cn("border-2 p-4 font-semibold rounded-2xl", light ? "border-line" : "border-line")}>{state.message}</p>;
  return (
    <form action={action} className="w-full max-w-xl space-y-3">
      <input type="hidden" name="list" value={list} />
      <input type="hidden" name="source" value={source} />
      <div className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor={`email-${source}`} className="sr-only">Email address</label>
        <input id={`email-${source}`} name="email" type="email" required autoComplete="email" placeholder="Your email" className={cn("field flex-1", light && "border-line bg-transparent text-fg placeholder:text-fg/50")} />
        <button type="submit" disabled={pending} className={cn("btn", light && "btn-light")}>{pending ? "Adding…" : cta}</button>
      </div>
      <label className={cn("check text-[13px]", light ? "text-fg/80" : "text-muted")}>
        <input type="checkbox" name="consent" required /> <span>Yes, email me Velq drops and draws. Unsubscribe any time. We never sell your data.</span>
      </label>
      {state.error && <p role="alert" className="text-[13px] font-semibold">{state.error}</p>}
    </form>
  );
}
