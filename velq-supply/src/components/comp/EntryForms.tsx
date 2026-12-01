"use client";
import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { startEntry, submitAnswer, type EntryFormState } from "@/app/actions/entry";
import { gbp } from "@/lib/format";
import { cn } from "@/lib/cn";

type DetailsProps = {
  slug: string;
  qty: number;
  max: number;
  pricePence: number;
  defaults: { firstName: string; lastName: string; phone: string; dob: string; town: string };
  freeEntries: number;
  creditPence: number;
};

export function DetailsForm({ slug, qty: initialQty, max, pricePence, defaults, freeEntries, creditPence }: DetailsProps) {
  const [state, action, pending] = useActionState<EntryFormState, FormData>(startEntry, {});
  const [qty, setQty] = useState(Math.min(initialQty, max));
  const [mode, setMode] = useState<"paid" | "free">("paid");
  const total = mode === "free" ? 0 : qty * pricePence;
  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="mode" value={mode} />
      {freeEntries > 0 && (
        <fieldset className="grid grid-cols-2 gap-2">
          <legend className="label mb-2">Entry type</legend>
          {(["paid", "free"] as const).map((m) => (
            <button key={m} type="button" onClick={() => setMode(m)} aria-pressed={mode === m} className={cn("border p-3 text-left text-[14px] font-semibold rounded-2xl", mode === m ? "border-gold bg-gold/10 text-gold" : "border-line")}>
              {m === "paid" ? "Buy tickets" : `Use a free entry (${freeEntries} left)`}
            </button>
          ))}
        </fieldset>
      )}
      {mode === "paid" ? (
        <div>
          <label htmlFor="qty" className="label">Tickets</label>
          <div className="flex items-stretch gap-2">
            <div className="flex border border-line rounded-2xl">
              <button type="button" className="w-12 text-2xl" aria-label="One fewer" onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
              <input id="qty" name="qty" inputMode="numeric" value={qty} onChange={(e) => setQty(Math.max(1, Math.min(max, parseInt(e.target.value.replace(/\D/g, "") || "1", 10))))} className="tabular w-14 text-center font-display text-2xl outline-none" />
              <button type="button" className="w-12 text-2xl" aria-label="One more" onClick={() => setQty((q) => Math.min(max, q + 1))}>+</button>
            </div>
            <p className="flex items-center font-display text-[30px]">{gbp(total)}</p>
          </div>
          <p className="mt-1.5 text-[12px] text-muted">You can buy up to {max} more on this account.</p>
        </div>
      ) : (
        <input type="hidden" name="qty" value={1} />
      )}
      {mode === "paid" && creditPence > 0 && (
        <label className="check">
          <input type="checkbox" name="credit" /> <span>Use my site credit ({gbp(creditPence)})</span>
        </label>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="firstName" className="label">First name</label>
          <input id="firstName" name="firstName" required defaultValue={defaults.firstName} autoComplete="given-name" className="field" />
        </div>
        <div>
          <label htmlFor="lastName" className="label">Last name</label>
          <input id="lastName" name="lastName" required defaultValue={defaults.lastName} autoComplete="family-name" className="field" />
        </div>
        <div>
          <label htmlFor="phone" className="label">Phone</label>
          <input id="phone" name="phone" type="tel" required defaultValue={defaults.phone} autoComplete="tel" className="field" />
        </div>
        <div>
          <label htmlFor="dob" className="label">Date of birth</label>
          <input id="dob" name="dob" type="date" required defaultValue={defaults.dob} autoComplete="bday" className="field" max={new Date().toISOString().slice(0, 10)} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="town" className="label">Town (shown if you win)</label>
          <input id="town" name="town" defaultValue={defaults.town} autoComplete="address-level2" className="field" />
        </div>
      </div>
      <fieldset className="space-y-3">
        <legend className="sr-only">Eligibility</legend>
        <label className="check"><input type="checkbox" name="age" required /> <span>I am 18 or over</span></label>
        <label className="check"><input type="checkbox" name="uk" required /> <span>I live in the UK</span></label>
        <label className="check"><input type="checkbox" name="notStaff" required /> <span>I am not an employee of Velq Competitions Ltd or part of an employee&apos;s household</span></label>
        <label className="check"><input type="checkbox" name="terms" required /> <span>I accept the <Link href="/legal/terms" target="_blank" className="underline">competition terms</Link></span></label>
      </fieldset>
      {state.error && <p role="alert" className="border border-line bg-raised p-3 text-[14px] font-semibold rounded-2xl">{state.error}</p>}
      <button type="submit" disabled={pending} className="btn w-full">{pending ? "Checking…" : "Next — skill question"}</button>
    </form>
  );
}

export function QuestionForm({ slug, attemptId, qty, mode, credit, question, options, pricePence }: { slug: string; attemptId: string; qty: number; mode: string; credit: boolean; question: string; options: string[]; pricePence: number }) {
  const [state, action, pending] = useActionState<EntryFormState, FormData>(submitAnswer, {});
  const [choice, setChoice] = useState<string | null>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="attemptId" value={attemptId} />
      <input type="hidden" name="qty" value={qty} />
      <input type="hidden" name="mode" value={mode} />
      {credit && <input type="hidden" name="credit" value="1" />}
      <fieldset>
        <legend className="mb-5 font-display text-[clamp(1.8rem,6vw,2.8rem)] leading-[0.95]">{question}</legend>
        <div className="grid gap-2">
          {options.map((o, i) => (
            <label key={o} className={cn("flex cursor-pointer items-center gap-4 border p-4 text-[16px] font-semibold transition-colors rounded-2xl", choice === o ? "border-gold bg-gold text-base shadow-glow" : "border-line bg-surface hover:border-gold/50")}>
              <input type="radio" name="answer" value={o} required className="sr-only" onChange={() => setChoice(o)} />
              <span className="font-display text-[22px]">{String.fromCharCode(65 + i)}</span>
              {o}
            </label>
          ))}
        </div>
      </fieldset>
      {state.error && <p role="alert" className="border border-line bg-raised p-3 text-[14px] font-semibold rounded-2xl">{state.error}</p>}
      <button type="submit" disabled={pending || !choice} className="btn w-full">
        {pending ? "Checking…" : mode === "free" ? "Submit answer — use free entry" : `Submit answer — pay ${gbp(qty * pricePence)}`}
      </button>
      <p className="text-[12px] text-muted">Your answer is logged. A wrong answer means no payment and no entry. Payments are handled securely by Stripe.</p>
    </form>
  );
}
