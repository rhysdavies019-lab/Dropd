import Link from "next/link";
import { Logo } from "@/components/Logo";
import { SITE } from "@/lib/site";

const LINKS = [
  ["/legal/terms", "Competition terms"],
  ["/legal/giveaway-terms", "Giveaway terms"],
  ["/legal/free-entry", "Free postal entry"],
  ["/legal/shop-terms", "Shop terms & returns"],
  ["/legal/privacy", "Privacy"],
  ["/how-it-works", "How it works"],
  ["/faq", "FAQ"],
  ["/about", "About"],
  ["/sourcing", "Sourcing"],
  ["/guides", "Guides"],
] as const;

export function Footer() {
  return (
    <footer id="site-footer" className="mt-24 bg-black">
      <div className="wrap py-10">
        <div className="flex flex-col gap-6 border-b border-white/10 pb-8 lg:flex-row lg:items-start lg:gap-16">
          <Logo size="sm" />
          <ul className="flex flex-wrap gap-x-6 gap-y-3">
            {LINKS.map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="text-[14px] font-semibold text-fg/90 hover:text-gold">{label}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-2 pt-6 text-[12px] font-medium leading-relaxed text-dim">
          <p className="text-muted">{SITE.responsibleLine}</p>
          <p>{SITE.independentLine}</p>
          <p>
            © {new Date().getFullYear()} {SITE.promoter} · Company no. {SITE.companyNumber} · {SITE.registeredOffice} · {SITE.vatNote}
          </p>
          <p>
            <a href={SITE.instagramUrl} className="hover:text-fg" target="_blank" rel="noopener">Instagram {SITE.instagramHandle}</a> ·{" "}
            <a href={SITE.tiktokUrl} className="hover:text-fg" target="_blank" rel="noopener">TikTok</a> ·{" "}
            <a href={SITE.ebayUrl} className="hover:text-fg" target="_blank" rel="noopener">eBay</a> ·{" "}
            <a href={SITE.vintedUrl} className="hover:text-fg" target="_blank" rel="noopener">Vinted</a>
          </p>
        </div>
      </div>
    </footer>
  );
}
