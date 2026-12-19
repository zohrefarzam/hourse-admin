import "server-only";
import { cacheLife } from "next/cache";
import { query } from "./connection";
import { toLatinDigits } from "@/lib/format";
import { PAGE_SIZE } from "@/lib/paging";
import { JUMP_HEIGHT_SQL } from "@/lib/sport";
import { SEX_SQL, sexInfo } from "@/lib/sex";
import { buildDamLine, type Brood, type Pedigree, type PedigreeRoot } from "@/lib/pedigree";

export const SEX_LABEL: Record<number, string> = { 0: "Stallion", 1: "Gelding", 2: "Mare" };
export const sexLabel = (s: number | null) => sexInfo(s).label;
export { PAGE_SIZE } from "@/lib/paging";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => toLatinDigits((Array.isArray(v) ? v[0] : v) ?? "");

export type HorseFilters = { name: string; father: string; mother: string; damsire: string; year: string; fei: string; studbook: string; ueln: string; chip: string; page: number };

export function parseFilters(sp: SP): HorseFilters {
  const text = (k: string) => one(sp[k]).trim().slice(0, 80);
  const num = (v: string) => (/^\d{1,9}$/.test(v) ? v : "");
  return {
    name: text("name"),
    father: text("father"),
    mother: text("mother"),
    damsire: text("damsire"),
    year: num(text("year")),
    fei: text("fei"),
    studbook: num(text("studbook")),
    ueln: text("ueln"),
    chip: text("chip").replace(/\s/g, ""),
    page: Math.min(400, Math.max(1, Number(one(sp.page)) || 1)),
  };
}

/** Words in order, any punctuation between them: "chacco blue" matches CHACCO-BLUE and MISS CHACCO BLUE. */
export const namePattern = (v: string) =>
  v.split(/[^\p{L}\p{N}]+/u).filter(Boolean).map((w) => w.replace(/[\\%_]/g, (m) => "\\" + m)).join("%");

function buildWhere(f: HorseFilters) {
  const c: string[] = [];
  const p: unknown[] = [];
  const add = (sql: string, v: unknown) => {
    p.push(v);
    c.push(sql.replaceAll("?", `$${p.length}`));
  };
  const like = (v: string) => `%${v.replace(/[\\%_]/g, (m) => "\\" + m)}%`;
  if (f.name) add("name ilike ?", `%${namePattern(f.name)}%`);
  if (f.father) add("father ilike ?", `%${namePattern(f.father)}%`);
  if (f.mother) add("mother ilike ?", `%${namePattern(f.mother)}%`);
  if (f.damsire) add("father_of_mother ilike ?", `%${namePattern(f.damsire)}%`);
  if (f.year) add("year = ?::int", Number(f.year));
  if (f.fei) add("fei ilike ?", like(f.fei));
  if (f.studbook) add("studbook_id = ?::int", Number(f.studbook));
  if (f.ueln) add("(ueln ilike ? or reg ilike ? or life_number_alpha3 ilike ?)", like(f.ueln));
  if (f.chip) add("replace(chipnumber, ' ', '') ilike ?", like(f.chip));
  return { sql: c.length ? `where ${c.join(" and ")}` : "", p };
}

export type HorseRow = {
  id: string; name: string; sex: number | null; year: number | null; sb: string | null;
  father: string | null; father_id: string | null; mother: string | null; mother_id: string | null;
  father_of_mother: string | null; father_of_mother_id: string | null;
  has_results: boolean; is_deceased: boolean; max_score: number | null; approved: boolean | null; predicates: unknown;
  jumpscore: number | null; dressagescore: number | null;
  /** Offspring count, only filled where a query asks for it. */
  kids?: number;
};

// The approved column is almost never set; HorseTelex shows "approved" when gek (approving studbooks) is non-empty.
const APPROVED_SQL = "(approved or coalesce(jsonb_array_length(gek), 0) > 0) approved";
const ROW_COLS = `id, name, ${SEX_SQL} sex, year, studbook_shortname sb, father, father_id, mother, mother_id, father_of_mother, father_of_mother_id, has_results, is_deceased, max_score, ${APPROVED_SQL}, predicates, jumpscore, dressagescore`;

