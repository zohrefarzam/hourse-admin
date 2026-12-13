import "server-only";
import { isMockDb, query } from "./connection";

export type DbStatus = { ok: true; latencyMs: number } | { ok: false; reason: "not-configured" | "unreachable" };

export async function checkDb(): Promise<DbStatus> {
  if (!isMockDb() && (!process.env.DB_HOST || !process.env.DB_NAME || !process.env.DB_USER || !process.env.DB_PASSWORD)) {
    return { ok: false, reason: "not-configured" };
  }
  const t0 = performance.now();
  try {
    await query("select 1");
    return { ok: true, latencyMs: Math.round(performance.now() - t0) };
  } catch {
    return { ok: false, reason: "unreachable" };
  }
}
