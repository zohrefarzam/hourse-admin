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

const STATUS: Record<string, string> = { done: "تکمیل‌شده", split: "تقسیم‌شده", pending: "در انتظار", running: "در حال اجرا", error: "ناموفق" };
const KIND: Record<string, string> = {
  studbook: "دفتر نژاد",
  studbook_year: "دفتر نژاد و سال تولد",
  studbook_year_name: "دفتر نژاد، سال و نام",
  name_fragment: "بخشی از نام",
  split: "بخش بزرگ (تقسیم‌شده)",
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
        <StatCard icon={CheckCircle2} meter={(done / Math.max(1, total)) * 100} label="پیشرفت کراولر" value={pct(done, total)} hint={`${num(done)} از ${num(total)} بخش تکمیل شده است`} />
        <StatCard icon={FileDown} label="صفحه‌های دریافت‌شده" value={fmt(Number(pg.c))} hint={`${fmt(Number(pg.rows))} ردیف داده`} />
        <StatCard icon={Clock} label="آخرین دریافت" value={pg.last ? dayFa(pg.last) : "—"} hint={pg.last ? dateTimeFa(pg.last) : "هنوز صفحه‌ای دریافت نشده است"} />
      </div>

      {d.daily.length > 1 && (
        <Panel title="صفحه‌های دریافت‌شده در هر روز" hint="۱۴ روز فعال اخیر">
          <ColumnChart data={d.daily.map((r) => ({ label: dayFa(r.dd), value: Number(r.c) }))} unit="صفحه" />
        </Panel>
      )}

      <div className={d.queue.length ? "grid gap-4 lg:grid-cols-3" : ""}>
        <Panel title="بخش‌ها" hint="کراولر فهرست اسب‌ها را بخش‌بخش دریافت می‌کند؛ بخش‌های بزرگ دوباره تقسیم می‌شوند." className={d.queue.length ? "lg:col-span-2" : ""}>
          <TableWrap>
            <thead><tr><Th>نوع</Th><Th>وضعیت</Th><Th right>تعداد بخش</Th><Th right>تعداد اسب</Th><Th right>صفحه‌ها</Th></tr></thead>
            <tbody>
              {parts.rows.map((p) => (
                <tr key={`${p.kind}-${p.status}`}>
                  <Td className="font-medium">{KIND[p.kind] ?? <bdi>{p.kind}</bdi>}</Td>
                  <Td><Badge tone={p.status === "done" ? "forest" : p.status === "split" ? "gold" : "neutral"}>{STATUS[p.status] ?? p.status}</Badge></Td>
                  <Td right>{num(Number(p.c))}</Td>
                  <Td right>{num(Number(p.items))}</Td>
                  <Td right>{num(Number(p.pd))} از {num(Number(p.pe))}</Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
          <div className="mt-3"><TablePager page={parts.page} totalPages={parts.totalPages} path="/admin/pipeline" sp={sp} param="parts" /></div>
        </Panel>
        {d.queue.length > 0 && (
          <Panel title="صف تکمیل اطلاعات" hint="کارهای تکمیلی هر اسب (سابقه‌ی ورزشی، رسانه، اخبار)">
            <BarList data={d.queue.map((q) => ({ label: `${q.kind} · ${STATUS[q.status] ?? q.status}`, value: Number(q.c) }))} unit="کار" />
          </Panel>
        )}
      </div>
    </div>
  );
}

export default function PipelinePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return (
    <div className="space-y-6">
      <PageHeader title="جمع‌آوری داده" subtitle={<>وضعیت کراولری که اطلاعات اسب‌ها را از <bdi>HorseTelex</bdi> دریافت می‌کند.</>} />
      <Suspense fallback={<Skeleton className="h-[40rem]" />}>
        <PipelineView searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
