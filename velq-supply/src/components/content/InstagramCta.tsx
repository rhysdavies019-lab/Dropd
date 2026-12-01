import { Reveal } from "@/components/motion/Reveal";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/cn";

/** Closing push to Instagram — used at the foot of every content page. */
export function InstagramCta({ title = `Follow the drop — ${SITE.instagramHandle}`, line = "New pieces, stockroom days and every draw filmed live.", tone = "ink" }: { title?: string; line?: string; tone?: "ink" | "cream" }) {
  const dark = tone === "ink";
  return (
    <section className={cn("py-14 sm:py-20", dark ? "bg-ink text-paper" : "border-t-2 border-ink bg-cream text-ink")}>
      <Reveal className="wrap flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className={cn("eyebrow mb-3", dark ? "text-paper/60" : "text-smoke")}>Instagram · TikTok</p>
          <h2 className="text-big">{title}</h2>
          <p className={cn("mt-3 max-w-xl text-[15px]", dark ? "text-paper/75" : "text-smoke")}>{line}</p>
        </div>
        <a href={SITE.instagramUrl} target="_blank" rel="noopener" className={cn("btn shrink-0", dark && "btn-light")}>
          Follow {SITE.instagramHandle} ↗
        </a>
      </Reveal>
    </section>
  );
}
