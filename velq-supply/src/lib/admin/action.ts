import "server-only";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "../auth";
import { AdminError } from "./util";
import { UploadError } from "../storage";
import { EntryError } from "../entries";
import { GiveawayError } from "../giveaway";

const isRedirect = (e: unknown) => typeof (e as { digest?: unknown })?.digest === "string" && (e as { digest: string }).digest.startsWith("NEXT_REDIRECT");

function withParam(path: string, key: string, value: string) {
  const [base, hash] = path.split("#");
  const url = new URL(base, "http://x");
  url.searchParams.delete("ok");
  url.searchParams.delete("error");
  url.searchParams.set(key, value);
  return `${url.pathname}${url.search}${hash ? `#${hash}` : ""}`;
}

/**
 * Wraps every admin mutation: re-checks admin (never trust the page), runs the work,
 * revalidates public pages and redirects back with ?ok= or ?error=.
 * `fn` may return a string (success message) or { message, to } to redirect elsewhere.
 */
export async function adminAction(back: string, fn: (actor: string) => Promise<string | { message: string; to: string } | void>, revalidate: string[] = []): Promise<never> {
  const admin = await requireAdmin();
  let target = back;
  let param: ["ok" | "error", string];
  try {
    const res = await fn(admin.email);
    if (res && typeof res === "object") {
      target = res.to;
      param = ["ok", res.message];
    } else param = ["ok", res || "Saved."];
    for (const p of ["/", ...revalidate]) revalidatePath(p);
    revalidatePath("/admin", "layout");
  } catch (e) {
    if (isRedirect(e)) throw e;
    const known = e instanceof AdminError || e instanceof UploadError || e instanceof EntryError || e instanceof GiveawayError;
    if (!known) console.error("[admin action]", e);
    param = ["error", known ? (e as Error).message : "Something went wrong — check the server log."];
  }
  redirect(withParam(target, param[0], param[1]));
}

export const PUBLIC_PATHS = {
  comps: (slug?: string) => ["/competitions", "/live", "/winners", ...(slug ? [`/competitions/${slug}`] : [])],
  shop: (slug?: string) => ["/shop", "/collections/under-50", ...(slug ? [`/products/${slug}`] : [])],
  giveaway: (slug?: string) => ["/winners", "/live", ...(slug ? [`/giveaway/${slug}`] : [])],
};
