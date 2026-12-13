import "server-only";
import { cacheLife } from "next/cache";
import { query } from "./connection";
import { yr } from "@/lib/format";

const n = (v: unknown) => Number(v ?? 0);

export type Overview = Awaited<ReturnType<typeof getOverview>>;

/** Aggregates over ~2M rows take seconds, so they are cached and refreshed hourly. */
export async function getOverview() {
  "use cache";
  cacheLife("hours");

  const [totals, decades, studbooks, sires, crawl, errors, queue] = await Promise.all([
    query<Record<string, string>>(`
      select count(*) total,
        count(*) filter (where sex = 0) stallions,
        count(*) filter (where sex = 1) geldings,
        count(*) filter (where sex = 2) mares,
        count(*) filter (where has_results) with_results,
        count(*) filter (where is_deceased) deceased,
        count(*) filter (where father_id is not null and mother_id is not null) both_parents,
        count(*) filter (where father_id is not null or mother_id is not null) any_parent,
        max(last_seen_at) last_seen
      from horses`),
    query<Record<string, string>>(`
      select (year/10*10) decade, count(*) c from horses
      where year between 1900 and 2029 group by 1 order by 1`),
    query<Record<string, string>>(`
      select coalesce(studbook_shortname, studbook_name, 'Unknown') name, count(*) c
      from horses group by 1 order by 2 desc limit 10`),
    query<Record<string, string>>(`
      select father name, father_id id, count(*) c from horses
      where father_id is not null group by 1,2 order by 3 desc limit 10`),
    query<Record<string, string>>(`
      select (select count(*) from crawl_partitions where status = 'done') parts_done,
             (select count(*) from crawl_partitions) parts_total,
             (select count(*) from crawl_pages) pages_done,
             (select coalesce(sum(rows),0) from crawl_pages) rows_fetched,
             (select max(done_at) from crawl_pages) last_page`),
    query<Record<string, string>>(`select count(*) c from crawl_errors`),
    query<Record<string, string>>(`select status, count(*) c from enrich_queue group by 1 order by 2 desc`),
  ]);

  const t = totals[0];
  return {
    total: n(t.total),
    stallions: n(t.stallions),
    geldings: n(t.geldings),
    mares: n(t.mares),
    withResults: n(t.with_results),
    deceased: n(t.deceased),
    bothParents: n(t.both_parents),
    anyParent: n(t.any_parent),
    lastSeen: t.last_seen ? new Date(t.last_seen).toISOString() : null,
    decades: decades.map((r) => ({ label: `${yr(n(r.decade))} تا ${yr(n(r.decade) + 9)}`, tick: yr(n(r.decade)), value: n(r.c) })),
    studbooks: studbooks.map((r) => ({ label: r.name, value: n(r.c) })),
    sires: sires.map((r) => ({ label: r.name, value: n(r.c) })),
    crawl: {
      partsDone: n(crawl[0].parts_done),
      partsTotal: n(crawl[0].parts_total),
      pages: n(crawl[0].pages_done),
      rows: n(crawl[0].rows_fetched),
      lastPage: crawl[0].last_page ? new Date(crawl[0].last_page).toISOString() : null,
      errors: n(errors[0].c),
    },
    queue: queue.map((r) => ({ label: r.status, value: n(r.c) })),
  };
}
