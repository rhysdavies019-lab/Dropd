import type { Giveaway } from "@prisma/client";
import { Input, Select, Textarea, Submit } from "./ui";
import { toUkInput } from "@/lib/format";
import { GIVEAWAY_FLOW } from "@/lib/admin/giveaways";

export function GiveawayForm({ action, g, defaults }: { action: (fd: FormData) => Promise<void>; g?: Giveaway; defaults: { drawAt: Date } }) {
  const locked = Boolean(g && g.status !== "DRAFT");
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <Input label="Title" name="title" required defaultValue={g?.title} />
      <Input label="Page address (slug)" name="slug" defaultValue={g?.slug ?? ""} disabled={locked} hint={locked ? "Fixed once live" : "Blank = from title"} />
      <Input label="Headline" name="headline" required defaultValue={g?.headline} wrapClass="sm:col-span-2" hint="e.g. WIN A FREE PAIR OF YEEZY SLIDES" />
      <Input label="Sub-headline" name="subheadline" defaultValue={g?.subheadline} wrapClass="sm:col-span-2" hint="e.g. FREE ENTRY. NO PURCHASE NEEDED. WINNER PICKS THEIR SIZE." />
      <Input label="Prize" name="prizeName" required defaultValue={g?.prizeName} wrapClass="sm:col-span-2" />
      <Textarea label="Description" name="description" defaultValue={g?.description} rows={3} wrapClass="sm:col-span-2" />
      <Input label="Disclaimer" name="disclaimer" defaultValue={g?.disclaimer} wrapClass="sm:col-span-2" />
      <Input label="Sizes offered (comma separated)" name="sizes" required defaultValue={g?.sizesOffered.join(", ")} wrapClass="sm:col-span-2" hint="Sizes entrants can pick. Winner chooses from stock held at close." />
      <Input label="Closes (UK time)" name="closesAt" type="datetime-local" required defaultValue={toUkInput(g?.closesAt ?? defaults.drawAt)} readOnly={locked} hint={locked ? "Locked once live" : undefined} />
      <Input label="Draw (UK time)" name="drawAt" type="datetime-local" required defaultValue={toUkInput(g?.drawAt ?? defaults.drawAt)} readOnly={locked} />
      <Input label="Instagram giveaway post URL" name="instagramPostUrl" type="url" defaultValue={g?.instagramPostUrl ?? ""} wrapClass="sm:col-span-2" placeholder="https://www.instagram.com/p/..." />
      <Select label="Status" name="status" defaultValue={g?.status ?? "DRAFT"} options={g ? GIVEAWAY_FLOW[g.status] : ["DRAFT"]} />
      <div className="sm:col-span-2"><Submit>{g ? "Save giveaway" : "Create draft"}</Submit></div>
    </form>
  );
}
