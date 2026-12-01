import type { Metadata, Viewport } from "next";
import "@fontsource-variable/plus-jakarta-sans/wght.css";
import "@fontsource-variable/inter/wght.css";
import "@fontsource/anton/latin-400.css";
import "./globals.css";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CartProvider } from "@/components/shop/CartProvider";
import { Analytics } from "@/components/Analytics";
import { BrandIntro, introHeadScript } from "@/components/motion/BrandIntro";
import { JsonLd } from "@/components/JsonLd";
import { SITE } from "@/lib/site";
import { HideOnAdmin } from "@/components/layout/HideOnAdmin";
import { ScrollProgress } from "@/components/motion/ScrollProgress";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: "Velq Supply — Streetwear competitions & checked-in-hand resale", template: "%s — Velq Supply" },
  description: "UK streetwear and sneaker resale. Prize competitions with a guaranteed live draw, a free giveaway, and a shop where every piece is checked in hand.",
  openGraph: { siteName: "Velq Supply", locale: "en_GB", type: "website" },
  twitter: { card: "summary_large_image" },
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = { themeColor: "#0B0D18", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: introHeadScript }} />
      </head>
      <body>
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Organization",
            name: "Velq Supply",
            legalName: SITE.promoter,
            url: SITE.url,
            logo: `${SITE.url}/icon.svg`,
            sameAs: [SITE.instagramUrl, SITE.tiktokUrl, SITE.ebayUrl, SITE.vintedUrl],
            address: { "@type": "PostalAddress", streetAddress: "128 City Road", addressLocality: "London", postalCode: "EC1V 2NX", addressCountry: "GB" },
          }}
        />
        <HideOnAdmin>
          <BrandIntro />
          <ScrollProgress />
        </HideOnAdmin>
        <CartProvider>
          <HideOnAdmin>
            <Header />
          </HideOnAdmin>
          <main id="main">{children}</main>
          <HideOnAdmin>
            <Footer />
          </HideOnAdmin>
        </CartProvider>
        <Analytics />
      </body>
    </html>
  );
}
