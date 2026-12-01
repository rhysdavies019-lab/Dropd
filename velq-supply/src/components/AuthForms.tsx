"use client";
import Link from "next/link";
import { useActionState } from "react";
import { forgotPassword, login, register, resetPassword, type AuthState } from "@/app/actions/auth";

function Msg({ state }: { state: AuthState }) {
  if (state.error) return <p role="alert" className="border border-line bg-raised p-3 text-[14px] font-semibold rounded-2xl">{state.error}</p>;
  if (state.message) return <p role="status" className="border border-line bg-raised p-3 text-[14px] font-semibold rounded-2xl">{state.message}</p>;
  return null;
}

export function LoginForm({ next, devMode }: { next: string; devMode: boolean }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(login, {});
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" name="email" type="email" required autoComplete="email" className="field" />
      </div>
      <div>
        <label htmlFor="password" className="label">Password</label>
        <input id="password" name="password" type="password" required autoComplete="current-password" className="field" />
      </div>
      {devMode && <p className="text-[12px] text-muted">Dev mode: any password works (Supabase not configured).</p>}
      <Msg state={state} />
      <button className="btn w-full" disabled={pending}>{pending ? "Logging in…" : "Log in"}</button>
      <div className="flex justify-between text-[14px]">
        <Link href={`/register?next=${encodeURIComponent(next)}`} className="underline">Create an account</Link>
        <Link href="/forgot-password" className="underline">Forgot password?</Link>
      </div>
    </form>
  );
}

export function RegisterForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(register, {});
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="firstName" className="label">First name</label>
          <input id="firstName" name="firstName" required autoComplete="given-name" className="field" />
        </div>
        <div>
          <label htmlFor="lastName" className="label">Last name</label>
          <input id="lastName" name="lastName" required autoComplete="family-name" className="field" />
        </div>
      </div>
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" name="email" type="email" required autoComplete="email" className="field" />
      </div>
      <div>
        <label htmlFor="password" className="label">Password (8+ characters)</label>
        <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className="field" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="phone" className="label">Phone</label>
          <input id="phone" name="phone" type="tel" autoComplete="tel" className="field" />
        </div>
        <div>
          <label htmlFor="dob" className="label">Date of birth</label>
          <input id="dob" name="dob" type="date" autoComplete="bday" className="field" />
        </div>
      </div>
      <p className="text-[12px] text-muted">You need to be 18+ to enter paid competitions. We check your date of birth at entry and ID before any prize is released.</p>
      <label className="check text-[13px]">
        <input type="checkbox" name="marketing" /> <span>Optional: email me Velq drops and draws. You can enter without this.</span>
      </label>
      <Msg state={state} />
      <button className="btn w-full" disabled={pending}>{pending ? "Creating…" : "Create account"}</button>
      <p className="text-[14px]">Already have one? <Link href={`/login?next=${encodeURIComponent(next)}`} className="underline">Log in</Link></p>
      <p className="text-[12px] text-muted">By creating an account you agree to our <Link href="/legal/privacy" className="underline">privacy policy</Link>.</p>
    </form>
  );
}

export function ForgotForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(forgotPassword, {});
  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" name="email" type="email" required autoComplete="email" className="field" />
      </div>
      <Msg state={state} />
      <button className="btn w-full" disabled={pending}>Send reset link</button>
    </form>
  );
}

export function ResetForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(resetPassword, {});
  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="password" className="label">New password</label>
        <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className="field" />
      </div>
      <Msg state={state} />
      <button className="btn w-full" disabled={pending}>Save password</button>
    </form>
  );
}
