// Persian formatting helpers: Persian digits, «٬» thousands separator, Jalali dates.
const nf = new Intl.NumberFormat("fa-IR");
const compact = new Intl.NumberFormat("fa-IR", { notation: "compact", maximumFractionDigits: 1 });
const plain = new Intl.NumberFormat("fa-IR", { useGrouping: false });
const one = new Intl.NumberFormat("fa-IR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const dateFmt = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { day: "numeric", month: "long", year: "numeric" });
const dateTimeFmt = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
const dayFmt = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { day: "numeric", month: "short" });

/** Full number with thousands separators: ۲٬۰۳۸٬۳۵۶ */
export const num = (v: number) => nf.format(v);
/** Compact for big values: ۲ میلیون */
export const fmt = (v: number) => (v >= 10_000 ? compact.format(v) : nf.format(v));
/** Digits only, no grouping (years, page numbers). */
export const yr = (v: number) => plain.format(v);
export const pct = (a: number, b: number) => (b ? `${one.format((a / b) * 100)}٪` : "—");
export const dateFa = (d: string | Date | null | undefined) => (d ? dateFmt.format(new Date(d)) : "—");
export const dateTimeFa = (d: string | Date | null | undefined) => (d ? dateTimeFmt.format(new Date(d)) : "—");
export const dayFa = (d: string | Date) => dayFmt.format(new Date(d));
/** Accept Persian/Arabic digits typed in search boxes. */
export const toLatinDigits = (s: string) =>
  s.replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x06f0)).replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660));
const ORD = ["اول", "دوم", "سوم", "چهارم", "پنجم", "ششم", "هفتم", "هشتم", "نهم", "دهم"];
/** Ordinal word: ۱ -> «اول», ۳ -> «سوم». */
export const ordinalFa = (n: number) => ORD[n - 1] ?? `${yr(n)}ام`;
