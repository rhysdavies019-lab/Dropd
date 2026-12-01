"use client";
import { useActionState, useEffect, useRef } from "react";
import { submitSourcingLead, type LeadFormState } from "@/app/actions/leads";
import { FieldError } from "@/components/ui";
import { track } from "@/lib/analytics";
import { SITE } from "@/lib/site";

export function SourcingForm() {
  const [state, action, pending] = useActionState<LeadFormState, FormData>(submitSourcingLead, {});
  const fired = useRef(false);
  useEffect(() => {
    if (state.ok && !fired.current) {
      fired.current = true;
      track("Lead", { lead_type: "sourcing" });
    }
  }, [state.ok]);
  const fe = state.fieldErrors ?? {};
  const v = state.values ?? {};

  if (state.ok) {
    return (
      <div role="status" className="border border-line bg-raised p-6 sm:p-8 rounded-2xl">
        <p className="eyebrow text-muted">Request logged</p>
        <p className="mt-2 font-display text-[40px] leading-[0.95]">WE&apos;RE ON THE HUNT</p>
        <p className="mt-3 text-[15px]">If we can find it, we&apos;ll come back to you with a price. No obligation either way.</p>
        <a href={SITE.instagramUrl} target="_blank" rel="noopener" className="btn mt-5">Follow {SITE.instagramHandle} ↗</a>
      </div>
    );
  }

  return (
    <form key={JSON.stringify(v)} action={action} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="r-name" className="label">Name</label>
          <input id="r-name" name="name" defaultValue={v.name} required autoComplete="name" className="field" aria-invalid={!!fe.name} />
          <FieldError message={fe.name} />
        </div>
        <div>
          <label htmlFor="r-email" className="label">Email</label>
          <input id="r-email" name="email" defaultValue={v.email} type="email" autoComplete="email" inputMode="email" className="field" aria-invalid={!!fe.email} aria-describedby="r-contact-help" />
          <FieldError message={fe.email} />
        </div>
        <div>
          <label htmlFor="r-ig" className="label">or Instagram handle</label>
          <input id="r-ig" name="instagram" defaultValue={v.instagram} placeholder="@yourhandle" autoCapitalize="none" autoCorrect="off" className="field" aria-describedby="r-contact-help" />
        </div>
        <p id="r-contact-help" className="-mt-2 text-[13px] text-muted sm:col-span-2">Give us at least one so we can reply. Email gets you a confirmation.</p>
        <div>
          <label htmlFor="r-brand" className="label">Brand</label>
          <input id="r-brand" name="brand" defaultValue={v.brand} required className="field" aria-invalid={!!fe.brand} />
          <FieldError message={fe.brand} />
        </div>
        <div>
          <label htmlFor="r-item" className="label">Item</label>
          <input id="r-item" name="item" defaultValue={v.item} required placeholder="Model, colourway, season" className="field" aria-invalid={!!fe.item} />
          <FieldError message={fe.item} />
        </div>
        <div>
          <label htmlFor="r-size" className="label">Size</label>
          <input id="r-size" name="size" defaultValue={v.size} required className="field" aria-invalid={!!fe.size} />
          <FieldError message={fe.size} />
        </div>
        <div>
          <label htmlFor="r-budget" className="label">Max budget (optional)</label>
          <input id="r-budget" name="maxBudget" defaultValue={v.maxBudget} placeholder="£" inputMode="decimal" className="field" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="r-notes" className="label">Notes (optional)</label>
          <textarea id="r-notes" name="notes" defaultValue={v.notes} rows={4} maxLength={1000} placeholder="Condition you'd accept, deadline, anything else" className="field" />
        </div>
      </div>
      <label className="check border-t border-line pt-4">
        <input type="checkbox" name="marketing" /> <span>Optional: email me Velq drops. Your request doesn&apos;t depend on this.</span>
      </label>
      {state.error && <p role="alert" className="border border-line bg-raised p-3 text-[14px] font-semibold rounded-2xl">{state.error}</p>}
      <button type="submit" disabled={pending} className="btn w-full sm:w-auto">{pending ? "Sending…" : "Find it for me"}</button>
    </form>
  );
}
