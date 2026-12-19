import Link from "next/link";
import { countPaternalHalf, getDamLine, getOffspring, type HorseDetail } from "@/lib/db/horses";
import { num, ordinalFa, yr } from "@/lib/format";
import { parentage, siblingLabel, splitSiblings, type Brood, type DamLineLevel, type Pedigree } from "@/lib/pedigree";
import { HorseTable, type RowExpand } from "@/components/horses/horse-table";
import { TablePager } from "@/components/ui/pagination";
import { PAGE_SIZE, pageParam, paginate, type SearchParams } from "@/lib/paging";
import type { HorseRow } from "@/lib/db/horses";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { PillNav } from "@/components/ui/pill-nav";
import { OffspringReportLink } from "@/components/horses/offspring-report";

export const FAMILY_TABS = [
  { key: "siblings", label: "Siblings" },
  { key: "damline", label: "Dam line" },
  { key: "offspring", label: "Offspring" },
] as const;
export type FamilyTab = (typeof FAMILY_TABS)[number]["key"];

export const parseTab = (v: string | string[] | undefined): FamilyTab =>
  FAMILY_TABS.find((t) => t.key === (Array.isArray(v) ? v[0] : v))?.key ?? "siblings";

export function FamilyTabs({ id, active }: { id: string; active: FamilyTab }) {
  return <PillNav label="Family" active={active} items={FAMILY_TABS.map((t) => ({ ...t, href: `/admin/horses/${id}?tab=${t.key}` }))} />;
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
  total > shown ? <p className="text-xs text-charcoal/55">Showing {num(shown)} of {num(total)} {what}.</p> : null;

export async function Siblings({ h, nodes, paging }: { h: HorseDetail; nodes: Pedigree; paging: Paging }) {
  if (!h.mother_id) {
    return <EmptyState title="This horse's dam is not recorded in the database" description="Without a dam record, full and half siblings cannot be determined." />;
  }
  let levels, paternalHalf;
  try {
    [levels, paternalHalf] = await Promise.all([getDamLine(h, nodes, 1, progenyPages(paging.sp)), countPaternalHalf(h)]);
  } catch {
    return <ErrorState title="Could not load siblings" description="The database did not respond in time. Reload the page." />;
  }
  const dam = levels[0];
  const { full, maternalHalf } = splitSiblings(h, dam?.children.map((c) => c.row) ?? []);
  return (
    <div className="space-y-6">
      <Stats items={[["Full siblings", full.length], ["Half siblings (same dam)", maternalHalf.length], ["Half siblings (same sire)", paternalHalf]]} />
      <p className="text-xs text-charcoal/60">
        Every offspring of the 1st dam, this horse included, oldest first. Horses with offspring of their own have a ⋯ button; select it to open their offspring under the row.
      </p>
      {dam && <DamLevel level={dam} nodes={nodes} h={h} paging={paging} />}
      {h.father_id && paternalHalf > 0 && (
        <p className="text-sm text-charcoal/70">
          {num(paternalHalf)} more horses are registered by the sire (<bdi>{h.father}</bdi>) out of other dams. See the full list under{" "}
          <Link href={`/admin/horses/${h.father_id}?tab=offspring`} className="font-medium text-forest hover:underline">Offspring of the sire</Link>.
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

function Kids({ parent, brood, paging }: { parent: HorseRow; brood: Brood; paging: Paging }) {
  return (
    <div className="space-y-2">
      <p className="text-sm text-charcoal/80">
        Offspring of <bdi className="font-semibold">{parent.name}</bdi>: <b className="tnum font-semibold text-charcoal">{num(brood.total)}</b> total
      </p>
      <HorseTable rows={brood.rows} parent={parent.sex === 2 ? "sire" : "dam"} />
      <TablePager page={brood.page ?? 1} totalPages={Math.ceil(brood.total / PAGE_SIZE)} path={paging.path} sp={paging.sp} param={`p${parent.id}`} />
    </div>
  );
}

function kidsExpand(broods: Map<string, Brood | null | undefined>, paging: Paging) {
  return (r: HorseRow): RowExpand | null => {
    const b = broods.get(r.id);
    if (!b?.total) return null;
    return { label: `Show ${num(b.total)} offspring of ${r.name}`, open: `p${r.id}` in paging.sp, detail: <Kids parent={r} brood={b} paging={paging} /> };
  };
}

const LEVEL_HINT = (n: number) => (n === 1 ? "Offspring of the 1st dam, this horse included" : `Offspring of the ${ordinalFa(n)} dam; the marked row is the ${ordinalFa(n - 1)} dam`);

function DamLevel({ level, nodes, h, paging }: { level: DamLineLevel; nodes: Pedigree; h: HorseDetail; paging: Paging }) {
  const m = level.mother;
  const pa = parentage(nodes, h, level.path);
  return (
    <section className="space-y-3">
      <div className="rounded-xl border border-forest/15 bg-forest/[0.06] px-4 py-2.5">
        <p className="text-sm font-bold text-forest">
          {ordinalFa(level.n)} dam:{" "}
          {m ? (
            <Link href={`/admin/horses/${m.id}`} className="hover:underline"><bdi>{m.name}</bdi></Link>
          ) : (
            <bdi>{level.motherName ?? "Unknown"}</bdi>
          )}
          {(pa.sire || pa.damsire) && <span className="font-medium"> (<bdi>{pa.sire ?? "?"} × {pa.damsire ?? "?"}</bdi>)</span>}
          {m?.sb && <span className="font-medium">, <bdi>{m.sb}</bdi></span>}
          {m?.year && <span className="tnum font-medium">, {yr(m.year)}</span>}
        </p>
        <p className="text-xs text-charcoal/60">{m ? LEVEL_HINT(level.n) : "This dam has no record in the database, so the maternal line stops here."}</p>
      </div>
      {m && (level.children.length ? (
        <>
          <PagedTable
            rows={level.children.map((c) => c.row)}
            param={`d${level.n}`}
            paging={paging}
            highlight={{ id: level.lineChildId, label: level.n === 1 ? "This horse" : `${ordinalFa(level.n - 1)} dam` }}
            relation={level.n === 1 ? (r) => (r.id === h.id ? null : siblingLabel(h.father_id != null && r.father_id === h.father_id, r.sex)) : undefined}
            expand={kidsExpand(new Map(level.children.map((c) => [c.row.id, c.progeny])), paging)}
          />
          {capNote(level.children.length, level.total, "offspring")}
        </>
      ) : (
        <p className="text-sm text-charcoal/55">No offspring recorded for this dam.</p>
      ))}
    </section>
  );
}

export async function DamLine({ h, nodes, depth = 4, paging }: { h: HorseDetail; nodes: Pedigree; depth?: number; paging: Paging }) {
  if (!h.mother_id && !h.mother) {
    return <EmptyState title="This horse's dam is not recorded" description="The dam line is built from the dam." />;
  }
  let levels;
  try {
    levels = await getDamLine(h, nodes, depth, progenyPages(paging.sp));
  } catch {
    return <ErrorState title="Could not load the dam line" description="The database did not respond in time. Reload the page." />;
  }
  return (
    <div className="space-y-6">
      <p className="text-xs text-charcoal/60">
        Each dam is shown with all of her offspring, oldest first. The marked row continues the dam line. Horses with offspring of their own have a ⋯ button; select it to open their offspring under the row.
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
    return <ErrorState title="Could not load offspring" description="The database did not respond in time. Reload the page." />;
  }
  if (!o.stats.total)
    return h.sex === 1
      ? <EmptyState title="Gelding has no offspring" description="This horse has been gelded and cannot breed." />
      : <EmptyState title="No offspring recorded" />;
  const s = o.stats;
  return (
    <div className="space-y-4">
      {(h.sex === 0 || h.sex === 1) && <OffspringReportLink id={h.id} total={s.total} label="Full offspring report" />}
      <Stats
        items={[
          ["Total offspring", s.total], ["Stallions", s.stallions], ["Mares", s.mares], ["Geldings", s.geldings],
          ["Approved", s.approved], ["In competition", s.results],
        ]}
      />
      <HorseTable rows={o.rows} parent={h.sex === 2 ? "sire" : "dam"} />
      <TablePager page={page} totalPages={Math.ceil(s.total / PAGE_SIZE)} path={paging.path} sp={paging.sp} param="o" />
    </div>
  );
}
