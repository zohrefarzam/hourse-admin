import "server-only";
import { cacheLife } from "next/cache";

export type ResultEntry = {
  date: string; tourneyName: string; countryName: string; sportType: string; categoryName: string | null; competitionName: string | null;
  sportClass: string | null; competitionNumber: string | null; obstacleHeight: string | null; rank: string | null; result: string | null; currencyeur: number;
};

export type ResultsPage = { entities: ResultEntry[]; page: number; itemsPerPage: number; totalItems: number };

// Competition results are not in our database (sport_history is empty), so they come from the HorseTelex Results API, which uses our horse ids.
const URL = "https://www.horsetelex-results.com/results/competition-result-entry/find-by-horse";

export async function getResults(id: string, page: number): Promise<ResultsPage> {
  "use cache";
  cacheLife("hours");
  if (!/^\d{1,15}$/.test(id)) throw new Error("bad horse id");
  const res = await fetch(URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id: Number(id), page }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`results API ${res.status}`);
  const j = await res.json();
  if (!Array.isArray(j?.entities) || typeof j.totalItems !== "number") throw new Error("unexpected results API response");
  return { entities: j.entities, page: Number(j.page) || page, itemsPerPage: Number(j.itemsPerPage) || 10, totalItems: j.totalItems };
}