export async function listHorses(f: HorseFilters) {
  const w = buildWhere(f);
  const n = w.p.length;
  const pat = namePattern(f.name);
  // Exact name first, then names starting with the search, then A-Z.
  const order = pat ? `name ilike $${n + 1} desc, name ilike $${n + 2} desc, name, year desc nulls last, id` : "name, year desc nulls last, id";
  const [rows, cnt] = await Promise.all([
    query<HorseRow>(
      `select ${ROW_COLS}
       from horses ${w.sql} order by ${order} limit ${PAGE_SIZE + 1} offset ${(f.page - 1) * PAGE_SIZE}`,
      pat ? [...w.p, pat, `${pat}%`] : w.p,
    ),
    query<{ c: string }>(`select count(*) c from (select 1 from horses ${w.sql} limit 100001) x`, w.p),
  ]);
  const total = Number(cnt[0].c);
  return { rows: rows.slice(0, PAGE_SIZE), hasNext: rows.length > PAGE_SIZE, total, capped: total > 100000 };
}

export async function getStudbookOptions() {
  "use cache";
  cacheLife("days");
  // name_en is often '' rather than null; a few studbooks share a name, so the id tells them apart.
  return query<{ id: number; name: string }>(
    `select id, case when count(*) over (partition by n) > 1 then n || ' (#' || id || ')' else n end name
     from (select id, coalesce(nullif(trim(name_en), ''), nullif(trim(name), '')) n from studbooks) s
     where n is not null order by n, id`,
  );
}

export type HorseDetail = {
  id: string; name: string; alias1: string | null; alias2: string | null; alias3: string | null; sport_name: string | null;
  father: string | null; father_id: string | null; mother: string | null; mother_id: string | null;
  father_of_mother: string | null; father_of_mother_id: string | null;
  year: number | null; studbook_id: number | null; studbook_name: string | null; studbook_shortname: string | null;
  reg: string | null; ueln: string | null; fei: string | null; usef: string | null; life_number_alpha3: string | null;
  sex: number | null; chipnumber: string | null; predicates: unknown; riders: unknown; sponsors: unknown; gek: unknown;
  approved: boolean | null; has_results: boolean | null; is_deceased: boolean | null; is_base_mare: boolean | null;
  jumpscore: number | null; dressagescore: number | null; eventingscore: number | null; max_score: number | null;
  psr_jumping: number | null; psr_dressage: number | null;
  modified: Date | null; first_seen_at: Date | null; last_seen_at: Date | null;
};

export async function getHorse(id: string) {
  if (!/^\d{1,15}$/.test(id)) return null;
  const r = await query<HorseDetail>(
    `select id, name, alias1, alias2, alias3, sport_name, father, father_id, mother, mother_id, father_of_mother, father_of_mother_id,
            year, studbook_id, studbook_name, studbook_shortname, reg, ueln, fei, usef, life_number_alpha3, ${SEX_SQL} sex, chipnumber,
            predicates, riders, sponsors, gek, ${APPROVED_SQL}, has_results, is_deceased, is_base_mare,
            jumpscore, dressagescore, eventingscore, max_score, psr_jumping, psr_dressage, modified, first_seen_at, last_seen_at
     from horses where id = $1::bigint`,
    [id],
  );
  return r[0] ?? null;
}

export type PedigreeNode = {
  id: string; name: string; year: number | null; sex: number | null; sb: string | null;
  father: string | null; father_id: string | null; mother: string | null; mother_id: string | null; father_of_mother: string | null;
};

