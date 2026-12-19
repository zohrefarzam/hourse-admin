import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { yr } from "@/lib/format";
import { hrefWith, type SearchParams } from "@/lib/paging";

/** [1, …, p-1, p, p+1, …, last]; null = ellipsis */
function windowed(page: number, last: number): (number | null)[] {
  const keep = new Set([1, last, page - 1, page, page + 1].filter((n) => n >= 1 && n <= last));
  const out: (number | null)[] = [];
  let prev = 0;
  for (const n of [...keep].sort((a, b) => a - b)) {
    if (n - prev > 1) out.push(null);
    out.push(n);
    prev = n;
  }
  return out;
}

const base = "press inline-flex items-center justify-center rounded-full text-sm font-medium transition-colors";
const off = "pointer-events-none opacity-40";

/**
 * With `totalPages` (count known) shows numbered pages; otherwise only prev / next.
 * Links, so every page is a shareable URL and works without JS.
 */
export function Pagination({
  page,
  hasNext,
  totalPages,
  hrefFor,
  keepScroll,
}: {
  page: number;
  hasNext: boolean;
  totalPages?: number;
  hrefFor: (page: number) => string;
  /** For a table inside a longer page, so changing page does not jump to the top. */
  keepScroll?: boolean;
}) {
  const scroll = keepScroll ? false : undefined;
  const step = `${base} h-10 gap-1 border border-line-strong bg-white px-3.5 hover:border-forest/30 hover:text-forest`;
  const known = totalPages != null && totalPages > 1;
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-3 rounded-full border border-line bg-white p-1.5 ps-5">
      <p className="tnum text-sm text-charcoal/60">
        Page <span className="font-semibold text-charcoal">{yr(page)}</span>
        {known && <> of {yr(totalPages)}</>}
      </p>

      <div className="flex items-center gap-1">
        <Link href={hrefFor(page - 1)} scroll={scroll} aria-disabled={page <= 1} tabIndex={page <= 1 ? -1 : undefined} rel="prev" className={`${step} ${page <= 1 ? off : ""}`}>
          <ChevronLeft aria-hidden className="size-4" /> Previous
        </Link>

        {known && (
          <ol className="mx-1 hidden items-center gap-1 sm:flex">
            {windowed(page, totalPages).map((n, i) =>
              n === null ? (
                <li key={`gap${i}`} aria-hidden className="w-6 text-center text-charcoal/40">…</li>
              ) : (
                <li key={n}>
                  <Link
                    href={hrefFor(n)}
                    scroll={scroll}
                    aria-current={n === page ? "page" : undefined}
                    aria-label={`Page ${yr(n)}`}
                    className={`${base} tnum h-10 min-w-10 px-3 ${n === page ? "bg-forest text-ivory" : "text-charcoal/70 hover:bg-forest/[0.06] hover:text-forest"}`}
                  >
                    {yr(n)}
                  </Link>
                </li>
              ),
            )}
          </ol>
        )}

        <Link href={hrefFor(page + 1)} scroll={scroll} aria-disabled={!hasNext} tabIndex={!hasNext ? -1 : undefined} rel="next" className={`${step} ${!hasNext ? off : ""}`}>
          Next <ChevronRight aria-hidden className="size-4" />
        </Link>
      </div>
    </nav>
  );
}

/** Pagination for one table among several on a page, keyed by its own search param. Hidden when everything fits on one page. */
export function TablePager({ page, totalPages, path, sp, param = "page", keepScroll = true }: {
  page: number; totalPages: number; path: string; sp: SearchParams; param?: string; keepScroll?: boolean;
}) {
  if (totalPages <= 1) return null;
  return (
    <Pagination
      page={page}
      totalPages={totalPages}
      hasNext={page < totalPages}
      keepScroll={keepScroll}
      hrefFor={(p) => hrefWith(path, sp, param, Math.min(Math.max(1, p), totalPages))}
    />
  );
}
