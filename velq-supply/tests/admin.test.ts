import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { createCompetition, deleteCompetition, lockedChanges, publishCompetitionResult, recordWinningTicket, updateCompetition, type CompetitionInput } from "@/lib/admin/competitions";
import { addVariant, archiveProduct, createProduct, deleteProductPermanently, removeVariant, setVariantStock, updateProduct, type ProductInput } from "@/lib/admin/products";
import { updateGiveaway, publishGiveawayResult } from "@/lib/admin/giveaways";
import { AdminError, poundsToPence, toCsv } from "@/lib/admin/util";
import { makeCompetition, makeUser, resetDb } from "./helpers";

beforeEach(resetDb);

function inputFrom(c: Awaited<ReturnType<typeof makeCompetition>>, over: Partial<CompetitionInput> = {}): CompetitionInput {
  return {
    title: c.title,
    headline: c.headline,
    prizeName: c.prizeName,
    prizeDescription: c.prizeDescription,
    prizeOptionsText: c.prizeOptionsText,
    disclaimer: c.disclaimer,
    whyCopy: c.whyCopy,
    specTable: [],
    faq: [],
    ticketPricePence: c.ticketPricePence,
    ticketCap: c.ticketCap,
    maxPerPerson: c.maxPerPerson,
    cashAlternativePence: c.cashAlternativePence,
    opensAt: c.opensAt,
    closesAt: c.closesAt,
    drawAt: c.drawAt,
    skillQuestion: c.skillQuestion,
    skillOptions: c.skillOptions,
    skillCorrectAnswer: c.skillCorrectAnswer,
    isHero: c.isHero,
    status: c.status,
    ...over,
  };
}

