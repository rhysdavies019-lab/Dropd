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
  { href: "__giveaway__", label: "Free giveaway" },
  { href: "/shop", label: "Shop" },
  { href: "/winners", label: "Winners" },
  { href: "/sell-to-velq", label: "Sell to Velq" },
];

function Icon({ name }: { name: "home" | "ticket" | "gift" | "bag" | "user" }) {
  const p = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  switch (name) {
    case "home":
      return <svg {...p}><path d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z" /></svg>;
    case "ticket":
      return <svg {...p}><path d="M3 8a2 2 0 002-2h14a2 2 0 002 2v2a2 2 0 000 4v2a2 2 0 00-2 2H5a2 2 0 00-2-2v-2a2 2 0 000-4z" /><path d="M13 6v12" strokeDasharray="2 2" /></svg>;
    case "gift":
      return <svg {...p}><rect x="3" y="8" width="18" height="5" rx="1" /><path d="M5 13v7h14v-7M12 8v12M12 8S10.5 3 8 4.5 9 8 12 8zm0 0s1.5-5 4-3.5S15 8 12 8z" /></svg>;
    case "bag":
      return <svg {...p}><path d="M5 7h14l-1 13H6L5 7z" /><path d="M9 7V6a3 3 0 016 0v1" /></svg>;
    case "user":
      return <svg {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0116 0" /></svg>;
  }
}

export function HeaderClient({ announcement, giveawayHref }: { announcement: string | null; giveawayHref: string }) {
  const [open, setOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const { count, ready } = useCart();
  const nav = NAV.map((n) => (n.href === "__giveaway__" ? { ...n, href: giveawayHref } : n));

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);
  useEffect(() => {
    fetch("/api/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setSignedIn(Boolean(d.signedIn)))
      .catch(() => {});
  }, [pathname]);
  // Expose the header height so pinned sections sit just under it.
  useEffect(() => {
    const el = document.getElementById("site-header");
    if (!el) return;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty("--header-h", `${el.offsetHeight}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  const tabs = [
    { href: "/", label: "Home", icon: "home" as const },
    { href: "/competitions", label: "Draws", icon: "ticket" as const },
    { href: giveawayHref, label: "Free", icon: "gift" as const },
    { href: "/shop", label: "Shop", icon: "bag" as const },
    { href: signedIn ? "/my-tickets" : "/login", label: signedIn ? "My tickets" : "Log in", icon: "user" as const },
  ];
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <>
      <header id="site-header" className="sticky top-0 z-50">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-full focus:bg-gold focus:px-4 focus:py-2 focus:text-base">
          Skip to content
        </a>
        {announcement && (
          <Link href="/live" className="flex items-center justify-center gap-2 bg-gold px-4 py-2 text-center text-base">
            <span className="h-2 w-2 shrink-0 animate-pulseDot rounded-full bg-hot" aria-hidden />
            <span className="font-display text-[12px] font-extrabold sm:text-[13px]">{announcement}</span>
          </Link>
        )}
        <div className={cn("border-b transition-colors duration-300", scrolled ? "border-line bg-base/85 backdrop-blur-xl" : "border-transparent bg-base/40 backdrop-blur")}>
          <div className="wrap flex h-[64px] items-center justify-between gap-4">
            <Link href="/" aria-label="Velq Supply — home" className="shrink-0">
              <Logo size="sm" />
            </Link>
            <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
              {nav.map((n) => (
                <Link key={n.href} href={n.href} className={cn("rounded-full px-4 py-2 font-display text-[14px] font-bold transition-colors hover:bg-raised", isActive(n.href) ? "bg-raised text-gold" : "text-fg/80")}>
                  {n.label}
                </Link>
              ))}
            </nav>
            <div className="flex items-center gap-2">
              <Link href={signedIn ? "/my-tickets" : "/login"} className="hidden rounded-full border border-line px-4 py-2 font-display text-[14px] font-bold hover:border-gold/60 sm:block">
                {signedIn ? "My tickets" : "Log in"}
              </Link>
              <Link href="/cart" className="relative flex h-11 w-11 items-center justify-center rounded-full border border-line bg-raised hover:border-gold/60" aria-label={`Bag${ready && count ? `, ${count} item${count === 1 ? "" : "s"}` : ""}`}>
                <Icon name="bag" />
                {ready && count > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-[11px] font-extrabold text-base">{count}</span>}
              </Link>
              <button type="button" className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-raised lg:hidden" aria-expanded={open} aria-controls="mobile-nav" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((o) => !o)}>
                <span className="relative block h-3 w-5">
                  <span className={cn("absolute left-0 top-0 h-[2px] w-5 rounded-full bg-fg transition-transform", open && "translate-y-[5px] rotate-45")} />
                  <span className={cn("absolute bottom-0 left-0 h-[2px] w-5 rounded-full bg-fg transition-transform", open && "-translate-y-[5px] -rotate-45")} />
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
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.2 }}
              className="absolute inset-x-3 top-full mt-2 rounded-3xl border border-line bg-surface p-3 shadow-card lg:hidden"
            >
              <ul className="grid gap-1">
                {[...nav, { href: "/sourcing", label: "Sourcing" }, { href: "/how-it-works", label: "How it works" }, { href: "/live", label: "Live draw" }].map((n) => (
                  <li key={n.href + n.label}>
                    <Link href={n.href} className={cn("flex items-center justify-between rounded-2xl px-4 py-3.5 font-display text-[18px] font-bold hover:bg-raised", isActive(n.href) && "bg-raised text-gold")}>
                      {n.label} <span aria-hidden className="text-dim">→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      {/* App-style bottom tab bar on mobile */}
      <nav aria-label="Quick links" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-base/90 backdrop-blur-xl md:hidden" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        <ul className="grid grid-cols-5">
          {tabs.map((t) => {
            const active = isActive(t.href);
            return (
              <li key={t.label}>
                <Link href={t.href} className={cn("relative flex flex-col items-center gap-1 py-2.5 text-[10px] font-bold", active ? "text-gold" : "text-muted")} aria-current={active ? "page" : undefined}>
                  {active && <motion.span layoutId="tab-dot" className="absolute top-0 h-[3px] w-8 rounded-full bg-gold" />}
                  <Icon name={t.icon} />
                  {t.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
