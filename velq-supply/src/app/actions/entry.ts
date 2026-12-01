"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { answerSkillAttempt, assertCanEnter, createSkillAttempt, EntryError } from "@/lib/entries";
import { createTicketCheckout, stripeCheckoutGateway } from "@/lib/checkout";
import { allocateRewardTicket } from "@/lib/fulfilment";
import { AllocationRefusal } from "@/lib/allocation";
import { stripe } from "@/lib/stripe";
import { ageOn } from "@/lib/format";
import { devCheckoutGateway, devCompletePayment, devPaymentsEnabled } from "@/lib/dev-payments";

export type EntryFormState = { error?: string };

const detailsSchema = z.object({
  slug: z.string(),
  qty: z.coerce.number().int().min(1),
  firstName: z.string().trim().min(1, "Enter your first name.").max(60),
  lastName: z.string().trim().min(1, "Enter your last name.").max(60),
  phone: z.string().trim().min(7, "Enter your phone number.").max(30),
  dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter your date of birth."),
  town: z.string().trim().max(60).optional(),
  age: z.literal("on", { errorMap: () => ({ message: "Confirm you are 18 or over." }) }),
  uk: z.literal("on", { errorMap: () => ({ message: "Confirm you live in the UK." }) }),
  terms: z.literal("on", { errorMap: () => ({ message: "Accept the competition terms to continue." }) }),
  notStaff: z.literal("on", { errorMap: () => ({ message: "Employees and their households can't enter." }) }),
  mode: z.enum(["paid", "free"]).default("paid"),
  credit: z.string().optional(),
});

/** Step 1: details + eligibility. Records DOB, rejects under-18s, then serves a logged skill question. */
export async function startEntry(_prev: EntryFormState, formData: FormData): Promise<EntryFormState> {
  const parsed = detailsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const d = parsed.data;
  const user = await requireUser(`/competitions/${d.slug}/enter?qty=${d.qty}`);
  const dob = new Date(`${d.dob}T00:00:00Z`);
  if (Number.isNaN(dob.getTime()) || dob > new Date()) return { error: "Enter a valid date of birth." };
  if (ageOn(dob) < 18) return { error: "Sorry — you must be 18 or over to enter. You have not been charged." };

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { firstName: d.firstName, lastName: d.lastName, phone: d.phone, dob, town: d.town || user.town },
  });
  const competition = await prisma.competition.findUnique({ where: { slug: d.slug } });
  if (!competition) return { error: "Competition not found." };
  const free = d.mode === "free";
  if (free && updated.freeEntryCredits < 1) return { error: "You don't have any free entries." };

  let attemptId: string;
  try {
    await assertCanEnter(prisma, { user: updated, competition, qty: free ? 1 : d.qty, paid: !free });
    attemptId = (await createSkillAttempt(prisma, updated, competition)).id;
  } catch (e) {
    if (e instanceof EntryError) return { error: e.message };
    throw e;
  }
  redirect(`/competitions/${d.slug}/enter?attempt=${attemptId}&qty=${free ? 1 : d.qty}&mode=${d.mode}${d.credit === "on" ? "&credit=1" : ""}`);
}

const answerSchema = z.object({
  slug: z.string(),
  attemptId: z.string(),
  qty: z.coerce.number().int().min(1),
  mode: z.enum(["paid", "free"]).default("paid"),
  credit: z.string().optional(),
  answer: z.string({ required_error: "Choose an answer." }).min(1, "Choose an answer."),
});

/** Step 2: the skill question. Wrong → no payment, no entry. Right → Stripe Checkout (or a free reward entry). */
export async function submitAnswer(_prev: EntryFormState, formData: FormData): Promise<EntryFormState> {
  const parsed = answerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const d = parsed.data;
  const user = await requireUser(`/competitions/${d.slug}`);
  const competition = await prisma.competition.findUnique({ where: { slug: d.slug } });
  if (!competition) return { error: "Competition not found." };

  let url: string | null = null;
  try {
    const { correct } = await answerSkillAttempt(prisma, { attemptId: d.attemptId, userId: user.id, answer: d.answer });
    if (!correct) redirect(`/competitions/${d.slug}/enter?wrong=1`);
    if (d.mode === "free") {
      const [number] = await allocateRewardTicket(prisma, { userId: user.id, competitionId: competition.id, attemptId: d.attemptId });
      redirect(`/checkout/success?reward=${competition.slug}&n=${number}`);
    }
    const fresh = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    const dev = devPaymentsEnabled();
    const { order, url: checkoutUrl } = await createTicketCheckout(prisma, dev ? devCheckoutGateway : stripeCheckoutGateway(stripe()), {
      user: fresh,
      competition,
      qty: d.qty,
      attemptId: d.attemptId,
      useCredit: d.credit === "1",
    });
    if (dev) await devCompletePayment(order.id);
    url = checkoutUrl;
  } catch (e) {
    if (e instanceof EntryError || e instanceof AllocationRefusal) return { error: e.message };
    throw e;
  }
  if (!url) return { error: "Couldn't start checkout. Try again." };
  redirect(url);
}
