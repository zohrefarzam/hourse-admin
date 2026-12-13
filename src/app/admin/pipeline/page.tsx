import { Suspense } from "react";
import { AlertTriangle, CheckCircle2, FileDown, Timer } from "lucide-react";
import { connection } from "next/server";
import { getCrawlErrors, getPipeline } from "@/lib/db/catalog";
import { TablePager } from "@/components/ui/pagination";
import { PAGE_SIZE, pageParam, paginate, type SearchParams } from "@/lib/paging";
import { dateTimeFa, dayFa, fmt, num, pct } from "@/lib/format";
import { StatCard } from "@/components/ui/stat-card";
import { Panel } from "@/components/ui/panel";
import { Badge, PageHeader, TableWrap, Td, Th } from "@/components/ui/data-table";
import { ColumnChart } from "@/components/charts/column-chart";
import { BarList } from "@/components/charts/bar-list";
import { EmptyState, Skeleton } from "@/components/ui/states";

const when = (v: string | Date | null) => dateTimeFa(v);
const size = (b: number) => (b > 1e9 ? `${new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 1 }).format(b / 1e9)} گیگابایت` : `${num(Math.round(b / 1e6))} مگابایت`);
const STATUS: Record<string, string> = { done: "تکمیل‌شده", split: "تقسیم‌شده", pending: "در انتظار", running: "در حال اجرا", error: "ناموفق" };

async function PipelineView({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await connection();
  const sp = await searchParams;
  const errPage = pageParam(sp, "errors");
  const [d, errors] = await Promise.all([getPipeline(), getCrawlErrors(errPage)]);
  const parts = paginate(d.parts, pageParam(sp, "parts"));
  const pg = d.pages;
  const done = d.parts.filter((p) => p.status === "done").reduce((s, p) => s + Number(p.c), 0);
  const total = d.parts.reduce((s, p) => s + Number(p.c), 0);

  return (
    <div className="space-y-6">
      <div className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={CheckCircle2} meter={(done / Math.max(1, total)) * 100} label="بخش‌های تکمیل‌شده" value={pct(done, total)} hint={`${num(done)} از ${num(total)}`} />
        <StatCard icon={FileDown} label="صفحه‌های دریافت‌شده" value={fmt(Number(pg.c))} hint={`${fmt(Number(pg.rows))} ردیف · ${size(Number(pg.bytes))}`} />
        <StatCard icon={Timer} label="میانگین زمان هر صفحه" value={`${num(Math.round(Number(pg.avg_ms)))} میلی‌ثانیه`} hint={`${num(Number(pg.retried))} صفحه نیاز به تلاش دوباره داشت`} />
        <StatCard icon={AlertTriangle} label="خطاهای ثبت‌شده" value={num(errors.total)} hint={`آخرین صفحه: ${when(pg.last)}`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="صفحه‌های دریافت‌شده در هر روز" hint="۱۴ روز فعال اخیر" className="lg:col-span-2">
          <ColumnChart data={d.daily.map((r) => ({ label: dayFa(r.dd), value: Number(r.c) }))} unit="صفحه" />
        </Panel>
        <Panel title="صفحه‌ها به تفکیک کارگر" hint="۸ مورد برتر">
          <BarList data={d.workers.map((w) => ({ label: w.worker, value: Number(w.c) }))} unit="pages" />
        </Panel>
      </div>

      <Panel title="بخش‌ها" hint="خزنده فضای جست‌وجو را به بخش‌ها تقسیم می‌کند؛ بخش‌های بزرگ دوباره تقسیم می‌شوند.">
        <TableWrap>
          <thead><tr><Th>نوع</Th><Th>وضعیت</Th><Th right>تعداد بخش</Th><Th right>تعداد آیتم</Th><Th right>صفحه‌ها (انجام‌شده از مورد انتظار)</Th></tr></thead>
          <tbody>
            {parts.rows.map((p) => (
              <tr key={`${p.kind}-${p.status}`}>
                <Td className="font-medium"><bdi>{p.kind}</bdi></Td>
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

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="صف غنی‌سازی" hint="کارهای تکمیلی هر اسب (سابقه‌ی ورزشی، رسانه، اخبار)">
          {d.queue.length === 0 ? <EmptyState title="صف خالی است" description="کار غنی‌سازی در انتظار یا ثبت‌شده‌ای وجود ندارد." /> : (
            <BarList data={d.queue.map((q) => ({ label: `${q.kind} · ${q.status}`, value: Number(q.c) }))} unit="کار" />
          )}
        </Panel>
        <Panel title="فراداده‌ی خزنده" hint="وضعیتی که خزنده به‌صورت کلید و مقدار نگه می‌دارد">
          {d.meta.length === 0 ? <p className="text-sm text-charcoal/55">فراداده‌ای ذخیره نشده است.</p> : (
            <dl className="space-y-2.5 text-sm">
              {d.meta.map((m) => (
                <div key={m.key} className="flex justify-between gap-4 border-b border-line pb-2">
                  <dt className="font-medium"><bdi>{m.key}</bdi></dt>
                  <dd dir="ltr" className="tnum truncate text-charcoal/70" title={m.v}>{m.v}</dd>
                </div>
              ))}
            </dl>
          )}
        </Panel>
      </div>

      <Panel title="خطاهای اخیر">
        {errors.total === 0 ? <EmptyState title="خطایی نیست" description="خزنده هیچ خطایی ثبت نکرده است." /> : (
          <TableWrap>
            <thead><tr><Th>زمان</Th><Th right>صفحه</Th><Th right>اسب</Th><Th>خطا</Th></tr></thead>
            <tbody>
              {errors.rows.map((e) => (
                <tr key={e.id}>
                  <Td className="whitespace-nowrap text-charcoal/70">{when(e.created_at)}</Td>
                  <Td right>{e.page != null ? num(e.page as unknown as number) : "—"}</Td>
                  <Td right>{e.horse_id ? <span dir="ltr">{e.horse_id}</span> : "—"}</Td>
                  <Td className="max-w-md text-red-900/80"><span dir="auto" className="line-clamp-2" title={e.error}>{e.error}</span></Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
        <div className="mt-3"><TablePager page={errPage} totalPages={Math.ceil(errors.total / PAGE_SIZE)} path="/admin/pipeline" sp={sp} param="errors" /></div>
      </Panel>
    </div>
  );
}

export default function PipelinePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return (
    <div className="space-y-6">
      <PageHeader title="جمع‌آوری داده" subtitle="وضعیت خزنده‌ای که پایگاه داده را پر می‌کند." />
      <Suspense fallback={<Skeleton className="h-[40rem]" />}>
        <PipelineView searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
