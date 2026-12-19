import { fmt, num } from "@/lib/format";

export type Datum = { label: string; value: number; tick?: string };

/** Horizontal ranked bars: value labelled directly, no legend needed for one series. */
export function BarList({ data, unit = "horses" }: { data: Datum[]; unit?: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ol className="space-y-2.5">
      {data.map((d, i) => (
        <li key={d.label} className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 text-sm" title={`${d.label}: ${num(d.value)} ${unit}`}>
          <span dir="ltr" className="truncate text-end text-charcoal/80">{d.label}</span>
          <span className="h-2 rounded-e-full bg-soft" aria-hidden>
            <span className="grow-x block h-full rounded-e-full bg-forest" style={{ width: `${(d.value / max) * 100}%`, animationDelay: `${i * 45}ms` }} />
          </span>
          <span className="tnum w-16 text-end font-semibold">{fmt(d.value)}</span>
        </li>
      ))}
    </ol>
  );
}
