import type { Competition } from "@prisma/client";
import { Input, Select, Textarea, Submit } from "./ui";
import { penceToPounds } from "@/lib/admin/util";
import { toUkInput } from "@/lib/format";
import { STATUS_FLOW } from "@/lib/admin/competitions";

type Row = { label: string; value: string };
type Faq = { q: string; a: string };

export function CompetitionForm({ action, c, products, defaults }: { action: (fd: FormData) => Promise<void>; c?: Competition; products: { id: string; name: string }[]; defaults: { drawAt: Date } }) {
  const locked = Boolean(c && c.status !== "DRAFT");
  const spec = ((c?.specTable as Row[] | undefined) ?? []).concat(Array(3).fill({ label: "", value: "" }));
  const faq = ((c?.faq as Faq[] | undefined) ?? []).concat(Array(2).fill({ q: "", a: "" }));
  const options = [...(c?.skillOptions ?? []), "", "", "", ""].slice(0, Math.max(4, (c?.skillOptions.length ?? 0) + 1));
  const correctIdx = c ? c.skillOptions.indexOf(c.skillCorrectAnswer) : -1;
  const statuses = c ? STATUS_FLOW[c.status] : ["DRAFT"];
  const lockHint = locked ? "Locked — this competition is not a draft." : undefined;

  return (
    <form action={action} className="space-y-6">
      {locked && (
        <p className="border-2 border-gold bg-raised p-3 text-[13px] rounded-2xl">
          <strong>Rules locked.</strong> Price, cap, max per person, dates and the skill question can&apos;t change once a competition leaves DRAFT. Copy, photos and FAQ stay editable. A closed competition can never be reopened or extended.
        </p>
      )}
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="eyebrow mb-2">Prize & copy</legend>
        <Input label="Title" name="title" required defaultValue={c?.title} hint="Short name, e.g. Supreme x The North Face Shell Jacket" />
        <Input label="Page address (slug)" name="slug" defaultValue={c?.slug ?? ""} disabled={locked} hint={locked ? "Fixed once live" : "Blank = generated from the title"} />
        <Input label="Headline" name="headline" required defaultValue={c?.headline} wrapClass="sm:col-span-2" hint='e.g. WIN A SUPREME x THE NORTH FACE SHELL JACKET' />
        <Input label="Cash headline" name="cashHeadline" defaultValue={c?.cashHeadline ?? ""} hint="e.g. OR TAKE £400 CASH" />
        <Input label="Tagline" name="tagline" defaultValue={c?.tagline ?? ""} />
        <Input label="Value line" name="valueLine" defaultValue={c?.valueLine ?? ""} wrapClass="sm:col-span-2" hint='Real figures only. Never a "worth £x" claim.' />
        <Input label="Value screenshot path" name="valueScreenshot" defaultValue={c?.valueScreenshot ?? ""} hint="e.g. /prizes/stockx-shell.png" />
        <Select label="Linked stock product (optional)" name="stockProductId" defaultValue={c?.stockProductId ?? ""} options={[["", "None"], ...products.map((p) => [p.id, p.name] as [string, string])]} />
        <Input label="Prize name" name="prizeName" required defaultValue={c?.prizeName} wrapClass="sm:col-span-2" />
        <Textarea label="Prize description" name="prizeDescription" defaultValue={c?.prizeDescription} wrapClass="sm:col-span-2" rows={3} />
        <Textarea label="Winner's options (size / cash wording)" name="prizeOptionsText" defaultValue={c?.prizeOptionsText} wrapClass="sm:col-span-2" rows={3} />
        <Textarea label="Why this prize" name="whyCopy" defaultValue={c?.whyCopy} wrapClass="sm:col-span-2" rows={4} />
        <Input label="Disclaimer" name="disclaimer" defaultValue={c?.disclaimer} wrapClass="sm:col-span-2" hint="e.g. Velq Supply is not affiliated with or endorsed by Supreme or The North Face." />
      </fieldset>

      <fieldset>
        <legend className="eyebrow mb-2">Spec table</legend>
        <p className="mb-2 text-[12px] text-muted">Cash alternative, ticket price, max tickets, max per person and dates are added automatically from the rules below. Empty rows are ignored.</p>
        <div className="space-y-2">
          {spec.map((r, i) => (
            <div key={i} className="grid grid-cols-[1fr_2fr] gap-2">
              <input name="specLabel" defaultValue={r.label} placeholder="Label" className="field" aria-label={`Spec row ${i + 1} label`} />
              <input name="specValue" defaultValue={r.value} placeholder="Value" className="field" aria-label={`Spec row ${i + 1} value`} />
            </div>
          ))}
        </div>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-3">
        <legend className="eyebrow mb-2">Rules</legend>
        <Input label="Ticket price (£)" name="ticketPrice" required inputMode="decimal" defaultValue={penceToPounds(c?.ticketPricePence ?? 249)} disabled={locked} hint={lockHint} />
        <Input label="Ticket cap" name="ticketCap" type="number" min={1} required defaultValue={c?.ticketCap ?? 349} disabled={locked} />
        <Input label="Max per person" name="maxPerPerson" type="number" min={1} required defaultValue={c?.maxPerPerson ?? 35} disabled={locked} />
        <Input label="Cash alternative (£)" name="cashAlternative" inputMode="decimal" defaultValue={penceToPounds(c?.cashAlternativePence ?? 0)} />
        <Input label="Opens (UK time, optional)" name="opensAt" type="datetime-local" defaultValue={c?.opensAt ? toUkInput(c.opensAt) : ""} disabled={locked} />
        <Input label="Closes (UK time)" name="closesAt" type="datetime-local" required defaultValue={toUkInput(c?.closesAt ?? defaults.drawAt)} disabled={locked} />
        <Input label="Draw (UK time)" name="drawAt" type="datetime-local" required defaultValue={toUkInput(c?.drawAt ?? defaults.drawAt)} disabled={locked} />
      </fieldset>

      <fieldset>
        <legend className="eyebrow mb-2">Skill question</legend>
        <Input label="Question" name="skillQuestion" required defaultValue={c?.skillQuestion} disabled={locked} hint="Must genuinely require knowledge. Options are shuffled for each entrant." />
        <div className="mt-3 space-y-2">
          {options.map((o, i) => (
            <div key={i} className="flex items-center gap-2">
              <label className="flex items-center gap-1.5 text-[12px] font-bold uppercase">
                <input type="radio" name="skillCorrect" value={i} defaultChecked={i === correctIdx} disabled={locked} className="h-5 w-5 accent-gold" /> Correct
              </label>
              <input name="skillOption" defaultValue={o} placeholder={`Option ${i + 1}`} className="field disabled:bg-line/60" disabled={locked} aria-label={`Answer option ${i + 1}`} />
            </div>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="eyebrow mb-2">FAQ</legend>
        <div className="space-y-3">
          {faq.map((f, i) => (
            <div key={i} className="grid gap-2 border-l-4 border-line pl-3">
              <input name="faqQ" defaultValue={f.q} placeholder="Question" className="field" aria-label={`FAQ ${i + 1} question`} />
              <textarea name="faqA" defaultValue={f.a} placeholder="Answer" rows={2} className="field" aria-label={`FAQ ${i + 1} answer`} />
            </div>
          ))}
        </div>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="eyebrow mb-2">Publishing</legend>
        <Select label="Status" name="status" defaultValue={c?.status ?? "DRAFT"} options={statuses} hint="DRAFT → LIVE → CLOSED → (publish result) DRAWN. Closed can't go back to live." />
        <label className="check self-end pb-3"><input type="checkbox" name="isHero" defaultChecked={c?.isHero} /> <span>Homepage hero (only one at a time)</span></label>
      </fieldset>
      <Submit>{c ? "Save competition" : "Create draft"}</Submit>
    </form>
  );
}
