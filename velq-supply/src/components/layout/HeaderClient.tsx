"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
import { useCart } from "@/components/shop/CartProvider";
import { cn } from "@/lib/cn";

const I = {
  ticket: "M3 8a2 2 0 002-2h14a2 2 0 002 2v2a2 2 0 000 4v2a2 2 0 00-2 2H5a2 2 0 00-2-2v-2a2 2 0 000-4z",
  gift: "M4 9h16v4H4zM5 13v8h14v-8M12 9v12M12 9S10.5 4 8 5.5 9 9 12 9zm0 0s1.5-5 4-3.5S15 9 12 9z",
  bag: "M5 7h14l-1 13H6L5 7zM9 7V6a3 3 0 016 0v1",
  trophy: "M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0V4zM17 5h3v2a3 3 0 01-3 3M7 5H4v2a3 3 0 003 3",
  cash: "M3 6h18v12H3zM12 15a3 3 0 100-6 3 3 0 000 6z",
};
function Ico({ d, size = 18 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

export function HeaderClient({ giveawayHref }: { announcement?: string | null; giveawayHref: string }) {
  const [open, setOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const pathname = usePathname();
  const { count, ready } = useCart();
  const nav = [
    { href: "/competitions", label: "Competitions", icon: I.ticket },
    { href: giveawayHref, label: "Free giveaway", icon: I.gift },
    { href: "/shop", label: "Shop", icon: I.bag },
    { href: "/winners", label: "Winners", icon: I.trophy },
    { href: "/sell-to-velq", label: "Sell to us", icon: I.cash },
  ];
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    fetch("/api/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setSignedIn(Boolean(d.signedIn)))
      .catch(() => {});
  }, [pathname]);

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-base/90 backdrop-blur-md">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:rounded-full focus:bg-gold focus:px-4 focus:py-2 focus:text-base">
        Skip to content
      </a>
      <div className="wrap flex h-16 items-center justify-between gap-6">
        <Link href="/" aria-label="Velq Supply — home" className="shrink-0">
          <Logo size="sm" />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-7 lg:flex">
          {nav.map((n) => (
            <Link key={n.label} href={n.href} className={cn("flex items-center gap-2 text-[14px] font-semibold transition-colors hover:text-fg", pathname.startsWith(n.href) ? "text-fg" : "text-muted")}>
              <Ico d={n.icon} />
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href={signedIn ? "/my-tickets" : "/login"} className="hidden h-10 items-center rounded-lg border border-line px-4 text-[14px] font-semibold hover:bg-raised sm:flex">
            {signedIn ? "My tickets" : "Log in"}
          </Link>
          <Link href="/cart" className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-line hover:bg-raised" aria-label={`Bag${ready && count ? `, ${count} item${count === 1 ? "" : "s"}` : ""}`}>
            <Ico d={I.bag} />
            {ready && count > 0 && <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-[11px] font-bold text-base">{count}</span>}
          </Link>
          <button type="button" className="flex h-10 w-10 items-center justify-center rounded-lg border border-line lg:hidden" aria-expanded={open} aria-controls="mobile-nav" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((o) => !o)}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Mobile" className="border-t border-line bg-base lg:hidden">
          <ul className="wrap py-2">
            {[...nav, { href: "/how-it-works", label: "How it works", icon: I.ticket }, { href: signedIn ? "/my-tickets" : "/login", label: signedIn ? "My tickets" : "Log in", icon: I.trophy }].map((n) => (
              <li key={n.label}>
                <Link href={n.href} className="flex items-center gap-3 py-3.5 text-[16px] font-semibold text-fg/90">
                  <span className="text-muted"><Ico d={n.icon} /></span>
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
