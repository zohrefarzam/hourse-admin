import { fmt, num, pct } from "@/lib/format";
import type { Datum } from "./bar-list";

const FILLS = ["bg-forest", "bg-gold", "bg-sage"];

/** Part-to-whole stacked bar with a legend (≥2 series). Gaps between segments are surface-coloured. */
export function SplitBar({ data }: { data: Datum[] }) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  return (
    <div>
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" role="img" aria-label={data.map((d) => `${d.label} ${pct(d.value, total)}`).join(", ")}>
        {data.map((d, i) => (
          <span key={d.label} className={`grow-x ${FILLS[i % FILLS.length]}`} style={{ width: `${(d.value / total) * 100}%` }} title={`${d.label}: ${num(d.value)}`} />
        ))}
      </div>
      <ul className="mt-4 grid grid-cols-3 gap-3">
        {data.map((d, i) => (
          <li key={d.label} className="text-sm">
            <span className="flex items-center gap-1.5 text-charcoal/70">
              <span aria-hidden className={`size-2.5 rounded-sm ${FILLS[i % FILLS.length]}`} />
              {d.label}
            </span>
            <span className="tnum mt-0.5 block text-lg font-bold">{fmt(d.value)}</span>
            <span className="tnum text-xs text-charcoal/55">{pct(d.value, total)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
