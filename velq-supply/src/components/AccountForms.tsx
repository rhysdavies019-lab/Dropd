"use client";
import { useActionState, useState } from "react";
import { updateProfile, updateSpendLimit, type AccountState } from "@/app/actions/account";

function Msg({ s }: { s: AccountState }) {
  if (s.error) return <p role="alert" className="text-[13px] font-semibold text-[#B00020]">{s.error}</p>;
  if (s.message) return <p role="status" className="text-[13px] font-semibold">{s.message}</p>;
  return null;
}

export function ProfileForm({ d }: { d: { firstName: string; lastName: string; phone: string; town: string; dob: string; dobLocked: boolean; entryWallOptIn: boolean; marketingOptIn: boolean } }) {
  const [s, action, pending] = useActionState<AccountState, FormData>(updateProfile, {});
  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="pf-first">First name</label><input id="pf-first" name="firstName" defaultValue={d.firstName} className="field" required /></div>
        <div><label className="label" htmlFor="pf-last">Last name</label><input id="pf-last" name="lastName" defaultValue={d.lastName} className="field" required /></div>
        <div><label className="label" htmlFor="pf-phone">Phone</label><input id="pf-phone" name="phone" type="tel" defaultValue={d.phone} className="field" /></div>
        <div><label className="label" htmlFor="pf-town">Town</label><input id="pf-town" name="town" defaultValue={d.town} className="field" /></div>
        <div>
          <label className="label" htmlFor="pf-dob">Date of birth</label>
          <input id="pf-dob" name="dob" type="date" defaultValue={d.dob} disabled={d.dobLocked} className="field disabled:opacity-60" />
          {d.dobLocked && <p className="mt-1 text-[12px] text-muted">Message us to correct your date of birth.</p>}
        </div>
      </div>
      <label className="check"><input type="checkbox" name="entryWallOptIn" defaultChecked={d.entryWallOptIn} /> <span>Show my first name on the live-draw entry wall</span></label>
      <label className="check"><input type="checkbox" name="marketingOptIn" defaultChecked={d.marketingOptIn} /> <span>Email me Velq drops and draws</span></label>
      <Msg s={s} />
      <button className="btn" disabled={pending}>Save details</button>
    </form>
  );
}

export function SpendLimitForm({ currentPounds, pending: pendingText }: { currentPounds: number; pending: string | null }) {
  const [s, action, busy] = useActionState<AccountState, FormData>(updateSpendLimit, {});
  const [v, setV] = useState(String(currentPounds));
  return (
    <form action={action} className="space-y-3">
      <label className="label" htmlFor="limit">Monthly competition spend limit (£)</label>
      <div className="flex gap-2">
        <input id="limit" name="limit" inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} className="field max-w-[160px]" />
        <button className="btn" disabled={busy}>Update</button>
      </div>
      <p className="text-[12px] text-muted">Lowering applies instantly. Raising takes effect after 24 hours.</p>
      {pendingText && <p className="text-[13px] font-semibold">{pendingText}</p>}
      <Msg s={s} />
    </form>
  );
}

export function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex gap-2">
      <input readOnly value={url} className="field flex-1 text-[13px]" aria-label="Your referral link" onFocus={(e) => e.currentTarget.select()} />
      <button
        type="button"
        className="btn"
        onClick={async () => {
          try {
            if (navigator.share) await navigator.share({ url, title: "Velq Supply" });
            else await navigator.clipboard.writeText(url);
            setCopied(true);
          } catch {}
        }}
      >
        {copied ? "Done" : "Share"}
      </button>
    </div>
  );
}
