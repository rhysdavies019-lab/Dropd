import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type SP = Promise<Record<string, string | string[] | undefined>>;
export const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function Flash({ sp }: { sp: Record<string, string | string[] | undefined> }) {
  const ok = one(sp.ok);
  const error = one(sp.error);
  if (!ok && !error) return null;
  return (
    <div role={error ? "alert" : "status"} className={cn("mb-6 border-2 p-3 text-[14px] font-semibold", error ? "border-[#B00020] bg-paper text-[#B00020]" : "border-ink bg-cream")}>
      {error || ok}
    </div>
  );
}

export function AdminTitle({ title, children, back }: { title: ReactNode; children?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-6">
      {back && (
        <Link href={back.href} className="eyebrow mb-2 inline-block text-smoke hover:text-ink">
          ← {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-[clamp(2rem,6vw,3.25rem)] leading-none">{title}</h1>
        {children && <div className="flex flex-wrap gap-2">{children}</div>}
      </div>
    </div>
  );
}

export function Card({ title, children, className, id }: { title?: ReactNode; children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={cn("mb-6 border-2 border-ink bg-paper p-4 sm:p-6", className)}>
      {title && <h2 className="mb-4 font-sans text-[13px] font-extrabold tracking-[0.14em]" style={{ fontStretch: "125%" }}>{title}</h2>}
      {children}
    </section>
  );
}

export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="border-2 border-ink bg-paper p-4">
      <p className="eyebrow text-smoke">{label}</p>
      <p className="mt-2 font-display text-[36px] leading-none">{value}</p>
      {sub && <p className="mt-1 text-[12px] text-smoke">{sub}</p>}
    </div>
  );
}

export function Field({ label, name, children, hint, className }: { label: string; name?: string; children?: ReactNode; hint?: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label className="label" htmlFor={name}>{label}</label>
      {children}
      {hint && <p className="mt-1 text-[12px] text-smoke">{hint}</p>}
    </div>
  );
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: ReactNode; wrapClass?: string }) {
  const { label, hint, wrapClass, className, ...rest } = props;
  return (
    <Field label={label} name={rest.id ?? rest.name} hint={hint} className={wrapClass}>
      <input id={rest.id ?? rest.name} className={cn("field disabled:cursor-not-allowed disabled:bg-line/60 disabled:text-smoke", className)} {...rest} />
    </Field>
  );
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: ReactNode; wrapClass?: string }) {
  const { label, hint, wrapClass, className, ...rest } = props;
  return (
    <Field label={label} name={rest.id ?? rest.name} hint={hint} className={wrapClass}>
      <textarea id={rest.id ?? rest.name} rows={rest.rows ?? 4} className={cn("field disabled:bg-line/60", className)} {...rest} />
    </Field>
  );
}

export function Select({ label, options, hint, wrapClass, ...rest }: React.SelectHTMLAttributes<HTMLSelectElement> & { label: string; options: (string | [string, string])[]; hint?: ReactNode; wrapClass?: string }) {
  return (
    <Field label={label} name={rest.id ?? rest.name} hint={hint} className={wrapClass}>
      <select id={rest.id ?? rest.name} className="field disabled:bg-line/60" {...rest}>
        {options.map((o) => {
          const [v, l] = Array.isArray(o) ? o : [o, o];
          return <option key={v} value={v}>{l}</option>;
        })}
      </select>
    </Field>
  );
}

export function Badge({ children, tone = "ink" }: { children: ReactNode; tone?: "ink" | "gold" | "red" | "navy" | "line" }) {
  const t = { ink: "bg-ink text-paper", gold: "bg-gold text-ink", red: "bg-[#B00020] text-paper", navy: "bg-navy text-cream", line: "border border-ink text-ink" };
  return <span className={cn("inline-block px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.12em]", t[tone])}>{children}</span>;
}

export function StatusBadge({ status }: { status: string }) {
  const tone = ({ LIVE: "gold", PAID: "gold", DRAFT: "line", ARCHIVED: "line", CANCELLED: "line", REFUNDED: "red", BLOCKED: "red", NEW: "navy", DRAWN: "ink", CLOSED: "ink", DISPATCHED: "ink", SOLD: "ink" } as const)[status as "LIVE"] ?? "line";
  return <Badge tone={tone}>{status}</Badge>;
}

export function Table({ head, children, empty }: { head: ReactNode[]; children: ReactNode; empty?: string }) {
  const hasRows = Array.isArray(children) ? children.length > 0 : Boolean(children);
  return (
    <div className="-mx-4 overflow-x-auto sm:mx-0">
      <table className="w-full min-w-[640px] border-collapse text-[13px]">
        <thead>
          <tr className="border-b-2 border-ink text-left">
            {head.map((h, i) => (
              <th key={i} className="whitespace-nowrap px-3 py-2 text-[10px] font-bold uppercase tracking-[0.14em] text-smoke">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="[&_td]:border-b [&_td]:border-line [&_td]:px-3 [&_td]:py-2.5 [&_td]:align-top">
          {hasRows ? children : (
            <tr>
              <td colSpan={head.length} className="py-8 text-center text-smoke">{empty ?? "Nothing here yet."}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export function Submit({ children, variant = "solid", className, name, value, formAction }: { children: ReactNode; variant?: "solid" | "ghost" | "danger"; className?: string; name?: string; value?: string; formAction?: (fd: FormData) => void | Promise<void> }) {
  return (
    <button type="submit" name={name} value={value} formAction={formAction} className={cn("btn min-h-[42px] px-4 text-[12px]", variant === "ghost" && "btn-ghost", variant === "danger" && "border-[#B00020] bg-[#B00020]", className)}>
      {children}
    </button>
  );
}

export function SearchBar({ action, params, placeholder, children }: { action: string; params: Record<string, string>; placeholder: string; children?: ReactNode }) {
  return (
    <form action={action} className="mb-4 flex flex-wrap items-end gap-2">
      <input name="q" defaultValue={params.q ?? ""} placeholder={placeholder} className="field max-w-xs flex-1" aria-label="Search" />
      {children}
      <button className="btn min-h-[48px] px-4 text-[12px]">Filter</button>
    </form>
  );
}
