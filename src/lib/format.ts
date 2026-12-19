// English formatting helpers: thousands separators and Gregorian dates.
const nf = new Intl.NumberFormat("en-US");
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const plain = new Intl.NumberFormat("en-US", { useGrouping: false });
const one = new Intl.NumberFormat("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });
const dateTimeFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
const dayFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });

/** Full number with thousands separators: 2,038,356 */
export const num = (v: number) => nf.format(v);
/** Compact for big values: 2M */
export const fmt = (v: number) => (v >= 10_000 ? compact.format(v) : nf.format(v));
/** Digits only, no grouping (years, page numbers). */
export const yr = (v: number) => plain.format(v);
export const pct = (a: number, b: number) => (b ? `${one.format((a / b) * 100)}%` : "—");
export const dateFa = (d: string | Date | null | undefined) => (d ? dateFmt.format(new Date(d)) : "—");
export const dateTimeFa = (d: string | Date | null | undefined) => (d ? dateTimeFmt.format(new Date(d)) : "—");
export const dayFa = (d: string | Date) => dayFmt.format(new Date(d));
/** Accept Persian/Arabic digits typed in search boxes. */
export const toLatinDigits = (s: string) =>
  s.replace(/[\u06f0-\u06f9]/g, (c) => String(c.charCodeAt(0) - 0x06f0)).replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 0x0660));
/** Ordinal: 1 -> "1st", 2 -> "2nd", 11 -> "11th". */
export const ordinalFa = (n: number) => {
  const r = n % 100;
  return `${n}${r >= 11 && r <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
};
