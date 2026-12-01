export class AdminError extends Error {}

/** "12.50" / "£12.50" / "12" → pence. Empty → null. Throws on junk or negatives. */
export function poundsToPence(input: FormDataEntryValue | null | undefined, field = "Price"): number | null {
  const raw = String(input ?? "").replace(/[£,\s]/g, "");
  if (!raw) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) throw new AdminError(`${field}: enter an amount in pounds, e.g. 2.49`);
  return Math.round(parseFloat(raw) * 100);
}

export function requiredPence(input: FormDataEntryValue | null | undefined, field: string) {
  const v = poundsToPence(input, field);
  if (v == null) throw new AdminError(`${field} is required.`);
  return v;
}

export const penceToPounds = (p: number | null | undefined) => (p == null ? "" : (p / 100).toFixed(2));

export function intField(input: FormDataEntryValue | null | undefined, field: string, opts: { min?: number; max?: number; optional?: boolean } = {}) {
  const raw = String(input ?? "").trim();
  if (!raw) {
    if (opts.optional) return null;
    throw new AdminError(`${field} is required.`);
  }
  if (!/^-?\d+$/.test(raw)) throw new AdminError(`${field} must be a whole number.`);
  const n = parseInt(raw, 10);
  if (opts.min != null && n < opts.min) throw new AdminError(`${field} must be at least ${opts.min}.`);
  if (opts.max != null && n > opts.max) throw new AdminError(`${field} must be ${opts.max} or less.`);
  return n;
}

export const str = (v: FormDataEntryValue | null | undefined) => String(v ?? "").trim();
export const optStr = (v: FormDataEntryValue | null | undefined) => {
  const s = str(v);
  return s ? s : null;
};

export function toCsv(rows: (string | number | null | undefined | Date | boolean)[][]) {
  const cell = (v: string | number | null | undefined | Date | boolean) => {
    if (v == null) return "";
    const s = v instanceof Date ? v.toISOString() : String(v);
    // Neutralise spreadsheet formula injection.
    const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
    return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  return rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}

export function moveItem<T>(arr: T[], index: number, dir: -1 | 1) {
  const a = [...arr];
  const j = index + dir;
  if (index < 0 || index >= a.length || j < 0 || j >= a.length) return a;
  [a[index], a[j]] = [a[j], a[index]];
  return a;
}
