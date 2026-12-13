// Read-only export of a small, connected sample for DB_MOCK. Usage: node --env-file=.env scripts/export-mock.mjs
import pg from "pg";
import { writeFileSync } from "node:fs";

const c = new pg.Client({
  host: process.env.DB_HOST, port: Number(process.env.DB_PORT ?? 5432),
  database: process.env.DB_NAME, user: process.env.DB_USER, password: process.env.DB_PASSWORD,
  ssl: process.env.DB_SSL === "require" ? { rejectUnauthorized: false } : undefined,
  connectionTimeoutMillis: 8000, options: "-c default_transaction_read_only=on",
});
await c.connect();
const q = async (t, p = []) => (await c.query(t, p)).rows;

const HORSE_COLS = `id, name, alias1, alias2, alias3, sport_name, father, father_id, mother, mother_id, father_of_mother, father_of_mother_id,
  year, studbook_id, studbook_name, studbook_shortname, reg, ueln, fei, usef, life_number_alpha3, sex, chipnumber,
  predicates, gek, riders, sponsors, approved, has_results, is_deceased, is_base_mare,
  jumpscore, dressagescore, eventingscore, max_score, psr_jumping, psr_dressage, modified, first_seen_at, last_seen_at`;

const horses = new Map();
const addRows = (rows) => rows.forEach((r) => horses.set(r.id, r));
const byIds = (ids) => (ids.length ? q(`select ${HORSE_COLS} from horses where id = any($1::bigint[])`, [ids]) : []);
const kidsOf = (ids, cap) =>
  ids.length
    ? q(`select * from (select ${HORSE_COLS}, row_number() over (partition by p order by year desc nulls last, id) rn
         from (select h.*, coalesce(case when h.father_id = any($1::bigint[]) then h.father_id end, h.mother_id) p from horses h
               where h.father_id = any($1::bigint[]) or h.mother_id = any($1::bigint[])) k) x where rn <= ${cap}`, [ids])
    : [];

const seeds = await q(`select ${HORSE_COLS} from horses
  where has_results and father_id is not null and mother_id is not null and jumpscore = 10 and year > 2005
  order by id limit 6`);
addRows(seeds);

let level = seeds;
const damLine = [];
for (let g = 0; g < 4; g++) {
  const ids = [...new Set(level.flatMap((h) => [h.father_id, h.mother_id]).filter(Boolean))].filter((id) => !horses.has(id));
  level = await byIds(ids);
  addRows(level);
}
for (const s of seeds) {
  let m = s;
  for (let g = 0; g < 4 && m?.mother_id; g++) {
    m = horses.get(m.mother_id);
    if (m) damLine.push(m.id);
  }
}

const damKids = await kidsOf(damLine, 10);
addRows(damKids);
addRows(await kidsOf(damKids.map((k) => k.id), 4));
addRows(await kidsOf([...horses.keys()], 3));

const filler = await q(`select ${HORSE_COLS} from horses tablesample system (0.02) where name is not null limit 300`);
addRows(filler);

const strip = (r) => Object.fromEntries(Object.entries(r).filter(([k, v]) => v != null && k !== "rn" && k !== "p"));
const rows = [...horses.values()].map((h) => {
  for (const k of ["father_id", "mother_id", "father_of_mother_id"]) if (h[k] && !horses.has(h[k])) h[k] = null;
  return strip(h);
});

const out = {
  horses: rows,
  studbooks: (await q("select id, code, name, name_en, country from studbooks")).map(strip),
  crawl_partitions: (await q("select id, kind, label, total_items, pages_expected, pages_done, status, created_at, updated_at from crawl_partitions order by random() limit 60")).map(strip),
  crawl_pages: (await q("select partition_id, page, status, attempts, rows, http_status, bytes, ms, worker, started_at, done_at from crawl_pages order by done_at desc nulls last limit 400")).map(strip),
  crawl_errors: (await q("select id, partition_id, page, horse_id, left(url, 200) url, left(error, 400) error, created_at from crawl_errors order by created_at desc limit 40")).map(strip),
  crawl_meta: (await q("select key, value, updated_at from crawl_meta where length(value::text) < 2000")).map(strip),
  enrich_queue: (await q("select horse_id, kind, status, attempts, left(error, 200) error, done_at from enrich_queue order by random() limit 200")).map(strip),
};
writeFileSync("src/lib/db/mock/seed.json", JSON.stringify(out));
console.log(Object.entries(out).map(([k, v]) => `${k}: ${v.length}`).join(", "));
await c.end();
