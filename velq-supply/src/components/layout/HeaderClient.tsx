"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Logo } from "@/components/Logo";
import { useCart } from "@/components/shop/CartProvider";
import { cn } from "@/lib/cn";

const NAV = [
  { href: "/competitions", label: "Competitions" },
  { href: "/giveaway/free-yeezy-slides", label: "Free Giveaway" },
  { href: "/shop", label: "Shop" },
  { href: "/sell-to-velq", label: "Sell to Velq" },
  { href: "/winners", label: "Winners" },
];

export function HeaderClient({ announcement, giveawayHref }: { announcement: string | null; giveawayHref: string }) {
  const [open, setOpen] = useState(false);
  // Signed-in state is fetched in the browser so cached pages stay static.
  const [signedIn, setSignedIn] = useState(false);
  const pathname = usePathname();
  const { count, ready } = useCart();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    fetch("/api/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setSignedIn(Boolean(d.signedIn)))
      .catch(() => {});
  }, [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);
  const nav = NAV.map((n) => (n.label === "Free Giveaway" ? { ...n, href: giveawayHref } : n));

  return (
    <header className="sticky top-0 z-50">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:bg-gold focus:px-3 focus:py-2 focus:text-ink">
        Skip to content
      </a>
      {announcement && (
        <Link href="/live" className="block bg-navy px-4 py-2 text-center text-cream">
          <span className="eyebrow text-[10px] sm:text-[11px]">{announcement}</span>
        </Link>
      )}
      <div className="border-b-2 border-ink bg-paper">
        <div className="wrap flex h-[60px] items-center justify-between gap-4">
          <Link href="/" aria-label="Velq Supply — home" className="shrink-0">
            <Logo size="sm" />
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-7 lg:flex">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} className={cn("eyebrow relative py-1 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-[2px] after:origin-left after:scale-x-0 after:bg-ink after:transition-transform hover:after:scale-x-100", pathname.startsWith(n.href) && "after:scale-x-100")}>
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-1">
            <Link href={signedIn ? "/my-tickets" : "/login"} className="eyebrow hidden px-3 py-2 sm:block">
              {signedIn ? "My tickets" : "Log in"}
            </Link>
            <Link href="/cart" className="relative flex h-11 w-11 items-center justify-center" aria-label={`Bag${ready && count ? `, ${count} item${count === 1 ? "" : "s"}` : ""}`}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path d="M4 7h16l-1.2 13H5.2L4 7z" stroke="currentColor" strokeWidth="2" />
                <path d="M8.5 7V5.5a3.5 3.5 0 017 0V7" stroke="currentColor" strokeWidth="2" />
              </svg>
              {ready && count > 0 && <span className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center bg-ink px-1 text-[10px] font-bold text-paper">{count}</span>}
            </Link>
            <button type="button" className="flex h-11 w-11 items-center justify-center lg:hidden" aria-expanded={open} aria-controls="mobile-nav" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((o) => !o)}>
              <span className="relative block h-3.5 w-6">
                <span className={cn("absolute left-0 top-0 h-[2.5px] w-6 bg-ink transition-transform", open && "translate-y-[6px] rotate-45")} />
                <span className={cn("absolute bottom-0 left-0 h-[2.5px] w-6 bg-ink transition-transform", open && "-translate-y-[5px] -rotate-45")} />
              </span>
            </button>
          </div>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav
            id="mobile-nav"
            aria-label="Mobile"
            initial={{ clipPath: "polygon(0 0,100% 0,100% 0,0 0)" }}
            animate={{ clipPath: "polygon(0 0,100% 0,100% 100%,0 100%)" }}
            exit={{ clipPath: "polygon(0 0,100% 0,100% 0,0 0)" }}
            transition={{ duration: 0.35, ease: [0.7, 0, 0.2, 1] }}
            className="fixed inset-x-0 bottom-0 top-[96px] z-40 overflow-y-auto bg-ink text-paper lg:hidden"
          >
            <ul className="wrap flex flex-col py-6">
              {[...nav, { href: "/sourcing", label: "Sourcing" }, { href: "/how-it-works", label: "How it works" }, { href: signedIn ? "/my-tickets" : "/login", label: signedIn ? "My tickets" : "Log in" }].map((n) => (
                <li key={n.href + n.label} className="border-b border-paper/15">
                  <Link href={n.href} className="block py-4 font-display text-[40px] leading-none">
                    {n.label}
                  </Link>
                </li>
              ))}
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