/** Ancestors keyed by path from the horse: "f" = sire, "m" = dam, "fm" = sire's dam, … */
export async function getPedigree(h: { father_id: string | null; mother_id: string | null }, depth = 4): Promise<Pedigree> {
  const out: Pedigree = new Map();
  let level: { path: string; id: string }[] = [];
  if (h.father_id) level.push({ path: "f", id: h.father_id });
  if (h.mother_id) level.push({ path: "m", id: h.mother_id });
  for (let g = 1; g <= depth && level.length; g++) {
    const rows = await query<PedigreeNode>(
      `select id, name, year, ${SEX_SQL} sex, studbook_shortname sb, father, father_id, mother, mother_id, father_of_mother from horses where id = any($1::bigint[])`,
      [[...new Set(level.map((l) => l.id))]],
    );
    const byId = new Map(rows.map((r) => [r.id, r]));
    const next: { path: string; id: string }[] = [];
    for (const l of level) {
      const n = byId.get(l.id);
      if (!n) continue;
      out.set(l.path, n);
      if (g === depth) continue;
      if (n.father_id) next.push({ path: l.path + "f", id: n.father_id });
      if (n.mother_id) next.push({ path: l.path + "m", id: n.mother_id });
    }
    level = next;
  }
  return out;
}

/**
 * One page of offspring for each of several horses, mares or stallions, with each one's total.
 * `pages` holds the requested page per parent id (default 1).
 */
export async function getBroods(parentIds: string[], pages: Map<string, number> = new Map()) {
  const out = new Map<string, Brood>();
  const ids = [...new Set(parentIds)];
  if (!ids.length) return out;
  const pg = ids.map((id) => Math.max(1, pages.get(id) ?? 1));
  const rows = await query<HorseRow & { pid: string; n: string; pg: number }>(
    `with kids as (
       select ${ROW_COLS}, mother_id pid from horses where mother_id = any($1::bigint[])
       union all
       select ${ROW_COLS}, father_id pid from horses where father_id = any($1::bigint[])
     ), ranked as (
       select k.*, count(*) over w n, row_number() over (w order by year desc nulls last, id) rn from kids k window w as (partition by pid)
     )
     select r.*, p.pg from ranked r join unnest($1::bigint[], $2::int[]) p(id, pg) on p.id = r.pid
     where r.rn > (p.pg - 1) * ${PAGE_SIZE} and r.rn <= p.pg * ${PAGE_SIZE}
     order by r.year desc nulls last, r.id`,
    [ids, pg],
  );
  const totals = await query<{ pid: string; n: string }>(
    `select pid, count(*) n from (
       select mother_id pid from horses where mother_id = any($1::bigint[])
       union all select father_id from horses where father_id = any($1::bigint[])
     ) k group by pid`,
    [ids],
  );
  for (const t of totals) out.set(t.pid, { rows: [], total: Number(t.n), page: Math.max(1, pages.get(t.pid) ?? 1) });
  for (const r of rows) out.get(r.pid)?.rows.push(r);
  return out;
}

/** Offspring of several mares at once, oldest first, at most `cap` per mare. */
async function broodsOf(motherIds: string[], cap: number) {
  const out = new Map<string, Brood>();
  if (!motherIds.length) return out;
  const rows = await query<HorseRow & { n: string }>(
    `select * from (
       select ${ROW_COLS}, count(*) over w n, row_number() over (w order by year nulls last, id) rn
       from horses where mother_id = any($1::bigint[]) window w as (partition by mother_id)
     ) x where rn <= ${cap} order by year nulls last, id`,
    [[...new Set(motherIds)]],
  );
  for (const { n, ...r } of rows) {
    const b = out.get(r.mother_id!) ?? { rows: [], total: Number(n) };
    b.rows.push(r);
    out.set(r.mother_id!, b);
  }
  return out;
}

/** Offspring of the sire out of other dams. */
export async function countPaternalHalf(h: { id: string; father_id: string | null; mother_id: string | null }) {
  if (!h.father_id) return 0;
  const r = await query<{ c: string }>(
    "select count(*) c from horses where father_id = $1::bigint and mother_id is distinct from $2::bigint and id <> $3::bigint",
    [h.father_id, h.mother_id, h.id],
  );
  return Number(r[0].c);
}

