import Link from "next/link";
import { getBroods, getDamLine, getOffspring, getSiblings, type HorseDetail } from "@/lib/db/horses";
import { num, ordinalFa, yr } from "@/lib/format";
import {
  damLineKinship, kinChildLabel, kinLabel, parentage, splitSiblings,
  type Brood, type DamLineLevel, type Kinship, type Pedigree,
} from "@/lib/pedigree";
import { HorseTable, type RowExpand } from "@/components/horses/horse-table";
import { TablePager } from "@/components/ui/pagination";
import { PAGE_SIZE, pageParam, paginate, type SearchParams } from "@/lib/paging";
import type { HorseRow } from "@/lib/db/horses";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { PillNav } from "@/components/ui/pill-nav";
import { OffspringReportLink } from "@/components/horses/offspring-report";

export const FAMILY_TABS = [
  { key: "siblings", label: "خواهر و برادرها" },
  { key: "damline", label: "خانواده‌ی مادری" },
  { key: "offspring", label: "فرزندان" },
] as const;
export type FamilyTab = (typeof FAMILY_TABS)[number]["key"];

export const parseTab = (v: string | string[] | undefined): FamilyTab =>
  FAMILY_TABS.find((t) => t.key === (Array.isArray(v) ? v[0] : v))?.key ?? "siblings";

export function FamilyTabs({ id, active }: { id: string; active: FamilyTab }) {
  return <PillNav label="روابط خانوادگی" active={active} items={FAMILY_TABS.map((t) => ({ ...t, href: `/admin/horses/${id}?tab=${t.key}` }))} />;
}

function Stats({ items }: { items: [string, number][] }) {
  return (
    <dl className="flex flex-wrap gap-2">
      {items.map(([k, v]) => (
        <div key={k} className="rounded-xl border border-line px-3 py-2">
          <dt className="text-xs text-charcoal/60">{k}</dt>
          <dd className="tnum text-lg font-bold text-forest">{num(v)}</dd>
        </div>
      ))}
    </dl>
  );
}

