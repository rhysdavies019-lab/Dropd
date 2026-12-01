import Link from "next/link";

/** Shown only to the admin when previewing something the public can't see yet. */
export function DraftBanner({ kind }: { kind: "competition" | "giveaway" | "homepage" }) {
  return (
    <div className="sticky top-[96px] z-40 border-y-2 border-ink bg-gold px-4 py-2 text-center text-ink">
      <span className="eyebrow text-[11px]">
        Admin preview — {kind === "homepage" ? "draft competition / giveaway shown here are" : `this ${kind} is`} not visible to the public yet.{" "}
        <Link href="/admin" className="underline">Go to admin</Link>
      </span>
    </div>
  );
}
