"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** The public header/footer/intro don't belong inside /admin. */
export function HideOnAdmin({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) return null;
  return <>{children}</>;
}
