"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { compressInput, UPLOAD_BUDGET_BYTES } from "@/lib/compress-image";
import { submitSellLead, type LeadFormState } from "@/app/actions/leads";
import { FieldError } from "@/components/ui";
import { track } from "@/lib/analytics";
import { SITE } from "@/lib/site";

const CONDITIONS = ["Brand new with tags", "Brand new without tags", "Worn — excellent", "Worn — good", "Worn — fair"];

export function SellForm() {
  const [state, action, pending] = useActionState<LeadFormState, FormData>(submitSellLead, {});
  const [photoCount, setPhotoCount] = useState(0);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);
  const fired = useRef(false);
  useEffect(() => {
    if (state.ok && !fired.current) {
      fired.current = true;
      track("Lead", { lead_type: "sell_to_velq" });
    }
  }, [state.ok]);
  const fe = state.fieldErrors ?? {};
  const v = state.values ?? {};

  if (state.ok) {
    return (
      <div role="status" className="border-2 border-ink bg-cream p-6 sm:p-8">
        <p className="eyebrow text-smoke">Request received</p>
        <p className="mt-2 font-display text-[40px] leading-[0.95]">GOT IT — WE&apos;LL BE IN TOUCH</p>
        <p className="mt-3 text-[15px]">We reply within 2 working days. Check your inbox for a confirmation. We don&apos;t promise a price, or that we&apos;ll buy, until we&apos;ve looked properly.</p>
        <a href={SITE.instagramUrl} target="_blank" rel="noopener" className="btn mt-5">Follow {SITE.instagramHandle} ↗</a>
      </div>
    );
  }

  return (
    <form key={JSON.stringify(v)} action={action} className="space-y-5" encType="multipart/form-data">
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="eyebrow mb-3 sm:col-span-2">Your details</legend>
        <div>
          <label htmlFor="s-name" className="label">Name</label>
          <input id="s-name" name="name" defaultValue={v.name} required autoComplete="name" className="field" aria-invalid={!!fe.name} />
          <FieldError message={fe.name} />
        </div>
        <div>
          <label htmlFor="s-email" className="label">Email</label>
          <input id="s-email" name="email" defaultValue={v.email} type="email" required autoComplete="email" inputMode="email" className="field" aria-invalid={!!fe.email} />
          <FieldError message={fe.email} />
        </div>
        <div>
          <label htmlFor="s-phone" className="label">Phone (optional)</label>
          <input id="s-phone" name="phone" defaultValue={v.phone} type="tel" autoComplete="tel" className="field" />
        </div>
        <div>
          <label htmlFor="s-ig" className="label">Instagram (optional)</label>
          <input id="s-ig" name="instagram" defaultValue={v.instagram} placeholder="@yourhandle" autoCapitalize="none" autoCorrect="off" className="field" />
        </div>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="eyebrow mb-3 sm:col-span-2">The piece</legend>
        <div>
          <label htmlFor="s-brand" className="label">Brand</label>
          <input id="s-brand" name="brand" defaultValue={v.brand} required placeholder="e.g. Supreme" className="field" aria-invalid={!!fe.brand} />
          <FieldError message={fe.brand} />
        </div>
        <div>
          <label htmlFor="s-item" className="label">Item</label>
          <input id="s-item" name="item" defaultValue={v.item} required placeholder="Model, colourway, season" className="field" aria-invalid={!!fe.item} />
          <FieldError message={fe.item} />
        </div>
        <div>
          <label htmlFor="s-size" className="label">Size</label>
          <input id="s-size" name="size" defaultValue={v.size} required placeholder="e.g. L or UK 9" className="field" aria-invalid={!!fe.size} />
          <FieldError message={fe.size} />
        </div>
        <div>
          <label htmlFor="s-cond" className="label">Condition</label>
          <select id="s-cond" name="condition" required defaultValue={v.condition ?? ""} className="field" aria-invalid={!!fe.condition}>
            <option value="" disabled>Choose condition</option>
            {CONDITIONS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <FieldError message={fe.condition} />
        </div>
        <div>
          <label htmlFor="s-price" className="label">Asking price</label>
          <input id="s-price" name="askingPrice" defaultValue={v.askingPrice} required placeholder="£" inputMode="decimal" className="field" aria-invalid={!!fe.askingPrice} />
          <FieldError message={fe.askingPrice} />
        </div>
        <div>
          <span className="label" id="s-pref-label">You want to</span>
          <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-labelledby="s-pref-label">
            {[["SELL", "Sell"], ["TRADE", "Trade"], ["EITHER", "Either"]].map(([v, l]) => (
              <label key={v} className="relative cursor-pointer">
                <input type="radio" name="preference" value={v} required defaultChecked={(state.values?.preference ?? "SELL") === v} className="peer sr-only" />
                <span className="flex min-h-[48px] items-center justify-center border-2 border-ink/30 text-[13px] font-extrabold uppercase tracking-[0.12em] peer-checked:border-ink peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-gold" style={{ fontStretch: "125%" }}>
                  {l}
                </span>
              </label>
            ))}
          </div>
          <FieldError message={fe.preference} />
        </div>
      </fieldset>

      <div>
        <label htmlFor="s-photos" className="label">Photos — up to 6</label>
        <input
          id="s-photos"
          name="photos"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,image/heic"
          multiple
          className="field cursor-pointer file:mr-3 file:border-0 file:bg-ink file:px-3 file:py-2 file:text-[12px] file:font-bold file:uppercase file:text-paper"
          aria-describedby="s-photos-help"
          onChange={async (e) => {
            const input = e.currentTarget;
            const count = input.files?.length ?? 0;
            setPhotoCount(count);
            if (count > 6) return setPhotoError("Up to 6 photos — choose fewer.");
            setPhotoError(null);
            setPreparing(true);
            const total = await compressInput(input);
            setPreparing(false);
            setPhotoError(total > UPLOAD_BUDGET_BYTES ? "Those photos are still too big to send together. Choose fewer, or send JPGs." : null);
          }}
        />
        <p id="s-photos-help" className="mt-1.5 text-[13px] text-smoke">
          Front, back, labels, tags and any flaws. {photoCount > 0 && (preparing ? "Preparing photos…" : `${photoCount} selected.`)}
        </p>
        <FieldError message={photoError ?? fe.photos} />
      </div>

      <label className="check border-t border-ink/15 pt-4">
        <input type="checkbox" name="marketing" /> <span>Optional: email me Velq drops. Your request doesn&apos;t depend on this.</span>
      </label>

      {state.error && <p role="alert" className="border-2 border-ink bg-cream p-3 text-[14px] font-semibold">{state.error}</p>}
      <button type="submit" disabled={pending || preparing || Boolean(photoError)} className="btn w-full sm:w-auto">
        {pending ? "Sending…" : "Send to Velq"}
      </button>
      <p className="text-[13px] text-smoke">We reply within 2 working days. Sending this doesn&apos;t commit you — or us — to anything.</p>
    </form>
  );
}
