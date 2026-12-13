import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { PGlite } from "@electric-sql/pglite";

declare global {
  var __mockDb: Promise<PGlite> | undefined;
}

const dir = path.join(process.cwd(), "src/lib/db/mock");

async function create(): Promise<PGlite> {
  const { PGlite } = await import("@electric-sql/pglite");
  // Return int8 and numeric as strings, like node-postgres does.
  const db = new PGlite({ parsers: { 20: (v) => v, 1700: (v) => v } });
  await db.exec(await readFile(path.join(dir, "schema.sql"), "utf8"));
  const seed: Record<string, unknown[]> = JSON.parse(await readFile(path.join(dir, "seed.json"), "utf8"));
  for (const [table, rows] of Object.entries(seed)) {
    if (!rows.length) continue;
    await db.query(`insert into ${table} select * from json_populate_recordset(null::${table}, $1::json)`, [JSON.stringify(rows)]);
  }
  return db;
}

export function getMockDb(): Promise<PGlite> {
  return (globalThis.__mockDb ??= create());
}
