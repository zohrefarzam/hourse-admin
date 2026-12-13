import "server-only";
import { Pool, type QueryResultRow } from "pg";

export const isMockDb = () => process.env.DB_MOCK === "true";

function env(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing environment variable ${name}`);
  return v;
}

declare global {
  var __pgPool: Pool | undefined;
}

function createPool(): Pool {
  const pool = new Pool({
    host: env("DB_HOST"),
    port: Number(process.env.DB_PORT ?? 5432),
    database: env("DB_NAME"),
    user: env("DB_USER"),
    password: env("DB_PASSWORD"),
    ssl: process.env.DB_SSL === "require" ? { rejectUnauthorized: false } : undefined,
    max: 5,
    connectionTimeoutMillis: 5_000,
    idleTimeoutMillis: 30_000,
    statement_timeout: 10_000,
    // Enforce read-only at the session level as defence in depth.
    options: "-c default_transaction_read_only=on",
  });
  pool.on("error", () => {
    /* idle client errors must not crash the process; details intentionally not logged */
  });
  return pool;
}

export function getPool(): Pool {
  return (globalThis.__pgPool ??= createPool());
}

/** Run a parameterized, read-only query. Only SELECT/WITH statements are accepted. */
export async function query<T extends QueryResultRow>(
  text: string,
  params: readonly unknown[] = [],
): Promise<T[]> {
  if (!/^\s*(select|with)\b/i.test(text)) {
    throw new Error("Only read-only SELECT queries are permitted");
  }
  if (isMockDb()) {
    const { getMockDb } = await import("./mock");
    return (await (await getMockDb()).query<T>(text, params as unknown[])).rows;
  }
  const res = await getPool().query<T>(text, params as unknown[]);
  return res.rows;
}
