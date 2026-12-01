import Link from "next/link";
import { signOut } from "@/app/actions/auth";
import { cn } from "@/lib/cn";

const LINKS = [
  ["/my-tickets", "My tickets"],
  ["/my-orders", "My orders"],
  ["/account", "Account"],
] as const;

export function AccountNav({ active }: { active: string }) {
  return (
    <nav aria-label="Account" className="border-b-2 border-ink">
      <div className="wrap no-scrollbar flex items-center gap-6 overflow-x-auto">
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href} aria-current={active === href ? "page" : undefined} className={cn("eyebrow whitespace-nowrap border-b-4 py-4", active === href ? "border-ink" : "border-transparent text-smoke")}>
            {label}
          </Link>
        ))}
        <form action={signOut} className="ml-auto">
          <button className="eyebrow whitespace-nowrap py-4 text-smoke underline">Log out</button>
        </form>
      </div>
    </nav>
  );
}
