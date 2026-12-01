const TZ = "Europe/London";

export function gbp(pence: number, opts: { trim?: boolean } = {}) {
  const pounds = pence / 100;
  const whole = Number.isInteger(pounds);
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    minimumFractionDigits: opts.trim && whole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(pounds);
}

function ukParts(d: Date, weekday: "long" | "short", month: "long" | "short") {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday, day: "numeric", month, year: "numeric" }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return { weekday: get("weekday"), day: get("day"), month: get("month"), year: get("year") };
}

/** "Sunday 6 December 2026, 8pm" */
export function drawDateLong(d: Date) {
  const p = ukParts(d, "long", "long");
  return `${p.weekday} ${p.day} ${p.month} ${p.year}, ${timeShort(d)}`;
}

/** "Sun 6 Dec 2026, 8pm" */
export function drawDateShort(d: Date) {
  const p = ukParts(d, "short", "short");
  return `${p.weekday} ${p.day} ${p.month} ${p.year}, ${timeShort(d)}`;
}

/** "SUNDAY 6 DEC 8PM" (marquee style) */
export function drawDateMarquee(d: Date) {
  const p = ukParts(d, "long", "short");
  return `${p.weekday} ${p.day} ${p.month} ${timeShort(d)}`.toUpperCase();
}

/** "8pm" / "7:30pm" */
export function timeShort(d: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true }).formatToParts(d);
  const hour = parts.find((p) => p.type === "hour")?.value ?? "";
  const minute = parts.find((p) => p.type === "minute")?.value ?? "00";
  const period = (parts.find((p) => p.type === "dayPeriod")?.value ?? "").toLowerCase().replace(/\./g, "").replace(/\s/g, "");
  return `${hour}${minute === "00" ? "" : `:${minute}`}${period}`;
}

export function dateTime(d: Date) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: TZ, dateStyle: "medium", timeStyle: "short" }).format(d);
}

export function dateOnly(d: Date) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "numeric", month: "long", year: "numeric" }).format(d);
}

/** yyyy-mm-dd in UK time */
export function ukDateKey(d: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** Start of the current calendar month in UK time, as a UTC Date. */
export function ukMonthStart(now = new Date()) {
  const [y, m] = ukDateKey(now).split("-").map(Number);
  // Midnight UK on the 1st: try both possible offsets (GMT / BST) and pick the one that maps back to day 1.
  for (const offset of [0, 1]) {
    const candidate = new Date(Date.UTC(y, m - 1, 1, 0 - offset, 0, 0));
    const key = ukDateKey(candidate);
    if (key.endsWith("-01") && key.startsWith(`${y}-${String(m).padStart(2, "0")}`)) {
      const prev = new Date(candidate.getTime() - 60_000);
      if (!ukDateKey(prev).startsWith(`${y}-${String(m).padStart(2, "0")}`)) return candidate;
    }
  }
  return new Date(Date.UTC(y, m - 1, 1));
}

/** <input type="datetime-local"> value in UK time */
export function toUkInput(d: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

/** Parse a datetime-local value entered as UK time into a UTC Date. */
export function fromUkInput(value: string) {
  const [date, time] = value.split("T");
  const [y, mo, da] = date.split("-").map(Number);
  const [h, mi] = (time || "00:00").split(":").map(Number);
  for (const offset of [0, 1]) {
    const candidate = new Date(Date.UTC(y, mo - 1, da, h - offset, mi));
    if (toUkInput(candidate) === `${date}T${String(h).padStart(2, "0")}:${String(mi).padStart(2, "0")}`) return candidate;
  }
  return new Date(Date.UTC(y, mo - 1, da, h, mi));
}

export function ageOn(dob: Date, on = new Date()) {
  let age = on.getUTCFullYear() - dob.getUTCFullYear();
  const m = on.getUTCMonth() - dob.getUTCMonth();
  if (m < 0 || (m === 0 && on.getUTCDate() < dob.getUTCDate())) age--;
  return age;
}

export function firstName(name?: string | null) {
  return (name || "").trim().split(/\s+/)[0] || "";
}

export function pct(sold: number, cap: number) {
  if (!cap) return 0;
  return Math.min(100, Math.floor((sold / cap) * 100));
}

export function slugify(s: string) {
  return s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
}

export function normaliseEmail(email: string) {
  return email.trim().toLowerCase();
}

/** Strips gmail dots/plus tags — used to spot duplicate accounts for referrals. */
export function canonicalEmail(email: string) {
  const [local, domain] = normaliseEmail(email).split("@");
  if (!domain) return email;
  let l = local.split("+")[0];
  if (domain === "gmail.com" || domain === "googlemail.com") l = l.replace(/\./g, "");
  return `${l}@${domain === "googlemail.com" ? "gmail.com" : domain}`;
}

export function normaliseHandle(handle: string) {
  return handle.trim().replace(/^@+/, "").replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/\/.*$/, "").toLowerCase();
}

export function normalisePhone(phone: string) {
  const digits = phone.replace(/[^\d+]/g, "");
  if (digits.startsWith("+44")) return `0${digits.slice(3)}`;
  if (digits.startsWith("44") && digits.length > 11) return `0${digits.slice(2)}`;
  return digits;
}
