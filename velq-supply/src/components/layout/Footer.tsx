import Link from "next/link";
import { Logo } from "@/components/Logo";
import { SITE } from "@/lib/site";

const COLS = [
  { title: "Draws", links: [["/competitions", "Competitions"], ["/giveaway/free-yeezy-slides", "Free giveaway"], ["/live", "Live draw"], ["/winners", "Winners"], ["/how-it-works", "How it works"], ["/legal/free-entry", "Free postal entry"]] },
  { title: "Shop", links: [["/shop", "Shop all"], ["/collections/under-50", "Under £50"], ["/sell-to-velq", "Sell to Velq"], ["/sourcing", "Sourcing"], ["/guides", "Guides"]] },
  { title: "Help", links: [["/faq", "FAQ"], ["/about", "About"], ["/my-tickets", "My tickets"], ["/my-orders", "My orders"], ["/account", "Account"]] },
  { title: "Legal", links: [["/legal/terms", "Competition terms"], ["/legal/giveaway-terms", "Giveaway terms"], ["/legal/shop-terms", "Shop terms & returns"], ["/legal/privacy", "Privacy"], ["/legal/free-entry", "Free entry route"]] },
] as const;

export function Footer() {
  return (
    <footer id="site-footer" className="mt-10 border-t border-line bg-surface pb-24 md:pb-0">
      <div className="wrap py-14">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_2fr]">
          <div>
            <Logo size="md" />
            <p className="mt-4 max-w-sm text-[14px] text-muted">{SITE.tagline}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              <a href={SITE.instagramUrl} className="btn min-h-[44px] px-5 text-[14px]" rel="noopener" target="_blank">Instagram {SITE.instagramHandle}</a>
              <a href={SITE.tiktokUrl} className="btn btn-ghost min-h-[44px] px-5 text-[14px]" rel="noopener" target="_blank">TikTok</a>
            </div>
            <p className="mt-4 text-[13px] text-muted">
              Reviews: <a className="text-fg underline" href={SITE.ebayUrl} rel="noopener" target="_blank">eBay {SITE.ebayName}</a> ·{" "}
              <a className="text-fg underline" href={SITE.vintedUrl} rel="noopener" target="_blank">Vinted {SITE.vintedName}</a>
            </p>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {COLS.map((c) => (
              <div key={c.title}>
                <h2 className="mb-4 text-[14px] text-fg">{c.title}</h2>
                <ul className="space-y-2.5">
                  {c.links.map(([href, label]) => (
                    <li key={href + label}>
                      <Link href={href} className="text-[14px] text-muted hover:text-gold">{label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-12 space-y-2 rounded-3xl border border-line bg-base/60 p-5 text-[12px] leading-relaxed text-muted">
          <p className="flex items-center gap-2 font-semibold text-fg">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-gold/60 font-display text-[11px] font-extrabold text-gold">18+</span>
            {SITE.responsibleLine}
          </p>
          <p>{SITE.independentLine}</p>
          <p>Promoter and seller: {SITE.promoter}, company no. {SITE.companyNumber}, registered office {SITE.registeredOffice}. {SITE.vatNote}</p>
          <p>© {new Date().getFullYear()} {SITE.promoter}</p>
        </div>
      </div>
    </footer>
  );
}
