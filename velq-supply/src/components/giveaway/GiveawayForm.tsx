"use client";
import { useActionState, useEffect, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { enterGiveawayAction, type GiveawayFormState } from "@/app/actions/giveaway";
import { track } from "@/lib/analytics";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/cn";

type Props = { giveawayId: string; slug: string; sizes: string[]; ageRule: string; tone?: "light" | "dark"; compact?: boolean; mainDrawHref?: string };

export function GiveawayForm({ giveawayId, slug, sizes, ageRule, tone = "dark", compact, mainDrawHref = "/competitions" }: Props) {
  const [state, action, pending] = useActionState<GiveawayFormState, FormData>(enterGiveawayAction, {});
  const reduce = useReducedMotion();
  const fired = useRef(false);
  const light = tone === "light";

  useEffect(() => {
    if (state.ok && !fired.current) {
      fired.current = true;
      track("Lead", { lead_type: "giveaway", content_name: slug });
    }
  }, [state.ok, slug]);

  if (state.ok) {
    return (
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className={cn("border-2 p-6 rounded-2xl", light ? "border-line bg-surface text-fg" : "border-line bg-raised")}
        role="status"
      >
        <p className="eyebrow text-muted">Entry confirmed</p>
        <p className="mt-2 font-display text-[40px] leading-[0.95]">YOU ARE IN — NOW TAG 2 FRIENDS AND SHARE THE POST</p>
        <p className="mt-3 text-[14px]">Check your inbox for your confirmation{state.name ? `, ${state.name}` : ""}. Make sure you follow {SITE.instagramHandle} — we check before the draw.</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <a href={state.instagramPostUrl || SITE.instagramUrl} target="_blank" rel="noopener" className="btn">
            {state.instagramPostUrl ? "Open the giveaway post" : `Open ${SITE.instagramHandle}`}
          </a>
          <Link href={mainDrawHref} className="btn btn-ghost">
            See the main draw
          </Link>
        </div>
      </motion.div>
    );
  }

  const v = state.values;
  const fieldCls = cn("field", light && "border-line bg-raised text-fg placeholder:text-fg/50");
  const labelCls = cn("label", light && "text-fg");
  return (
    <form action={action} key={state.error ? JSON.stringify(v) : "fresh"} className={cn("space-y-4", light ? "text-fg" : "text-fg")} noValidate={false}>
      <input type="hidden" name="giveawayId" value={giveawayId} />
      <p className="eyebrow">Step 1 — your details</p>
      <div className={cn("grid gap-3", !compact && "sm:grid-cols-2")}>
        <div>
          <label htmlFor="ga-name" className={labelCls}>Name</label>
          <input id="ga-name" name="name" defaultValue={v?.name} required autoComplete="name" className={fieldCls} />
        </div>
        <div>
          <label htmlFor="ga-email" className={labelCls}>Email</label>
          <input id="ga-email" name="email" defaultValue={v?.email} type="email" required autoComplete="email" inputMode="email" className={fieldCls} />
        </div>
        <div>
          <label htmlFor="ga-ig" className={labelCls}>Instagram handle</label>
          <input id="ga-ig" name="instagram" defaultValue={v?.instagram} required placeholder="@yourhandle" autoCapitalize="none" autoCorrect="off" className={fieldCls} />
        </div>
        <div>
          <label htmlFor="ga-size" className={labelCls}>UK size you&apos;d pick</label>
          <select id="ga-size" name="size" required defaultValue={v?.size ?? ""} className={fieldCls}>
            <option value="" disabled>Choose size</option>
            {sizes.map((s) => (
              <option key={s} value={s}>UK {s}</option>
            ))}
          </select>
        </div>
      </div>
      <p className="eyebrow pt-1">Step 2 — follow {SITE.instagramHandle}</p>
      <a href={SITE.instagramUrl} target="_blank" rel="noopener" className={cn("btn w-full sm:w-auto", light ? "btn-ghost-light" : "btn-ghost")}>
        Follow on Instagram ↗
      </a>
      <p className="eyebrow pt-1">Step 3 — tag 2 friends and share the giveaway post</p>
      <fieldset className="space-y-2.5 pt-1">
        <legend className="sr-only">Confirm eligibility</legend>
        <label className="check"><input type="checkbox" name="age" defaultChecked={v?.age} required /> <span>{ageRule}</span></label>
        <label className="check"><input type="checkbox" name="uk" defaultChecked={v?.uk} required /> <span>I live in the UK</span></label>
        <label className="check"><input type="checkbox" name="followed" defaultChecked={v?.followed} required /> <span>I follow {SITE.instagramHandle} on Instagram</span></label>
        <label className="check"><input type="checkbox" name="terms" defaultChecked={v?.terms} required /> <span>I accept the <Link href="/legal/giveaway-terms" className="underline" target="_blank">Giveaway Terms</Link></span></label>
        <label className={cn("check border-t pt-3", light ? "border-fg/20" : "border-line")}>
          <input type="checkbox" name="marketing" defaultChecked={v?.marketing} /> <span>Optional: email me Velq drops and draws. Your entry doesn&apos;t depend on this.</span>
        </label>
      </fieldset>
      {state.error && (
        <p role="alert" className={cn("border-2 p-3 text-[14px] font-semibold rounded-2xl", light ? "border-gold text-fg" : "border-line bg-raised")}>
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className={cn("btn w-full", light && "btn-light")}>
        {pending ? "Entering…" : "Enter free"}
      </button>
      <p className={cn("text-[12px]", light ? "text-fg/60" : "text-muted")}>No payment. No card. One entry per person (checked on email and Instagram handle).</p>
    </form>
  );
}
