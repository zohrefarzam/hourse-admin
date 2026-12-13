import "server-only";
import { cacheLife } from "next/cache";
import { query } from "./connection";
import { PAGE_SIZE } from "@/lib/paging";

const n = (v: unknown) => Number(v ?? 0);

export type StudbookRow = {
  id: number; name: string; code: string | null; short: string | null;
  horses: number; results: number; minYear: number | null; maxYear: number | null;
};

/** One scan of ~2M horses, so cached. */
export async function getStudbooks(): Promise<StudbookRow[]> {
  "use cache";
  cacheLife("hours");
  const r = await query<Record<string, string | number | null>>(`
    select s.id, coalesce(nullif(trim(s.name_en), ''), nullif(trim(s.name), ''), '#' || s.id) name, s.code, max(h.studbook_shortname) short,
           count(h.id) horses, count(h.id) filter (where h.has_results) results,
           min(h.year) filter (where h.year between 1700 and 2030) miny,
           max(h.year) filter (where h.year between 1700 and 2030) maxy
    from studbooks s left join horses h on h.studbook_id = s.id
    group by s.id order by horses desc, name`);
  return r.map((x) => ({
    id: Number(x.id), name: String(x.name), code: (x.code as string) || null, short: (x.short as string) || null,
    horses: n(x.horses), results: n(x.results), minYear: x.miny == null ? null : n(x.miny), maxYear: x.maxy == null ? null : n(x.maxy),
  }));
}

export type ParentRow = { id: string; name: string; offspring: number; competing: number; first: number | null; last: number | null };

export async function getTopParents(role: "sire" | "dam"): Promise<ParentRow[]> {
  "use cache";
  cacheLife("hours");
  const col = role === "sire" ? "father" : "mother";
  const r = await query<Record<string, string | number | null>>(`
    select ${col}_id id, max(${col}) name, count(*) offspring, count(*) filter (where has_results) competing,
           min(year) filter (where year between 1700 and 2030) first, max(year) filter (where year between 1700 and 2030) last
    from horses where ${col}_id is not null group by ${col}_id order by offspring desc limit 50`);
  return r.map((x) => ({
    id: String(x.id), name: String(x.name ?? "Unknown"), offspring: n(x.offspring), competing: n(x.competing),
    first: x.first == null ? null : n(x.first), last: x.last == null ? null : n(x.last),
  }));
}

export async function getPipeline() {
  const [parts, pages, workers, daily, meta, queue] = await Promise.all([
    query<Record<string, string>>(`select kind, status, count(*) c, coalesce(sum(total_items),0) items, coalesce(sum(pages_done),0) pd, coalesce(sum(pages_expected),0) pe
                                   from crawl_partitions group by 1,2 order by 1,2`),
    query<Record<string, string>>(`select count(*) c, coalesce(avg(ms),0) avg_ms, coalesce(sum(bytes),0) bytes, coalesce(sum(rows),0) rows,
                                   count(*) filter (where attempts > 1) retried, count(*) filter (where status <> 'done') pending,
                                   max(done_at) last, min(started_at) first from crawl_pages`),
    query<Record<string, string>>(`select coalesce(worker,'unknown') worker, count(*) c from crawl_pages group by 1 order by 2 desc limit 8`),
    query<Record<string, string>>(`select date_trunc('day', done_at) dd, count(*) c from crawl_pages
                                   where done_at is not null group by 1 order by 1 desc limit 14`),
    query<Record<string, string>>(`select key, left(value::text, 160) v, updated_at from crawl_meta order by key`),
    query<Record<string, string>>(`select kind, status, count(*) c from enrich_queue group by 1,2 order by 1,2`),
  ]);
  return { parts, pages: pages[0], workers, daily: daily.reverse(), meta, queue };
}

export async function getCrawlErrors(page: number) {
  const [rows, cnt] = await Promise.all([
    query<Record<string, string>>(
      `select id, page, horse_id, left(url, 90) url, left(error, 200) error, created_at from crawl_errors
       order by created_at desc, id desc limit ${PAGE_SIZE} offset ${(Math.max(1, page) - 1) * PAGE_SIZE}`,
    ),
    query<{ c: string }>("select count(*) c from crawl_errors"),
  ]);
  return { rows, total: Number(cnt[0].c) };
}
