import Link from "next/link";
import { Logo } from "@/components/Logo";
import { SITE } from "@/lib/site";
import { GiantWordmark } from "@/components/motion/GiantWordmark";

const COLS = [
  { title: "Draws", links: [["/competitions", "Competitions"], ["/giveaway/free-yeezy-slides", "Free giveaway"], ["/live", "Live draw"], ["/winners", "Winners"], ["/how-it-works", "How it works"], ["/legal/free-entry", "Free postal entry"]] },
  { title: "Shop", links: [["/shop", "Shop all"], ["/collections/under-50", "Under £50"], ["/sell-to-velq", "Sell to Velq"], ["/sourcing", "Sourcing"], ["/guides", "Guides"]] },
  { title: "Help", links: [["/faq", "FAQ"], ["/about", "About"], ["/my-tickets", "My tickets"], ["/my-orders", "My orders"], ["/account", "Account"]] },
  { title: "Legal", links: [["/legal/terms", "Competition terms"], ["/legal/giveaway-terms", "Giveaway terms"], ["/legal/shop-terms", "Shop terms & returns"], ["/legal/privacy", "Privacy"], ["/legal/free-entry", "Free entry route"]] },
] as const;

export function Footer() {
  return (
    <footer id="site-footer" className="relative overflow-hidden bg-ink text-paper">
      <div className="wrap relative z-10 pb-10 pt-16">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_2fr]">
          <div>
            <Logo tone="light" size="lg" />
            <p className="mt-5 max-w-sm text-[14px] text-paper/75">{SITE.tagline}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              <a href={SITE.instagramUrl} className="btn btn-light min-h-[44px] px-4 text-[12px]" rel="noopener" target="_blank">
                Instagram {SITE.instagramHandle}
              </a>
              <a href={SITE.tiktokUrl} className="btn btn-ghost-light min-h-[44px] px-4 text-[12px]" rel="noopener" target="_blank">
                TikTok
              </a>
            </div>
            <p className="mt-4 text-[13px] text-paper/70">
              Reviews: <a className="underline" href={SITE.ebayUrl} rel="noopener" target="_blank">eBay {SITE.ebayName}</a> ·{" "}
              <a className="underline" href={SITE.vintedUrl} rel="noopener" target="_blank">Vinted {SITE.vintedName}</a>
            </p>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {COLS.map((c) => (
              <div key={c.title}>
                <h2 className="eyebrow mb-4 font-sans text-paper/60">{c.title}</h2>
                <ul className="space-y-2.5">
                  {c.links.map(([href, label]) => (
                    <li key={href + label}>
                      <Link href={href} className="text-[14px] hover:underline">
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-14 space-y-2 border-t border-paper/20 pt-6 text-[12px] leading-relaxed text-paper/70">
          <p className="font-semibold text-paper">{SITE.responsibleLine}</p>
          <p>{SITE.independentLine}</p>
          <p>
            Promoter and seller: {SITE.promoter}, company no. {SITE.companyNumber}, registered office {SITE.registeredOffice}. {SITE.vatNote}
          </p>
          <p>© {new Date().getFullYear()} {SITE.promoter}</p>
        </div>
      </div>
      <div className="relative h-[clamp(90px,20vw,280px)]">
        <GiantWordmark tone="light" className="bottom-0" />
      </div>
    </footer>
  );
}
