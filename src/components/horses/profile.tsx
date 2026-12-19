import { Trophy } from "lucide-react";
import { jumpHeight } from "@/lib/sport";

type Named = { name?: unknown; shortname?: unknown };
const names = (x: unknown, key: keyof Named = "name") =>
  (Array.isArray(x) ? x : []).map((v: Named | string) => (typeof v === "string" ? v : String(v?.[key] ?? v?.name ?? ""))).filter(Boolean);

const height = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

type Props = {
  jumpscore: number | null; dressagescore: number | null; eventingscore: number | null;
  predicates: unknown; riders: unknown; gek: unknown;
};

/** The facts HorseTelex prints under a horse's name (level, titles, licences, riders); each line appears only when it has data. */
export function HorseProfile({ h }: { h: Props }) {
  const sports: string[] = [];
  if (h.jumpscore != null) {
    const m = jumpHeight(h.jumpscore);
    sports.push(m ? `Jumping up to ${height.format(m)} m` : "Jumping");
  }
  if (h.dressagescore != null) sports.push("Dressage");
  if (h.eventingscore != null) sports.push("Eventing");
  const titles = names(h.predicates);
  const licences = names(h.gek, "shortname");
  const riders = names(h.riders);

  const rows: [string, React.ReactNode][] = [];
  if (sports.length)
    rows.push(["Sport level", (
      <span key="s" className="flex flex-wrap gap-1.5">
        {sports.map((s) => (
          <span key={s} className="tnum inline-flex h-7 items-center gap-1.5 rounded-full border border-forest/20 bg-forest/10 px-2.5 text-sm font-semibold text-forest">
            <Trophy aria-hidden className="size-3.5" />{s}
          </span>
        ))}
      </span>
    )]);
  if (titles.length) rows.push(["Titles", <bdi key="t" className="font-medium text-forest">{titles.join(", ")}</bdi>]);
  if (licences.length) rows.push(["Breeding licences", <bdi key="l" className="italic">{licences.join(", ")}</bdi>]);
  if (riders.length) rows.push(["Riders", <bdi key="r">{riders.join(", ")}</bdi>]);
  if (!rows.length) return null;

  return (
    <dl className="grid max-w-3xl grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-2 text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-xs font-medium text-charcoal/55">{k}</dt>
          <dd className="min-w-0 break-words text-charcoal/85">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
