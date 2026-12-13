import { fmt, num } from "@/lib/format";
import type { Datum } from "./bar-list";

/** Vertical columns for an ordered series. In RTL the oldest value sits on the right. */
export function ColumnChart({ data, unit = "اسب" }: { data: Datum[]; unit?: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <figure>
      <div className="flex h-52 items-end gap-1.5 overflow-x-clip border-b border-line" role="img" aria-label={`نمودار ستونی: ${data.map((d) => `${d.label} ${num(d.value)}`).join("، ")}`}>
        {data.map((d, i) => (
          <div key={d.label} className="group relative flex h-full min-w-0 flex-1 flex-col justify-end" title={`${d.label}: ${num(d.value)} ${unit}`}>
            <span className="tnum pointer-events-none mb-1 text-center text-[10px] font-semibold text-charcoal/70 opacity-0 transition-opacity group-hover:opacity-100">{fmt(d.value)}</span>
            <span className="grow-y block rounded-t-md bg-forest transition-colors duration-200 group-hover:bg-gold" style={{ height: `${Math.max(1, (d.value / max) * 85)}%`, animationDelay: `${i * 30}ms` }} />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-1.5 overflow-x-clip text-[10px] text-charcoal/60">
        {data.map((d, i) => (
          <span key={d.label} className="tnum min-w-0 flex-1 whitespace-nowrap text-center">{i % 2 === 0 ? (d.tick ?? d.label) : ""}</span>
        ))}
      </div>
    </figure>
  );
}
