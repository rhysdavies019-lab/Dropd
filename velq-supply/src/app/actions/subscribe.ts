"use server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { normaliseEmail } from "@/lib/format";

export type FormState = { ok?: boolean; error?: string; message?: string; fieldErrors?: Record<string, string> };

const schema = z.object({
  email: z.string().trim().email("Enter a valid email."),
  list: z.enum(["COMPETITION", "GIVEAWAY", "SHOP", "DROP_LIST"]).default("DROP_LIST"),
  consent: z.literal("on", { errorMap: () => ({ message: "Tick the box so we're allowed to email you." }) }),
  source: z.string().max(80).optional(),
});

/** Email capture. Each list is separate and never merged without consent. */
export async function subscribe(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form." };
  const email = normaliseEmail(parsed.data.email);
  await prisma.emailSubscriber.upsert({
    where: { email_list: { email, list: parsed.data.list } },
    update: {},
    create: { email, list: parsed.data.list, source: parsed.data.source },
  });
  return { ok: true, message: "You're on the list. First to know, every drop." };
}
