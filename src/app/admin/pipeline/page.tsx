import { Suspense } from "react";
import { CheckCircle2, Clock, FileDown } from "lucide-react";
import { connection } from "next/server";
import { getPipeline } from "@/lib/db/catalog";
import { TablePager } from "@/components/ui/pagination";
import { pageParam, paginate, type SearchParams } from "@/lib/paging";
import { dateTimeFa, dayFa, fmt, num, pct } from "@/lib/format";
import { StatCard } from "@/components/ui/stat-card";
import { Panel } from "@/components/ui/panel";
import { Badge, PageHeader, TableWrap, Td, Th } from "@/components/ui/data-table";
import { ColumnChart } from "@/components/charts/column-chart";
import { BarList } from "@/components/charts/bar-list";
import { Skeleton } from "@/components/ui/states";

const STATUS: Record<string, string> = { done: "Completed", split: "Split", pending: "Pending", running: "Running", error: "Failed" };
const KIND: Record<string, string> = {
  studbook: "Studbook",
  studbook_year: "Studbook and birth year",
  studbook_year_name: "Studbook, year and name",
  name_fragment: "Name fragment",
  split: "Large chunk (split)",
};

async function PipelineView({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await connection();
  const sp = await searchParams;
  const d = await getPipeline();
  const parts = paginate(d.parts, pageParam(sp, "parts"));
  const pg = d.pages;
  const done = d.parts.filter((p) => p.status === "done").reduce((s, p) => s + Number(p.c), 0);
  const total = d.parts.reduce((s, p) => s + Number(p.c), 0);

  return (
    <div className="space-y-6">
      <div className="stagger grid gap-4 sm:grid-cols-3">
        <StatCard icon={CheckCircle2} meter={(done / Math.max(1, total)) * 100} label="Crawler progress" value={pct(done, total)} hint={`${num(done)} of ${num(total)} chunks completed`} />
        <StatCard icon={FileDown} label="Pages fetched" value={fmt(Number(pg.c))} hint={`${fmt(Number(pg.rows))} data rows`} />
        <StatCard icon={Clock} label="Last fetch" value={pg.last ? dayFa(pg.last) : "—"} hint={pg.last ? dateTimeFa(pg.last) : "No pages fetched yet"} />
      </div>

      {d.daily.length > 1 && (
        <Panel title="Pages fetched per day" hint="Last 14 active days">
          <ColumnChart data={d.daily.map((r) => ({ label: dayFa(r.dd), value: Number(r.c) }))} unit="pages" />
        </Panel>
      )}

      <div className={d.queue.length ? "grid gap-4 lg:grid-cols-3" : ""}>
        <Panel title="Chunks" hint="The crawler fetches the horse list chunk by chunk; large chunks are split again." className={d.queue.length ? "lg:col-span-2" : ""}>
          <TableWrap>
            <thead><tr><Th>Type</Th><Th>Status</Th><Th right>Chunks</Th><Th right>Horses</Th><Th right>Pages</Th></tr></thead>
            <tbody>
              {parts.rows.map((p) => (
                <tr key={`${p.kind}-${p.status}`}>
                  <Td className="font-medium">{KIND[p.kind] ?? <bdi>{p.kind}</bdi>}</Td>
                  <Td><Badge tone={p.status === "done" ? "forest" : p.status === "split" ? "gold" : "neutral"}>{STATUS[p.status] ?? p.status}</Badge></Td>
                  <Td right>{num(Number(p.c))}</Td>
                  <Td right>{num(Number(p.items))}</Td>
                  <Td right>{num(Number(p.pd))} of {num(Number(p.pe))}</Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
          <div className="mt-3"><TablePager page={parts.page} totalPages={parts.totalPages} path="/admin/pipeline" sp={sp} param="parts" /></div>
        </Panel>
        {d.queue.length > 0 && (
          <Panel title="Enrichment queue" hint="Follow-up jobs for each horse (sport record, media, news)">
            <BarList data={d.queue.map((q) => ({ label: `${q.kind} · ${STATUS[q.status] ?? q.status}`, value: Number(q.c) }))} unit="jobs" />
          </Panel>
        )}
      </div>
    </div>
  );
}

export default function PipelinePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return (
    <div className="space-y-6">
      <PageHeader title="Data collection" subtitle={<>Status of the crawler that fetches horse data from <bdi>HorseTelex</bdi>.</>} />
      <Suspense fallback={<Skeleton className="h-[40rem]" />}>
        <PipelineView searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
