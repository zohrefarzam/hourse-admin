"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, RotateCcw, Search, X } from "lucide-react";
import { toLatinDigits } from "@/lib/format";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Opt = { value: string; label: string };
type Values = { q: string; sex: string; studbook: string; from: string; to: string; sort: string; results: boolean };

const ALL = "__all__"; // Radix Select forbids an empty-string item value

function Dropdown({ name, label, value, options, onChange, withAll = true }: { name: string; label: string; value: string; options: Opt[]; onChange: (v: string) => void; withAll?: boolean }) {
  return (
    <Field label={label}>
      <Select dir="rtl" name={name} value={value || ALL} onValueChange={(v) => onChange(v === ALL ? "" : v)}>
        <SelectTrigger aria-label={label} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper" sideOffset={6} className="max-h-72">
          {withAll && <SelectItem value={ALL}>همه</SelectItem>}
          {options.map((o) => <SelectItem key={o.value} value={o.value}><bdi>{o.label}</bdi></SelectItem>)}
        </SelectContent>
      </Select>
    </Field>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5 text-xs font-semibold text-charcoal/70">
      <span>{label}</span>
      {children}
    </div>
  );
}

function Chip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <button
      type="button"
      onClick={onRemove}
      aria-label={`حذف فیلتر ${label}`}
      className="press inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-forest/8 ps-3 pe-2 text-xs font-medium text-forest transition-colors hover:bg-forest/14"
    >
      <bdi>{label}</bdi>
      <X aria-hidden className="size-3.5" />
    </button>
  );
}

/**
 * Filters apply as you type or choose: no submit button.
 * Text fields are debounced; selects and the checkbox apply at once. Page resets to 1.
 * Never import server-only modules here (the DB layer pulls in `pg`).
 */
export function HorseFilterForm({
  initial,
  sexes,
  sorts,
  studbooks,
}: {
  initial: Values;
  sexes: Opt[];
  sorts: Opt[];
  studbooks: Opt[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, start] = useTransition();
  const [v, setV] = useState<Values>(initial);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  function push(next: Values) {
    const p = new URLSearchParams();
    const q = next.q.trim();
    if (q) p.set("q", q);
    if (next.sex) p.set("sex", next.sex);
    if (next.studbook) p.set("studbook", next.studbook);
    const from = toLatinDigits(next.from).trim();
    const to = toLatinDigits(next.to).trim();
    if (from) p.set("from", from);
    if (to) p.set("to", to);
    if (next.results) p.set("results", "1");
    if (next.sort && next.sort !== "newest") p.set("sort", next.sort);
    const s = p.toString();
    start(() => router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false }));
  }

  /** immediate = selects/checkbox/chips; otherwise debounce while typing */
  function set(patch: Partial<Values>, immediate = true) {
    const next = { ...v, ...patch };
    setV(next);
    clearTimeout(timer.current);
    if (immediate) push(next);
    else timer.current = setTimeout(() => push(next), 400);
  }

  const label = (opts: Opt[], val: string) => opts.find((o) => o.value === val)?.label ?? val;
  const chips: { key: string; text: string; clear: Partial<Values> }[] = [];
  if (v.q.trim()) chips.push({ key: "q", text: `«${v.q.trim()}»`, clear: { q: "" } });
  if (v.sex) chips.push({ key: "sex", text: label(sexes, v.sex), clear: { sex: "" } });
  if (v.studbook) chips.push({ key: "sb", text: label(studbooks, v.studbook), clear: { studbook: "" } });
  if (v.from) chips.push({ key: "from", text: `از ${v.from}`, clear: { from: "" } });
  if (v.to) chips.push({ key: "to", text: `تا ${v.to}`, clear: { to: "" } });
  if (v.results) chips.push({ key: "res", text: "دارای نتایج مسابقه", clear: { results: false } });

  return (
    <form
      role="search"
      aria-label="فیلتر اسب‌ها"
      onSubmit={(e) => {
        e.preventDefault();
        clearTimeout(timer.current);
        push(v);
      }}
      className="space-y-4 rounded-2xl border border-line bg-white p-4 sm:p-5"
    >
      <div className="relative">
        <Search aria-hidden className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-charcoal/45" />
        <Input
          name="q"
          value={v.q}
          onChange={(e) => set({ q: e.target.value }, false)}
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          placeholder="جست‌وجوی نام یا شناسه‌ی اسب…"
          aria-label="جست‌وجوی اسب‌ها"
          className="ps-10 pe-10"
        />
        <Loader2
          aria-hidden
          className={`absolute end-4 top-1/2 size-4 -translate-y-1/2 animate-spin text-forest transition-opacity duration-150 ${pending ? "opacity-100" : "opacity-0"}`}
        />
        <span role="status" className="sr-only">{pending ? "در حال بارگذاری…" : ""}</span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <Dropdown name="sex" label="جنسیت" value={v.sex} options={sexes} onChange={(x) => set({ sex: x })} />
        <Dropdown name="studbook" label="دفتر نژاد" value={v.studbook} options={studbooks} onChange={(x) => set({ studbook: x })} />
        <Field label="سال تولد از">
          <Input name="from" value={v.from} onChange={(e) => set({ from: e.target.value }, false)} inputMode="numeric" autoComplete="off" placeholder="مثلاً ۲۰۱۰" />
        </Field>
        <Field label="سال تولد تا">
          <Input name="to" value={v.to} onChange={(e) => set({ to: e.target.value }, false)} inputMode="numeric" autoComplete="off" placeholder="مثلاً ۲۰۲۰" />
        </Field>
        <Dropdown withAll={false} name="sort" label="مرتب‌سازی" value={v.sort} options={sorts} onChange={(x) => set({ sort: x || "newest" })} />
        <label className="flex h-10 cursor-pointer items-center gap-2.5 self-end rounded-full border border-line-strong bg-white px-4 text-sm transition-colors hover:border-sage has-data-[state=checked]:border-forest/40 has-data-[state=checked]:bg-forest/5">
          <Checkbox name="results" checked={v.results} onCheckedChange={(c) => set({ results: c === true })} />
          دارای نتایج مسابقه
        </label>
      </div>

      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
          <span className="text-xs font-semibold text-charcoal/60">فیلترهای فعال</span>
          {chips.map((c) => <Chip key={c.key} label={c.text} onRemove={() => set(c.clear)} />)}
          <button
            type="button"
            onClick={() => set({ q: "", sex: "", studbook: "", from: "", to: "", results: false })}
            className="press ms-auto inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium text-charcoal/70 transition-colors hover:bg-ivory hover:text-forest"
          >
            <RotateCcw aria-hidden className="size-3.5" /> پاک کردن همه
          </button>
        </div>
      )}
    </form>
  );
}
