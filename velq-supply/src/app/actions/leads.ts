"use server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { normaliseEmail, normaliseHandle } from "@/lib/format";
import { uploadImages, UploadError, MAX_UPLOAD_BYTES } from "@/lib/storage";
import { sendAdminLeadAlert, sendLeadConfirmation } from "@/lib/email/templates";

export type LeadFormState = { ok?: boolean; error?: string; fieldErrors?: Record<string, string>; values?: Record<string, string> };

/** Echo text fields back so React 19's post-action form reset doesn't wipe what the user typed. */
const valuesOf = (fd: FormData) => Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string")) as Record<string, string>;

const str = (max: number) => z.string().trim().max(max);
const opt = (max: number) => z.string().trim().max(max).optional().transform((v) => (v ? v : undefined));

function fieldErrors(err: z.ZodError) {
  const out: Record<string, string> = {};
  for (const i of err.issues) {
    const k = String(i.path[0] ?? "form");
    if (!out[k]) out[k] = i.message;
  }
  return out;
}

async function optIn(email: string | undefined, on: boolean, source: string) {
  if (!email || !on) return;
  await prisma.emailSubscriber.upsert({ where: { email_list: { email, list: "SHOP" } }, update: {}, create: { email, list: "SHOP", source } });
}

const sellSchema = z.object({
  name: str(80).min(2, "Enter your name."),
  email: z.string().trim().email("Enter a valid email so we can reply."),
  phone: opt(30),
  instagram: opt(60),
  brand: str(80).min(1, "Enter the brand."),
  item: str(160).min(2, "Tell us what the item is."),
  size: str(30).min(1, "Enter the size."),
  condition: z.enum(["Brand new with tags", "Brand new without tags", "Worn — excellent", "Worn — good", "Worn — fair"], { errorMap: () => ({ message: "Choose the condition." }) }),
  askingPrice: str(40).min(1, "Enter your asking price."),
  preference: z.enum(["SELL", "TRADE", "EITHER"], { errorMap: () => ({ message: "Choose sell, trade or either." }) }),
});

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/heic"];

/** Sell to Velq. Saves a lead, emails Rhys and the seller. Promises no price and no acceptance. */
export async function submitSellLead(_prev: LeadFormState, formData: FormData): Promise<LeadFormState> {
  const raw = Object.fromEntries([...formData.entries()].filter(([, v]) => typeof v === "string"));
  const parsed = sellSchema.safeParse(raw);
  if (!parsed.success) return { error: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error), values: valuesOf(formData) };

  const files = formData.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length > 6) return { error: "Up to 6 photos.", fieldErrors: { photos: "Up to 6 photos." }, values: valuesOf(formData) };
  if (files.some((f) => !IMAGE_TYPES.includes(f.type))) return { error: "Photos must be JPG, PNG, WEBP, AVIF or HEIC.", fieldErrors: { photos: "Photos must be JPG, PNG, WEBP, AVIF or HEIC." }, values: valuesOf(formData) };
  if (files.some((f) => f.size > MAX_UPLOAD_BYTES)) return { error: "Each photo must be under 10MB.", fieldErrors: { photos: "Each photo must be under 10MB." }, values: valuesOf(formData) };

  let photos: string[] = [];
  try {
    photos = await uploadImages(files, "leads", 6);
  } catch (e) {
    if (e instanceof UploadError) return { error: e.message, fieldErrors: { photos: e.message }, values: valuesOf(formData) };
    console.error(e);
    return { error: "Photo upload failed. Try again, or send fewer photos.", values: valuesOf(formData) };
  }

  const d = parsed.data;
  const email = normaliseEmail(d.email);
  const lead = await prisma.lead.create({
    data: {
      type: "SELL",
      name: d.name,
      email,
      phone: d.phone,
      instagram: d.instagram ? normaliseHandle(d.instagram) : undefined,
      brand: d.brand,
      item: d.item,
      size: d.size,
      condition: d.condition,
      askingPrice: d.askingPrice,
      preference: d.preference,
      photos,
    },
  });
  await optIn(email, formData.get("marketing") === "on", "sell-to-velq");
  await Promise.all([
    sendLeadConfirmation({ to: email, type: "SELL", item: `${d.brand} ${d.item}` }),
    sendAdminLeadAlert({
      type: "SELL",
      summary: [
        `${d.name} — ${email}${d.phone ? ` — ${d.phone}` : ""}${d.instagram ? ` — @${normaliseHandle(d.instagram)}` : ""}`,
        `${d.brand} ${d.item}, size ${d.size}, ${d.condition}`,
        `Asking: ${d.askingPrice} · Wants to: ${d.preference.toLowerCase()}`,
        `${photos.length} photo${photos.length === 1 ? "" : "s"} · Lead ${lead.id}`,
      ],
    }),
  ]);
  return { ok: true };
}

const sourcingSchema = z
  .object({
    name: str(80).min(2, "Enter your name."),
    email: z.union([z.string().trim().email("Enter a valid email."), z.literal("")]).optional(),
    instagram: opt(60),
    brand: str(80).min(1, "Enter the brand."),
    item: str(160).min(2, "Tell us what you're looking for."),
    size: str(30).min(1, "Enter the size."),
    maxBudget: opt(40),
    notes: opt(1000),
  })
  .refine((d) => Boolean(d.email) || Boolean(d.instagram), { message: "Give us an email or Instagram handle so we can reply.", path: ["email"] });

export async function submitSourcingLead(_prev: LeadFormState, formData: FormData): Promise<LeadFormState> {
  const parsed = sourcingSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error), values: valuesOf(formData) };
  const d = parsed.data;
  const email = d.email ? normaliseEmail(d.email) : undefined;
  const handle = d.instagram ? normaliseHandle(d.instagram) : undefined;
  const lead = await prisma.lead.create({
    data: { type: "SOURCING", status: "NEW", name: d.name, email, instagram: handle, brand: d.brand, item: d.item, size: d.size, maxBudget: d.maxBudget, notes: d.notes },
  });
  await optIn(email, formData.get("marketing") === "on", "sourcing");
  await Promise.all([
    email ? sendLeadConfirmation({ to: email, type: "SOURCING", item: `${d.brand} ${d.item}` }) : Promise.resolve(),
    sendAdminLeadAlert({
      type: "SOURCING",
      summary: [
        `${d.name}${email ? ` — ${email}` : ""}${handle ? ` — @${handle}` : ""}`,
        `${d.brand} ${d.item}, size ${d.size}`,
        `Max budget: ${d.maxBudget ?? "not given"}`,
        d.notes ? `Notes: ${d.notes}` : "No notes",
        `Lead ${lead.id}`,
      ],
    }),
  ]);
  return { ok: true };
}
