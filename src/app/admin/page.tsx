import { Suspense } from "react";
import { Trophy } from "lucide-react";
import { CollectIcon, HorseIcon, PedigreeIcon } from "@/components/layout/nav-icons";
import { connection } from "next/server";
import { getOverview } from "@/lib/db/overview";
import { checkDb } from "@/lib/db/health";
import { dateFa, fmt, num, pct } from "@/lib/format";
import { Skeleton, ErrorState } from "@/components/ui/states";
import { StatCard } from "@/components/ui/stat-card";
import { Panel } from "@/components/ui/panel";
import { PageHeader } from "@/components/ui/data-table";
import { BarList } from "@/components/charts/bar-list";
import { ColumnChart } from "@/components/charts/column-chart";
import { SplitBar } from "@/components/charts/split-bar";

async function OverviewContent() {
  await connection();
  const db = await checkDb();
  if (!db.ok) {
    return (
      <ErrorState
        title={db.reason === "not-configured" ? "Database not configured" : "Database unavailable"}
        description={db.reason === "not-configured" ? "Set DB_HOST, DB_PORT, DB_NAME, DB_USER and DB_PASSWORD in .env.local." : "Check the network or VPN connection and the connection settings, then try again."}
      />
    );
  }
  const o = await getOverview();
  const crawlPct = pct(o.crawl.partsDone, o.crawl.partsTotal);

  return (
    <div className="space-y-6">
      <div className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={HorseIcon} label="Horses" value={fmt(o.total)} hint={`${num(o.total)} records`} />
        <StatCard icon={Trophy} meter={(o.withResults / o.total) * 100} label="With competition results" value={fmt(o.withResults)} hint={`${pct(o.withResults, o.total)} of all horses`} />
        <StatCard icon={PedigreeIcon} meter={(o.bothParents / o.total) * 100} label="Both parents known" value={pct(o.bothParents, o.total)} hint={`${fmt(o.bothParents)} horses · ${pct(o.anyParent, o.total)} have at least one known parent`} />
        <StatCard icon={CollectIcon} meter={(o.crawl.partsDone / Math.max(1, o.crawl.partsTotal)) * 100} label="Crawler progress" value={crawlPct} hint={`${num(o.crawl.partsDone)} of ${num(o.crawl.partsTotal)} chunks`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Horses born per decade" hint="By year of birth, from 1900 onward" className="lg:col-span-2">
          <ColumnChart data={o.decades} />
        </Panel>
        <Panel title="Sex distribution" hint="Share of all horses">
          <SplitBar data={[
            { label: "Mares", value: o.mares },
            { label: "Stallions", value: o.stallions },
            { label: "Geldings", value: o.geldings },
          ]} />
          <dl className="mt-6 space-y-3 border-t border-line pt-5 text-sm">
            {[
              ["Deceased horses", num(o.deceased)],
              ["No known parent", num(o.total - o.anyParent)],
              ["With competition results", pct(o.withResults, o.total)],
            ].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-3">
                <dt className="text-charcoal/65">{k}</dt>
                <dd className="tnum font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Largest studbooks" hint="Registered horses, top 10">
          <BarList data={o.studbooks} />
        </Panel>
        <Panel title="Most productive sires" hint="Registered offspring, top 10">
          <BarList data={o.sires} unit="offspring" />
        </Panel>
      </div>

      <p className="text-xs text-charcoal/50">
        Data refreshes hourly{o.lastSeen ? ` · Horses last updated: ${dateFa(o.lastSeen)}` : ""} · Database response time: {num(db.latencyMs)} ms
      </p>
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)}</div>
      <div className="grid gap-4 lg:grid-cols-3"><Skeleton className="h-72 lg:col-span-2" /><Skeleton className="h-72" /></div>
      <div className="grid gap-4 lg:grid-cols-2"><Skeleton className="h-80" /><Skeleton className="h-80" /></div>
    </div>
  );
}

export default function AdminHome() {
  return (
    <div className="space-y-8">
      <PageHeader title="Overview" subtitle="Summary of the horse pedigree database." />
      <Suspense fallback={<OverviewSkeleton />}>
        <OverviewContent />
      </Suspense>
    </div>
  );
}
