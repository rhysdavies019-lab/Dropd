import type { Product } from "@prisma/client";
import { Input, Select, Textarea, Submit, Badge } from "./ui";
import { penceToPounds } from "@/lib/admin/util";

export function ProductForm({ action, product }: { action: (fd: FormData) => Promise<void>; product?: Product }) {
  const p = product;
  return (
    <form action={action} className="space-y-5">
      {p && !p.quantityConfirmed && (
        <div className="border-2 border-gold bg-raised p-3 text-[14px] rounded-2xl">
          <Badge tone="gold">Unconfirmed</Badge> <strong>Quantities are UNCONFIRMED.</strong> Re-count the stock and update each size before publishing.
          <label className="check mt-3"><input type="checkbox" name="recounted" /> <span>I have re-counted this stock and the quantities below are correct.</span></label>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Name" name="name" required defaultValue={p?.name} wrapClass="sm:col-span-2" />
        <Input label="Brand" name="brand" required defaultValue={p?.brand} hint="e.g. Supreme, adidas / Yeezy — drives Shop by Brand" />
        <Input label="Collab partner (optional)" name="collab" defaultValue={p?.collab ?? ""} hint="e.g. The North Face" />
        <Input label="Model / style code" name="model" defaultValue={p?.model ?? ""} />
        <Input label="Colour" name="colour" defaultValue={p?.colour ?? ""} />
        <Input label="Material" name="material" defaultValue={p?.material ?? ""} hint="Leave blank to hide the row" />
        <Select label="Condition" name="condition" defaultValue={p?.condition ?? "BRAND_NEW"} options={[["BRAND_NEW", "Brand new"], ["PRE_OWNED", "Pre-owned"]]} />
        <Input label="Included" name="included" defaultValue={p?.included ?? ""} hint="e.g. Original bag and tags — blank hides the row" wrapClass="sm:col-span-2" />
        <Input label="Price (£)" name="price" required inputMode="decimal" defaultValue={penceToPounds(p?.pricePence) || ""} hint="Sizes can override this with their own price" />
        <Select
          label="Status"
          name="status"
          defaultValue={p?.status ?? "DRAFT"}
          options={p ? [["DRAFT", "Draft (hidden)"], ["LIVE", "Live"], ["SOLD", "Sold"], ["ARCHIVED", "Archived (hidden)"]] : [["DRAFT", "Draft (hidden)"]]}
          hint="Drafts and archived products never appear in the shop, search or collections"
        />
        <Input label="Page address (slug)" name="slug" defaultValue={p?.slug ?? ""} hint="Leave blank to generate from the name" wrapClass="sm:col-span-2" />
        <Textarea label="Description" name="description" rows={5} defaultValue={p?.description ?? ""} wrapClass="sm:col-span-2" />
      </div>
      <fieldset className="border border-line p-4 rounded-2xl">
        <legend className="eyebrow px-1">Authenticity notes</legend>
        <div className="grid gap-4 sm:grid-cols-3">
          <Input label="Checked by" name="authChecker" defaultValue={p?.authChecker ?? ""} hint="e.g. CheckCheck, Legit App, in hand" />
          <Input label="Check date" name="authDate" type="date" defaultValue={p?.authDate ? p.authDate.toISOString().slice(0, 10) : ""} />
          <Input label="Result" name="authResult" defaultValue={p?.authResult ?? ""} />
        </div>
        <label className="check mt-3"><input type="checkbox" name="showAuthNotes" defaultChecked={p?.showAuthNotes} /> <span>Show these notes on the product page</span></label>
      </fieldset>
      <Submit>{p ? "Save product" : "Create draft"}</Submit>
    </form>
  );
}
