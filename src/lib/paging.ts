import { toLatinDigits } from "@/lib/format";

export const PAGE_SIZE = 20;

export type SearchParams = Record<string, string | string[] | undefined>;

export function pageParam(sp: SearchParams, key = "page") {
  const raw = sp[key];
  const n = Number(toLatinDigits((Array.isArray(raw) ? raw[0] : raw) ?? ""));
  return Number.isInteger(n) && n >= 1 ? Math.min(n, 100_000) : 1;
}

/** Slice an in-memory list; an out-of-range page falls back to the last one. */
export function paginate<T>(rows: T[], page: number, size = PAGE_SIZE) {
  const totalPages = Math.max(1, Math.ceil(rows.length / size));
  const p = Math.min(Math.max(1, page), totalPages);
  const offset = (p - 1) * size;
  return { rows: rows.slice(offset, offset + size), page: p, totalPages, offset };
}

/** Current URL with one page param changed; other tables on the page keep their own page. */
export function hrefWith(path: string, sp: SearchParams, key: string, page: number) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    if (k === key || v == null) continue;
    for (const x of Array.isArray(v) ? v : [v]) q.append(k, x);
  }
  if (page > 1) q.set(key, String(page));
  const s = q.toString();
  return s ? `${path}?${s}` : path;
}
