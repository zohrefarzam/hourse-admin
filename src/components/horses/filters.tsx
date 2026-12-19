"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, RotateCcw, Search } from "lucide-react";
import { toLatinDigits } from "@/lib/format";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Opt = { value: string; label: string };
type Values = { name: string; father: string; mother: string; damsire: string; year: string; fei: string; studbook: string; ueln: string; chip: string };
type TextKey = Exclude<keyof Values, "studbook">;

const ALL = "__all__"; // Radix Select forbids an empty-string item value

const TEXT_FIELDS: { key: TextKey; label: string; numeric?: boolean }[] = [
  { key: "name", label: "Name of the horse" },
  { key: "father", label: "Father" },
  { key: "mother", label: "Name mother" },
  { key: "damsire", label: "Dam sire" },
  { key: "year", label: "Year of birth", numeric: true },
  { key: "fei", label: "FEI nr." },
];

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5 text-sm font-semibold text-forest">
      <span>{label}</span>
      {children}
    </label>
  );
}

const EMPTY: Values = { name: "", father: "", mother: "", damsire: "", year: "", fei: "", studbook: "", ueln: "", chip: "" };

export function HorseFilterForm({ initial, studbooks }: { initial: Values; studbooks: Opt[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, start] = useTransition();
  const [v, setV] = useState<Values>(initial);

  function push(next: Values) {
    const p = new URLSearchParams();
    for (const [k, val] of Object.entries(next)) {
      const t = toLatinDigits(val).trim();
      if (t) p.set(k, t);
    }
    const s = p.toString();
    start(() => router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false }));
  }

  const dirty = Object.values(v).some(Boolean);

  return (
    <form
      role="search"
      aria-label="Find a horse"
      onSubmit={(e) => {
        e.preventDefault();
        push(v);
      }}
      className="rounded-2xl border border-line bg-white p-4 sm:p-5"
    >
      <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
        {TEXT_FIELDS.map((f) => (
          <Field key={f.key} label={f.label}>
            <Input
              name={f.key}
              value={v[f.key]}
              onChange={(e) => setV({ ...v, [f.key]: e.target.value })}
              inputMode={f.numeric ? "numeric" : undefined}
              autoComplete="off"
            />
          </Field>
        ))}
        <Field label="Studbook">
          <Select dir="ltr" name="studbook" value={v.studbook || ALL} onValueChange={(x) => setV({ ...v, studbook: x === ALL ? "" : x })}>
            <SelectTrigger aria-label="Studbook" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" sideOffset={6} className="max-h-72">
              <SelectItem value={ALL}>All</SelectItem>
              {studbooks.map((o) => <SelectItem key={o.value} value={o.value}><bdi>{o.label}</bdi></SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
        <Field label="UELN / Studbook number">
          <Input name="ueln" value={v.ueln} onChange={(e) => setV({ ...v, ueln: e.target.value })} autoComplete="off" />
        </Field>
        <Field label="Microchip number">
          <Input name="chip" value={v.chip} onChange={(e) => setV({ ...v, chip: e.target.value })} inputMode="numeric" autoComplete="off" />
        </Field>
      </div>

      <div className="mt-5 flex items-center justify-end gap-3">
        {dirty && (
          <button
            type="button"
            onClick={() => {
              setV(EMPTY);
              push(EMPTY);
            }}
            className="press inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 text-sm font-medium text-charcoal/70 transition-colors hover:bg-ivory hover:text-forest"
          >
            <RotateCcw aria-hidden className="size-4" /> Clear all
          </button>
        )}
        <button
          type="submit"
          className="press inline-flex h-10 cursor-pointer items-center gap-2 rounded-md bg-forest px-6 text-sm font-semibold uppercase text-white transition-colors hover:bg-forest/90"
        >
          {pending ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <Search aria-hidden className="size-4" />}
          Search
        </button>
        <span role="status" className="sr-only">{pending ? "Loading…" : ""}</span>
      </div>
    </form>
  );
}
