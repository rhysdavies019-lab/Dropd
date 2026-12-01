// Fixed brand facts. Change here only if the business itself changes.
export const SITE = {
  name: "VELQ SUPPLY",
  tagline: "Quality goods. Real community.",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  promoter: "Velq Competitions Ltd",
  companyNumber: "17440222",
  registeredOffice: "128 City Road, London, EC1V 2NX",
  vatNote: "Not VAT-registered — prices are final.",
  instagramHandle: "@velqsupplyuk",
  instagramUrl: "https://www.instagram.com/velqsupplyuk/",
  tiktokUrl: "https://www.tiktok.com/@velqsupplyuk",
  ebayUrl: "https://www.ebay.co.uk/usr/velqsupplyuk",
  vintedUrl: "https://www.vinted.co.uk/member/VelqSupplyUK",
  vintedName: "VelqSupplyUK",
  ebayName: "velqsupplyuk",
  responsibleLine:
    "18+ only. UK residents. Prize competition — skill question and free postal entry route apply. Please enter responsibly.",
  independentLine:
    "Velq Supply is an independent reseller, not affiliated with or endorsed by Supreme, The North Face, adidas or Yeezy.",
} as const;

export const absoluteUrl = (path = "/") => `${SITE.url}${path.startsWith("/") ? path : `/${path}`}`;