export async function getDamLine(root: PedigreeRoot, nodes: Pedigree, depth = 4, pages: Map<string, number> = new Map()) {
  const chain: { lineChildId: string; id: string }[] = [];
  for (let n = 1; n <= depth; n++) {
    const m = nodes.get("m".repeat(n));
    if (!m) break;
    chain.push({ id: m.id, lineChildId: n === 1 ? root.id : nodes.get("m".repeat(n - 1))!.id });
  }
  const offspring = await broodsOf(chain.map((c) => c.id), 500);
  const line = new Set([root.id, ...chain.map((c) => c.id)]);
  const relatives = chain.flatMap((c) => (offspring.get(c.id)?.rows ?? []).filter((r) => !line.has(r.id)).map((r) => r.id));
  const progeny = await getBroods(relatives, pages);
  return buildDamLine(nodes, root, offspring, progeny, depth);
}

export type OffspringStats = { total: number; stallions: number; mares: number; geldings: number; approved: number; results: number; sport: number };

export const OFFSPRING_SEX = { stallion: 0, gelding: 1, mare: 2 } as const;
export type OffspringSex = keyof typeof OFFSPRING_SEX;
export const OFFSPRING_SORTS = {
  sport: { label: "Highest sport level", sql: `${JUMP_HEIGHT_SQL} desc nulls last, year desc nulls last` },
  new: { label: "Youngest first", sql: "year desc nulls last" },
  old: { label: "Oldest first", sql: "year asc nulls last" },
} as const;
export type OffspringSort = keyof typeof OFFSPRING_SORTS;

export async function getOffspring(id: string, page = 1, opts: { sex?: OffspringSex; sort?: OffspringSort; kids?: boolean } = {}) {
  const sex = opts.sex ? ` and sex in (${OFFSPRING_SEX[opts.sex]}, ${OFFSPRING_SEX[opts.sex] + 48})` : "";
  const kids = opts.kids ? ", (select count(*)::int from horses c where c.father_id = h.id or c.mother_id = h.id) kids" : "";
  const [rows, stats] = await Promise.all([
    query<HorseRow>(
      `select ${ROW_COLS}${kids} from horses h where (father_id = $1::bigint or mother_id = $1::bigint)${sex}
       order by ${OFFSPRING_SORTS[opts.sort ?? "new"].sql}, id limit ${PAGE_SIZE} offset ${(Math.max(1, page) - 1) * PAGE_SIZE}`,
      [id],
    ),
    query<Record<keyof OffspringStats, string>>(
      `select count(*) total, count(*) filter (where sex in (0, 48)) stallions, count(*) filter (where sex in (2, 50)) mares,
              count(*) filter (where sex in (1, 49)) geldings, count(*) filter (where has_results) results,
              count(*) filter (where approved or coalesce(jsonb_array_length(gek), 0) > 0) approved,
              count(*) filter (where jumpscore is not null or dressagescore is not null) sport
       from horses where father_id = $1::bigint or mother_id = $1::bigint`,
      [id],
    ),
  ]);
  const s = Object.fromEntries(Object.entries(stats[0]).map(([k, v]) => [k, Number(v)])) as OffspringStats;
  return { rows, stats: s };
}

/** Births per year and highest jumping level, for the offspring report charts. */
export async function getOffspringBreakdown(id: string) {
  const [years, jumps] = await Promise.all([
    query<{ year: number; c: string; sport: string }>(
      `select year, count(*) c, count(*) filter (where jumpscore is not null or dressagescore is not null) sport
       from horses where (father_id = $1::bigint or mother_id = $1::bigint) and year > 1900 group by year order by year`,
      [id],
    ),
    query<{ jumpscore: number; c: string }>(
      `select jumpscore, count(*) c from horses where (father_id = $1::bigint or mother_id = $1::bigint) and jumpscore is not null group by 1`,
      [id],
    ),
  ]);
  return {
    years: years.map((r) => ({ year: r.year, count: Number(r.c), sport: Number(r.sport) })),
    jumps: jumps.map((r) => ({ code: r.jumpscore, count: Number(r.c) })),
  };
}

export async function countOffspring(id: string) {
  const r = await query<{ c: string }>("select count(*) c from horses where father_id = $1::bigint or mother_id = $1::bigint", [id]);
  return Number(r[0].c);
}
