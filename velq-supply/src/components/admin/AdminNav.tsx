import Link from "next/link";

const LINKS = [
  ["/admin", "Dashboard"],
  ["/admin/competitions", "Competitions"],
  ["/admin/giveaways", "Giveaways"],
  ["/admin/products", "Stock"],
  ["/admin/orders", "Orders"],
  ["/admin/leads", "Leads"],
  ["/admin/users", "Users"],
  ["/admin/referrals", "Referrals & badges"],
  ["/admin/lists", "Email lists"],
  ["/admin/reviews", "Reviews"],
  ["/admin/settings", "Settings"],
] as const;

/** No-JS friendly: <details> collapses the nav on mobile, sidebar on desktop. */
export function AdminNav({ email }: { email: string }) {
  const list = (
    <ul className="flex flex-col">
      {LINKS.map(([href, label]) => (
        <li key={href}>
          <Link href={href} className="block border-b border-paper/10 px-4 py-3 text-[13px] font-bold uppercase tracking-[0.12em] hover:bg-paper hover:text-ink" style={{ fontStretch: "125%" }}>
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );
  return (
    <>
      <details className="bg-ink text-paper lg:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3">
          <span className="eyebrow">Admin menu</span>
          <span aria-hidden className="text-xl">≡</span>
        </summary>
        {list}
        <p className="px-4 py-3 text-[11px] text-paper/60">{email}</p>
      </details>
      <aside className="hidden w-[240px] shrink-0 bg-ink text-paper lg:block">
        <div className="sticky top-0 pt-6">
          <p className="eyebrow px-4 pb-3 pt-6 text-paper/50">Velq admin</p>
          {list}
          <p className="break-all px-4 py-4 text-[11px] text-paper/50">Signed in as {email}</p>
        </div>
      </aside>
    </>
  );
}
