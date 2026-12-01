export type GuideSection = { heading: string; body: string[]; list?: string[] };
export type Guide = { slug: string; title: string; dek: string; category: string; readMins: number; published: string; sections: GuideSection[] };

/** Guides are only written about how Velq works or products Velq actually sells. */
export const GUIDES: Guide[] = [
  {
    slug: "how-we-check-every-piece",
    title: "How we check and photograph every piece",
    dek: "Nothing goes live until it's been in our hands. This is exactly what happens between a piece arriving and it being listed.",
    category: "How we work",
    readMins: 5,
    published: "2026-12-01",
    sections: [
      {
        heading: "1. It arrives — and nothing is listed from a supplier photo",
        body: [
          "Every piece comes to the stockroom first. We don't list from stock photos, supplier pictures or someone else's images. If we haven't held it, it isn't for sale.",
          "Each item is unboxed and checked on its own, so nothing gets mixed up between sizes or colourways.",
        ],
      },
      {
        heading: "2. In-hand inspection",
        body: ["We go over the whole piece, slowly, in good light. The checks change a little by product, but the core is always the same:"],
        list: [
          "Labels and tags — printing, fonts, spacing, wash-care details and any codes, checked against known retail examples.",
          "Stitching — consistency, stitch density and finish on seams, hems and logos.",
          "Materials — weight, feel and lining. Shells, fleece and foam all have a feel you learn.",
          "Hardware — zips, pulls, poppers and toggles, including any branding on them.",
          "Smell and finish — new stock has a clean factory smell. Strong chemical smells, glue marks or rough edges get a closer look.",
          "Packaging — boxes, bags and extras, where they come with the item.",
        ],
      },
      {
        heading: "3. Comparing and cross-checking",
        body: [
          "We compare the piece against known retail examples of the same model and colourway. Where it helps, we use independent checking apps as an extra opinion — never as the only one.",
          "If something doesn't add up, the piece doesn't get listed. Simple as that.",
        ],
      },
      {
        heading: "4. Recording the check",
        body: [
          "Every check is recorded: who checked it, when, and the result. Where it's useful, we show those notes on the product page so you can see them for yourself.",
        ],
      },
      {
        heading: "5. Photographing it properly",
        body: [
          "Every product is photographed by us, against the same stone wall or plain white backdrop, so what you see is consistent from one listing to the next.",
          "We shoot the whole piece plus the details that matter: front, back, labels, tags, stitching and hardware.",
        ],
      },
      {
        heading: "6. Showing flaws honestly",
        body: [
          "Pre-owned pieces are photographed and described as they are. If there's a mark, a pull or wear, it's in the photos and in the description — not hidden at an angle.",
          "We'd rather you know exactly what you're getting than be surprised when it arrives.",
        ],
      },
      {
        heading: "7. Packed and sent tracked",
        body: ["Once it sells, the piece is packed carefully and sent Royal Mail Tracked. You get the tracking number by email as soon as it's on its way."],
      },
    ],
  },
];

export const getGuide = (slug: string) => GUIDES.find((g) => g.slug === slug) ?? null;