function Group({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <div>
        <h3 className="text-sm font-bold">{title}</h3>
        {hint && <p className="mt-0.5 text-xs text-charcoal/60">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

type Paging = { path: string; sp: SearchParams };

function PagedTable({ rows, param, paging, ...rest }: { rows: HorseRow[]; param: string; paging: Paging } & Omit<React.ComponentProps<typeof HorseTable>, "rows">) {
  const pg = paginate(rows, pageParam(paging.sp, param));
  return (
    <div className="space-y-3">
      <HorseTable rows={pg.rows} {...rest} />
      <TablePager page={pg.page} totalPages={pg.totalPages} path={paging.path} sp={paging.sp} param={param} />
    </div>
  );
}

const capNote = (shown: number, total: number, what: string) =>
  total > shown ? <p className="text-xs text-charcoal/55">{num(shown)} {what} از {num(total)} نمایش داده شده است.</p> : null;

export async function Siblings({ h, paging }: { h: HorseDetail; paging: Paging }) {
  if (!h.mother_id) {
    return <EmptyState title="مادر این اسب در پایگاه داده ثبت نشده است" description="بدون رکورد مادر، خواهر و برادرهای تنی و ناتنی مادری مشخص نمی‌شوند." />;
  }
  let data, broods;
  try {
    data = await getSiblings(h);
    broods = await getBroods(data.damOffspring.filter((r) => r.id !== h.id).map((r) => r.id), progenyPages(paging.sp));
  } catch {
    return <ErrorState title="بارگذاری خواهر و برادرها انجام نشد" description="پایگاه داده به‌موقع پاسخ نداد. صفحه را دوباره باز کنید." />;
  }
  const { full, maternalHalf } = splitSiblings(h, data.damOffspring);
  const expand = kidsExpand(broods, (r) => ({ type: "sibling", full: full.includes(r) }), paging);
  const relation = (r: HorseRow) => kinLabel({ type: "sibling", full: full.includes(r) }, r.sex);
  return (
    <div className="space-y-6">
      <Stats items={[["تنی", full.length], ["ناتنی مادری", maternalHalf.length], ["ناتنی پدری", data.paternalHalf]]} />
      <p className="text-xs text-charcoal/60">کنار نام هر خواهر یا برادری که فرزند دارد، دکمه‌ی ⋯ هست. برای مادیان‌ها فرزندان زیر همان ردیف باز می‌شوند و برای نریان‌ها صفحه‌ی فرزندانش باز می‌شود.</p>
      <Group title="تنی" hint="هم‌پدر و هم‌مادر">
        {full.length ? <PagedTable rows={full} param="full" paging={paging} relation={relation} expand={expand} /> : <p className="text-sm text-charcoal/55">خواهر یا برادر تنی ثبت نشده است.</p>}
      </Group>
      <Group title="ناتنی مادری" hint="هم‌مادر با پدر دیگر یا نامشخص. ستون پدر، خط پدری هر کدام را نشان می‌دهد.">
        {maternalHalf.length ? <PagedTable rows={maternalHalf} param="half" paging={paging} relation={relation} expand={expand} /> : <p className="text-sm text-charcoal/55">خواهر یا برادر ناتنی مادری ثبت نشده است.</p>}
        {capNote(data.damOffspring.length, data.damTotal, "فرزند مادر")}
      </Group>
      {h.father_id && data.paternalHalf > 0 && (
        <p className="text-sm text-charcoal/70">
          {num(data.paternalHalf)} اسب دیگر از پدر (<bdi>{h.father}</bdi>) و مادران دیگر ثبت شده است. فهرست کامل در{" "}
          <Link href={`/admin/horses/${h.father_id}?tab=offspring`} className="font-medium text-forest hover:underline">فرزندان پدر</Link> آمده است.
        </p>
      )}
    </div>
  );
}

/** Page per relative's offspring table, from `p<id>` search params. */
function progenyPages(sp: SearchParams) {
  const m = new Map<string, number>();
  for (const k of Object.keys(sp)) if (/^p\d+$/.test(k)) m.set(k.slice(1), pageParam(sp, k));
  return m;
}

function Kids({ parent, kin, brood, paging }: { parent: HorseRow; kin: Kinship; brood: Brood; paging: Paging }) {
  return (
    <div className="space-y-2">
      <p className="text-sm text-charcoal/80">
        فرزندان <bdi className="font-semibold">{parent.name}</bdi> ({kinLabel(kin, parent.sex)}): <b className="tnum font-semibold text-charcoal">{num(brood.total)}</b> فرزند
      </p>
      <HorseTable rows={brood.rows} relation={(c) => kinChildLabel(kin, parent.sex, c.sex)} />
      <TablePager page={brood.page ?? 1} totalPages={Math.ceil(brood.total / PAGE_SIZE)} path={paging.path} sp={paging.sp} param={`p${parent.id}`} />
    </div>
  );
}

function kidsExpand(broods: Map<string, Brood | null | undefined>, kinOf: (r: HorseRow) => Kinship, paging: Paging) {
  return (r: HorseRow): RowExpand | null => {
    const b = broods.get(r.id);
    if (!b?.total) return null;
    if (r.sex === 0 || r.sex === 1) return { label: `صفحه‌ی ${num(b.total)} فرزند ${r.name}`, href: `/admin/horses/${r.id}/offspring` };
    return {
      label: `نمایش ${num(b.total)} فرزند ${r.name}`,
      open: `p${r.id}` in paging.sp,
      detail: <Kids parent={r} kin={kinOf(r)} brood={b} paging={paging} />,
    };
  };
}

const LEVEL_HINT = (n: number) =>
  n === 1 ? "فرزندان مادر: خواهر و برادرهای این اسب" : n === 2 ? "فرزندان مادربزرگ مادری: خاله‌ها و دایی‌های این اسب" : `فرزندان مادر ${ordinalFa(n)}`;

function DamLevel({ level, nodes, h, paging }: { level: DamLineLevel; nodes: Pedigree; h: HorseDetail; paging: Paging }) {
  const m = level.mother;
  const pa = parentage(nodes, h, level.path);
  return (
    <section className="space-y-3">
      <div className="rounded-xl border border-forest/15 bg-forest/[0.06] px-4 py-2.5">
        <p className="text-sm font-bold text-forest">
          مادر {ordinalFa(level.n)}:{" "}
          {m ? (
            <Link href={`/admin/horses/${m.id}`} className="hover:underline"><bdi>{m.name}</bdi></Link>
          ) : (
            <bdi>{level.motherName ?? "نامشخص"}</bdi>
          )}
          {(pa.sire || pa.damsire) && <span className="font-medium"> (<bdi>{pa.sire ?? "؟"} × {pa.damsire ?? "؟"}</bdi>)</span>}
          {m?.sb && <span className="font-medium">، <bdi>{m.sb}</bdi></span>}
          {m?.year && <span className="tnum font-medium">، {yr(m.year)}</span>}
        </p>
        <p className="text-xs text-charcoal/60">{m ? LEVEL_HINT(level.n) : "این مادر در پایگاه داده رکورد ندارد، بنابراین خط مادری از اینجا به بعد دنبال نمی‌شود."}</p>
      </div>
      {m && (level.children.length ? (
        <>
          <PagedTable
            rows={level.children.map((c) => c.row)}
            param={`d${level.n}`}
            paging={paging}
            highlight={{ id: level.lineChildId, label: level.n === 1 ? "همین اسب" : "خط مستقیم" }}
            relation={(r) => (r.id === h.id ? null : kinLabel(damLineKinship(level, r, h), r.sex))}
            expand={kidsExpand(new Map(level.children.map((c) => [c.row.id, c.progeny])), (r) => damLineKinship(level, r, h), paging)}
          />
          {capNote(level.children.length, level.total, "فرزند")}
        </>
      ) : (
        <p className="text-sm text-charcoal/55">فرزندی برای این مادر ثبت نشده است.</p>
      ))}
    </section>
  );
}

export async function DamLine({ h, nodes, depth = 4, paging }: { h: HorseDetail; nodes: Pedigree; depth?: number; paging: Paging }) {
  if (!h.mother_id && !h.mother) {
    return <EmptyState title="مادر این اسب ثبت نشده است" description="خانواده‌ی مادری از روی مادر ساخته می‌شود." />;
  }
  let levels;
  try {
    levels = await getDamLine(h, nodes, depth, progenyPages(paging.sp));
  } catch {
    return <ErrorState title="بارگذاری خانواده‌ی مادری انجام نشد" description="پایگاه داده به‌موقع پاسخ نداد. صفحه را دوباره باز کنید." />;
  }
  return (
    <div className="space-y-6">
      <p className="text-xs text-charcoal/60">
        هر مادر با همه‌ی فرزندانش، از قدیمی‌ترین. ردیف علامت‌دار ادامه‌ی خط مستقیم است. کنار نام هر خاله، دایی، خواهر یا برادری که فرزند دارد دکمه‌ی ⋯ هست؛ با زدن آن فرزندانش زیر همان ردیف باز می‌شوند.
      </p>
      {levels.map((l) => <DamLevel key={l.n} level={l} nodes={nodes} h={h} paging={paging} />)}
    </div>
  );
}

export async function Offspring({ h, paging }: { h: HorseDetail; paging: Paging }) {
  let page = pageParam(paging.sp, "o");
  let o;
  try {
    o = await getOffspring(h.id, page);
    const last = Math.max(1, Math.ceil(o.stats.total / PAGE_SIZE));
    if (page > last) o = await getOffspring(h.id, (page = last));
  } catch {
    return <ErrorState title="بارگذاری فرزندان انجام نشد" description="پایگاه داده به‌موقع پاسخ نداد. صفحه را دوباره باز کنید." />;
  }
  if (!o.stats.total)
    return h.sex === 1
      ? <EmptyState title="اسب اخته فرزند ندارد" description="این اسب اخته شده است و نمی‌تواند تولید نسل کند." />
      : <EmptyState title="فرزند ثبت‌شده‌ای وجود ندارد" />;
  const s = o.stats;
  return (
    <div className="space-y-4">
      {(h.sex === 0 || h.sex === 1) && <OffspringReportLink id={h.id} total={s.total} label="گزارش کامل فرزندان" />}
      <Stats
        items={[
          ["کل فرزندان", s.total], ["نریان", s.stallions], ["مادیان", s.mares], ["اخته", s.geldings],
          ["تأییدشده", s.approved], ["در مسابقات", s.results],
        ]}
      />
      <HorseTable rows={o.rows} parent={h.sex === 2 ? "sire" : "dam"} />
      <TablePager page={page} totalPages={Math.ceil(s.total / PAGE_SIZE)} path={paging.path} sp={paging.sp} param="o" />
    </div>
  );
}