describe("competition rule lock", () => {
  it("a LIVE competition's price, cap, max, dates and skill question cannot change", async () => {
    const c = await makeCompetition();
    const later = new Date(c.closesAt.getTime() + 86400_000);
    for (const over of [
      { ticketPricePence: 199 },
      { ticketCap: 500 },
      { maxPerPerson: 50 },
      { closesAt: later, drawAt: later },
      { drawAt: later },
      { skillQuestion: "Easier question?" },
      { skillOptions: ["VF Corporation", "Nike", "Adidas", "Kering"] },
    ] as Partial<CompetitionInput>[]) {
      await expect(updateCompetition(prisma, c.id, inputFrom(c, over))).rejects.toThrow(/locked/);
    }
    const after = await prisma.competition.findUniqueOrThrow({ where: { id: c.id } });
    expect(after.ticketPricePence).toBe(249);
    expect(after.ticketCap).toBe(349);
  });

  it("copy and FAQ stay editable while live", async () => {
    const c = await makeCompetition();
    await updateCompetition(prisma, c.id, inputFrom(c, { headline: "NEW HEADLINE", faq: [{ q: "Q?", a: "A." }] }));
    const after = await prisma.competition.findUniqueOrThrow({ where: { id: c.id } });
    expect(after.headline).toBe("NEW HEADLINE");
    expect(after.faq).toEqual([{ q: "Q?", a: "A." }]);
  });

  it("drafts can change their rules freely", async () => {
    const c = await makeCompetition({ status: "DRAFT", liveAt: null });
    expect(lockedChanges(c, inputFrom(c, { ticketPricePence: 199 }))).toEqual([]);
    await updateCompetition(prisma, c.id, inputFrom(c, { ticketPricePence: 199, ticketCap: 100 }));
    expect((await prisma.competition.findUniqueOrThrow({ where: { id: c.id } })).ticketPricePence).toBe(199);
  });

  it("a closed or drawn competition can never be reopened or extended", async () => {
    for (const status of ["CLOSED", "DRAWN"] as const) {
      const c = await makeCompetition({ status });
      await expect(updateCompetition(prisma, c.id, inputFrom(c, { status: "LIVE" }))).rejects.toThrow(/can't be reopened/);
      await expect(updateCompetition(prisma, c.id, inputFrom(c, { closesAt: new Date(c.closesAt.getTime() + 3600_000), drawAt: new Date(c.drawAt.getTime() + 3600_000) }))).rejects.toThrow(/locked/);
    }
    const live = await makeCompetition();
    await expect(updateCompetition(prisma, live.id, inputFrom(live, { status: "DRAFT" }))).rejects.toThrow(AdminError);
  });

  it("going LIVE stamps liveAt; the correct answer must be one of the options", async () => {
    const c = await makeCompetition({ status: "DRAFT", liveAt: null });
    await expect(updateCompetition(prisma, c.id, inputFrom(c, { skillCorrectAnswer: "Not an option" }))).rejects.toThrow(/correct answer/);
    await updateCompetition(prisma, c.id, inputFrom(c, { status: "LIVE" }));
    expect((await prisma.competition.findUniqueOrThrow({ where: { id: c.id } })).liveAt).not.toBeNull();
  });

  it("only one hero competition at a time", async () => {
    const a = await makeCompetition({ isHero: true });
    const b = await createCompetition(prisma, inputFrom(a, { status: "DRAFT", isHero: true, title: "Second" }));
    expect((await prisma.competition.findUniqueOrThrow({ where: { id: a.id } })).isHero).toBe(false);
    expect(b.isHero).toBe(true);
  });

  it("a competition with entries can't be deleted; an empty draft can", async () => {
    const draft = await makeCompetition({ status: "DRAFT" });
    await deleteCompetition(prisma, draft.id);
    expect(await prisma.competition.findUnique({ where: { id: draft.id } })).toBeNull();
    const live = await makeCompetition();
    await expect(deleteCompetition(prisma, live.id)).rejects.toThrow(/Only a DRAFT/);
    const withEntry = await makeCompetition({ status: "DRAFT" });
    const u = await makeUser();
    await prisma.ticket.create({ data: { competitionId: withEntry.id, number: 1, userId: u.id, source: "PAID" } });
    await expect(deleteCompetition(prisma, withEntry.id)).rejects.toThrow(/entries/);
  });

  it("results publish only after close, with a recorded winning ticket, and are logged", async () => {
    const u = await makeUser({ firstName: "Jamie", town: "Chepstow" });
    const open = await makeCompetition();
    await prisma.ticket.create({ data: { competitionId: open.id, number: 1, userId: u.id, source: "PAID" } });
    await recordWinningTicket(prisma, open.id, 1, "admin@test");
    await expect(publishCompetitionResult(prisma, open.id, { firstName: "Jamie", town: "Chepstow", actor: "admin@test" })).rejects.toThrow(/after the competition has closed/);
    const closed = await makeCompetition({ status: "CLOSED", closesAt: new Date(Date.now() - 1000), drawAt: new Date(Date.now() - 500) });
    await prisma.ticket.create({ data: { competitionId: closed.id, number: 1, userId: u.id, source: "PAID" } });
    await expect(publishCompetitionResult(prisma, closed.id, { firstName: "X", town: "", actor: "a" })).rejects.toThrow(/Record the winning ticket/);
    await expect(recordWinningTicket(prisma, closed.id, 99, "a")).rejects.toThrow(/wasn't allocated/);
    const rec = await recordWinningTicket(prisma, closed.id, 1, "a");
    expect(rec.winnerFirstName).toBe("Jamie");
    const pub = await publishCompetitionResult(prisma, closed.id, { firstName: "Jamie Smith", town: "Chepstow", actor: "a" });
    expect(pub.status).toBe("DRAWN");
    expect(pub.winnerFirstName).toBe("Jamie"); // first name only
    expect(await prisma.drawLog.count({ where: { competitionId: closed.id } })).toBe(2);
  });
});

const productInput = (over: Partial<ProductInput> = {}): ProductInput => ({
  name: "Yeezy Slide — Black",
  brand: "adidas / Yeezy",
  condition: "BRAND_NEW",
  description: "",
  pricePence: 3800,
  status: "DRAFT",
  showAuthNotes: false,
  ...over,
});

describe("stock admin", () => {
  it("every quantity change writes a StockLog row (old, new, reason, actor)", async () => {
    const p = await createProduct(prisma, productInput());
    const v = await addVariant(prisma, { productId: p.id, size: "9", stock: 4, actor: "admin@test" });
    await setVariantStock(prisma, { variantId: v.id, stock: 2, reason: "Re-count", actor: "admin@test" });
    await setVariantStock(prisma, { variantId: v.id, stock: 2, reason: "No change", actor: "admin@test" });
    await removeVariant(prisma, { variantId: v.id, actor: "admin@test" });
    const logs = await prisma.stockLog.findMany({ where: { productId: p.id }, orderBy: { createdAt: "asc" } });
    expect(logs.map((l) => [l.oldStock, l.newStock, l.reason])).toEqual([
      [0, 4, "Size added"],
      [4, 2, "Re-count"],
      [2, 0, "Size 9 removed"],
    ]);
    expect(logs.every((l) => l.actor === "admin@test")).toBe(true);
  });

  it("an UNCONFIRMED product can't be published without the re-count tick", async () => {
    const p = await prisma.product.create({ data: { slug: "mm6", name: "Hoodie", brand: "Supreme", pricePence: 50000, quantityConfirmed: false, variants: { create: [{ size: "L", stock: 4 }] } } });
    await expect(updateProduct(prisma, p.id, productInput({ name: "Hoodie", brand: "Supreme", status: "LIVE" }))).rejects.toThrow(/UNCONFIRMED/);
    const live = await updateProduct(prisma, p.id, productInput({ name: "Hoodie", brand: "Supreme", status: "LIVE", recounted: true }));
    expect(live.status).toBe("LIVE");
    expect(live.quantityConfirmed).toBe(true);
  });

  it("a product with orders can be archived but never permanently deleted", async () => {
    const p = await createProduct(prisma, productInput());
    const v = await addVariant(prisma, { productId: p.id, size: "9", stock: 1, actor: "a" });
    await prisma.order.create({ data: { kind: "SHOP", email: "x@example.com", subtotalPence: 3800, totalPence: 3800, items: { create: [{ productId: p.id, variantId: v.id, productName: p.name, size: "9", unitPricePence: 3800, quantity: 1 }] } } });
    await archiveProduct(prisma, p.id);
    await expect(deleteProductPermanently(prisma, p.id, p.slug)).rejects.toThrow(/never permanently deleted/);
    expect(await prisma.product.findUnique({ where: { id: p.id } })).not.toBeNull();
  });

  it("permanent delete needs archive first and the typed slug", async () => {
    const p = await createProduct(prisma, productInput());
    await expect(deleteProductPermanently(prisma, p.id, p.slug)).rejects.toThrow(/Archive the product first/);
    await archiveProduct(prisma, p.id);
    await expect(deleteProductPermanently(prisma, p.id, "nope")).rejects.toThrow(/Type the product slug/);
    await deleteProductPermanently(prisma, p.id, p.slug);
    expect(await prisma.product.findUnique({ where: { id: p.id } })).toBeNull();
  });
});

describe("giveaway admin", () => {
  it("dates lock once live, closed can't reopen, publish needs steps verified", async () => {
    const g = await prisma.giveaway.create({ data: { slug: "g", status: "LIVE", title: "T", headline: "H", prizeName: "P", sizesOffered: ["8"], closesAt: new Date(Date.now() - 1000), drawAt: new Date(Date.now() - 500) } });
    const base = { title: "T", headline: "H", subheadline: "", prizeName: "P", description: "", disclaimer: "", sizesOffered: ["8"], closesAt: g.closesAt, drawAt: g.drawAt, status: "LIVE" as const };
    await expect(updateGiveaway(prisma, g.id, { ...base, closesAt: new Date(Date.now() + 86400_000), drawAt: new Date(Date.now() + 86400_000) })).rejects.toThrow(/locked/);
    await updateGiveaway(prisma, g.id, { ...base, status: "CLOSED" });
    await expect(updateGiveaway(prisma, g.id, { ...base, status: "LIVE" })).rejects.toThrow(/can't be reopened/);
    const e = await prisma.giveawayEntry.create({ data: { giveawayId: g.id, name: "Sam", email: "s@x.com", emailNormalized: "s@x.com", instagramHandle: "sam", size: "8", ageConfirmed: true, ukResident: true, termsAccepted: true, followed: true } });
    await prisma.giveaway.update({ where: { id: g.id }, data: { winnerEntryId: e.id } });
    await expect(publishGiveawayResult(prisma, g.id, { firstName: "Sam", town: "Newport", actor: "a" })).rejects.toThrow(/steps verified/);
    await prisma.giveaway.update({ where: { id: g.id }, data: { stepsVerified: true } });
    expect((await publishGiveawayResult(prisma, g.id, { firstName: "Sam", town: "Newport", actor: "a" })).status).toBe("DRAWN");
  });
});

describe("admin utils", () => {
  it("parses pounds and neutralises CSV formula injection", () => {
    expect(poundsToPence("£2.49")).toBe(249);
    expect(poundsToPence("400")).toBe(40000);
    expect(poundsToPence("")).toBeNull();
    expect(() => poundsToPence("2.499")).toThrow(AdminError);
    expect(toCsv([["=HYPERLINK(1)", 'a"b', "x,y"]])).toBe(`'=HYPERLINK(1),"a""b","x,y"\r\n`);
  });
});
