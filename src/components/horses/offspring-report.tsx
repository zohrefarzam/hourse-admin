import Link from "next/link";
import { ArrowRight, Ellipsis } from "lucide-react";
import { num, yr } from "@/lib/format";
import { JUMP_HEIGHT } from "@/lib/sport";
import type { Datum } from "@/components/charts/bar-list";

export function OffspringReportLink({ id, total, label = "Offspring" }: { id: string; total: number; label?: string }) {
  return (
    <Link
      href={`/admin/horses/${id}/offspring`}
      className="press inline-flex h-10 items-center gap-2 rounded-full border border-line bg-white ps-1.5 pe-4 text-sm font-semibold text-forest hover:border-forest/40 hover:bg-forest/[0.04] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
    >
      <span aria-hidden className="grid size-7 place-items-center rounded-full bg-charcoal/45 text-white">
        <Ellipsis className="size-4" />
      </span>
      {label}
      <span className="tnum text-charcoal/60">{num(total)}</span>
      <ArrowRight aria-hidden className="size-4" />
    </Link>
  );
}

/** Birth-year columns; the tooltip also gives the foal's age this year. */
export function yearData(years: { year: number; count: number }[], now: number): Datum[] {
  return years.map(({ year, count }) => {
    const age = now - year;
    return { label: `${yr(year)}, ${age > 0 ? `${num(age)} years old` : age === 0 ? "foal of this year" : "not yet born"}`, tick: yr(year), value: count };
  });
}

/** Highest jumping level, tallest first; codes without a known height share one bar. */
export function jumpData(jumps: { code: number; count: number }[]): Datum[] {
  const by = new Map<number, number>();
  let unknown = 0;
  for (const j of jumps) {
    const m = JUMP_HEIGHT[j.code];
    if (m) by.set(m, (by.get(m) ?? 0) + j.count);
    else unknown += j.count;
  }
  const out: Datum[] = [...by].sort((a, b) => b[0] - a[0]).map(([m, c]) => ({ label: `${m.toFixed(2)} m`, value: c }));
  if (unknown) out.push({ label: "Unknown height", value: unknown });
  return out;
}
