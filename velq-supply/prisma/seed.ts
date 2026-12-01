/**
 * Starter data ONLY. Everything here can be edited or deleted in /admin like anything added later.
 * Real stock only — nothing invented. Products start as DRAFT until Rhys confirms prices / counts.
 * Safe to re-run: existing records (matched by slug) are left alone.
 */
import { PrismaClient } from "@prisma/client";
import { LAUNCH } from "../src/lib/launch";

const prisma = new PrismaClient();

async function main() {
  await prisma.setting.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, liveDrawAt: LAUNCH.drawAt, postalInstructions: LAUNCH.postalInstructions, deliveryPricePence: 0 /* [DELIVERY PRICE] */ },
  });

  // ─── Products (all DRAFT until confirmed) ───────────────────────────────────
  const slideSizes = ["4", "5", "6", "7", "8", "9", "10", "11", "12"]; // [SLIDE SIZE RUNS] — confirm in admin
  const products = [
    {
      slug: "yeezy-slide-black",
      name: "Yeezy Slide — Black",
      brand: "adidas / Yeezy",
      model: "Yeezy Slide",
      colour: "Black",
      condition: "BRAND_NEW" as const,
      pricePence: 3800, // [SLIDE PRICES] around £35–£40 — confirm
      images: ["/shop/yeezy-slide-black-1.jpg", "/shop/yeezy-slide-black-2.jpg"],
      quantityConfirmed: false,
      sizes: slideSizes.map((size) => ({ size, stock: 0 })),
      description: "Brand new Yeezy Slides in black. UK sizing. Checked in hand and photographed before listing.",
    },
    {
      slug: "yeezy-slide-cream",
      name: "Yeezy Slide — Cream",
      brand: "adidas / Yeezy",
      model: "Yeezy Slide",
      colour: "Cream",
      condition: "BRAND_NEW" as const,
      pricePence: 3800, // [SLIDE PRICES] — confirm
      images: ["/shop/yeezy-slide-cream-1.jpg", "/shop/yeezy-slide-cream-2.jpg"],
      quantityConfirmed: false,
      sizes: slideSizes.map((size) => ({ size, stock: 0 })),
      description: "Brand new Yeezy Slides in cream. UK sizing. Checked in hand and photographed before listing.",
    },
    {
      slug: "supreme-tnf-split-taped-seam-shell-jacket-l",
      name: "Supreme x The North Face Split Taped Seam Shell Jacket",
      brand: "Supreme",
      collab: "The North Face",
      model: "NF0A875D",
      colour: "Gravel / Peak Purple",
      condition: "BRAND_NEW" as const,
      pricePence: 44900, // [SHELL SHOP PRICE — planned £449] — confirm before publishing
      images: ["/prizes/shell-2.jpg", "/prizes/shell-3.jpg", "/prizes/shell-4.jpg", "/prizes/shell-5.jpg"],
      quantityConfirmed: true,
      sizes: [{ size: "L", stock: 1 }],
      description: "One in hand, size L. Checked in hand and photographed in detail — labels, tags and stitching all shown.",
    },
    {
      slug: "supreme-mm6-box-logo-zip-up-hoodie-navy",
      name: "Supreme x MM6 Maison Margiela Box Logo Zip-Up Hoodie — Navy",
      brand: "Supreme",
      collab: "MM6 Maison Margiela",
      model: "SS26SW32",
      colour: "Navy",
      condition: "BRAND_NEW" as const,
      pricePence: 52500,
      images: ["/shop/mm6-hoodie-navy-1.jpg"],
      quantityConfirmed: false, // last count 25 Nov — UNCONFIRMED until re-counted
      sizes: [
        { size: "S", stock: 8, pricePence: 52500 },
        { size: "M", stock: 3, pricePence: 55000 },
        { size: "L", stock: 6, pricePence: 57500 },
      ],
      description: "",
    },
    {
      slug: "supreme-mm6-box-logo-zip-up-hoodie-black",
      name: "Supreme x MM6 Maison Margiela Box Logo Zip-Up Hoodie — Black",
      brand: "Supreme",
      collab: "MM6 Maison Margiela",
      model: "SS26SW32",
      colour: "Black",
      condition: "BRAND_NEW" as const,
      pricePence: 50000,
      images: ["/shop/mm6-hoodie-black-1.jpg"],
      quantityConfirmed: false,
      sizes: [{ size: "L", stock: 4, pricePence: 50000 }],
      description: "",
    },
  ];

  for (const { sizes, ...p } of products) {
    const exists = await prisma.product.findUnique({ where: { slug: p.slug } });
    if (exists) continue;
    await prisma.product.create({
      data: { ...p, status: "DRAFT", variants: { create: sizes.map((s, i) => ({ ...s, sortOrder: i })) } },
    });
  }
  const shellProduct = await prisma.product.findUnique({ where: { slug: "supreme-tnf-split-taped-seam-shell-jacket-l" } });

  // ─── Hero competition ────────────────────────────────────────────────────────
  if (!(await prisma.competition.findUnique({ where: { slug: "supreme-tnf-shell" } }))) {
    await prisma.competition.create({
      data: {
        slug: "supreme-tnf-shell",
        // DRAFT so the skill question, dates and copy can still be confirmed in /admin.
        // Rules lock the moment it goes LIVE. Go live only after the terms have been checked.
        status: "DRAFT",
        isHero: true,
        title: "Supreme x The North Face Shell Jacket",
        headline: "WIN A SUPREME x THE NORTH FACE SHELL JACKET",
        cashHeadline: "OR TAKE £400 CASH",
        valueLine: "Listed for £662 on StockX — Last Sale £427",
        valueScreenshot: "/prizes/stockx-shell.png",
        tagline: "Your ski jacket for £2.49",
        prizeName: "Supreme x The North Face Split Taped Seam Shell Jacket",
        prizeDescription: "Supreme x The North Face Split Taped Seam Shell Jacket, Tan / Gravel with Peak Purple split. Model NF0A875D.",
        prizeOptionsText:
          "Winner's choice: pick ANY size (S, M, L or XL) — that size is bought in from our supplier after the draw and delivered tracked. Or take the size L we already hold, straight away. Or take £400 cash instead.",
        disclaimer: "Velq Supply is not affiliated with or endorsed by Supreme or The North Face.",
        whyCopy:
          "A taped-seam shell made for cold, wet weather — and one of the most recognisable collabs in streetwear. Split colour-blocking in Tan / Gravel with Peak Purple, the kind of piece that goes on release and doesn't come back. Ski season, winter walks, or straight into the rotation. Win it for the price of a meal deal, or take the cash.",
        images: ["/prizes/shell-1.jpg", "/prizes/shell-2.jpg", "/prizes/shell-3.jpg", "/prizes/shell-4.jpg", "/prizes/shell-5.jpg"],
        specTable: [
          { label: "Brand", value: "Supreme x The North Face" },
          { label: "Collaboration", value: "Supreme x The North Face" },
          { label: "Model", value: "NF0A875D" },
          { label: "Colour", value: "Tan / Gravel with Peak Purple split" },
          { label: "Sizes", value: "Winner's choice: S / M / L / XL (size L held in hand)" },
          { label: "StockX listed", value: "£662" },
          { label: "Last sale", value: "£427" },
        ],
        faq: [
          { q: "What size do I get if I win?", a: "Any size you like — S, M, L or XL. We buy your size in from our supplier after the draw and send it tracked. If L suits you, you can have the one we hold straight away." },
          { q: "Can I take cash instead?", a: "Yes. The winner can take £400 cash instead of the jacket." },
          { q: "Is the draw definitely happening?", a: "Yes. The draw happens live on Instagram on the date shown, however many tickets sell. No extensions, no rollovers." },
          { q: "Can I enter for free?", a: "Yes — by post. One unenclosed postcard per entry, same draw, same odds. Full instructions are on the free entry page." },
        ],
        stockProductId: shellProduct?.id,
        ticketPricePence: 249,
        ticketCap: 349,
        maxPerPerson: 35,
        cashAlternativePence: 40000,
        closesAt: LAUNCH.closesAt,
        drawAt: LAUNCH.drawAt,
        // [SKILL QUESTION CONFIRMATION] — confirm before launch (edit in admin while still DRAFT, or now).
        skillQuestion: "Which company owns The North Face?",
        skillOptions: ["VF Corporation", "Nike, Inc.", "Adidas AG", "Kering"],
        skillCorrectAnswer: "VF Corporation",
      },
    });
  }

  // ─── Free giveaway ──────────────────────────────────────────────────────────
  if (!(await prisma.giveaway.findUnique({ where: { slug: "free-yeezy-slides" } }))) {
    await prisma.giveaway.create({
      data: {
        slug: "free-yeezy-slides",
        status: "DRAFT", // set LIVE in /admin once the age rule and Instagram post URL are confirmed
        title: "Free Yeezy Slides",
        headline: "WIN A FREE PAIR OF YEEZY SLIDES",
        subheadline: "FREE ENTRY. NO PURCHASE NEEDED. WINNER PICKS THEIR SIZE.",
        prizeName: "One pair of Yeezy Slides — Black",
        description: "One pair of black Yeezy Slides. The winner chooses their size from the stock we hold at close. No cash alternative.",
        disclaimer: "Velq Supply is not affiliated with or endorsed by adidas or Yeezy.",
        images: ["/giveaway/slides-1.jpg", "/giveaway/slides-2.jpg", "/giveaway/slides-3.jpg"],
        sizesOffered: slideSizes,
        closesAt: LAUNCH.closesAt,
        drawAt: LAUNCH.drawAt,
        instagramPostUrl: null, // [INSTAGRAM GIVEAWAY POST URL] — set in admin
      },
    });
  }
  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
