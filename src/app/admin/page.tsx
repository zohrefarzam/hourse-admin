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
        title={db.reason === "not-configured" ? "پایگاه داده پیکربندی نشده است" : "پایگاه داده در دسترس نیست"}
        description={db.reason === "not-configured" ? "مقدارهای DB_HOST، DB_PORT، DB_NAME، DB_USER و DB_PASSWORD را در فایل .env.local تنظیم کنید." : "اتصال شبکه یا VPN و تنظیمات اتصال را بررسی کنید و دوباره تلاش کنید."}
      />
    );
  }
  const o = await getOverview();
  const crawlPct = pct(o.crawl.partsDone, o.crawl.partsTotal);

  return (
    <div className="space-y-6">
      <div className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={HorseIcon} label="اسب‌ها" value={fmt(o.total)} hint={`${num(o.total)} رکورد`} />
        <StatCard icon={Trophy} meter={(o.withResults / o.total) * 100} label="دارای نتایج مسابقه" value={fmt(o.withResults)} hint={`${pct(o.withResults, o.total)} از کل اسب‌ها`} />
        <StatCard icon={PedigreeIcon} meter={(o.bothParents / o.total) * 100} label="هر دو والد مشخص" value={pct(o.bothParents, o.total)} hint={`${fmt(o.bothParents)} اسب · ${pct(o.anyParent, o.total)} دست‌کم یک والد مشخص دارند`} />
        <StatCard icon={CollectIcon} meter={(o.crawl.partsDone / Math.max(1, o.crawl.partsTotal)) * 100} label="پیشرفت خزش" value={crawlPct} hint={`${num(o.crawl.partsDone)} از ${num(o.crawl.partsTotal)} بخش · ${num(o.crawl.errors)} خطا`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="اسب‌های متولدشده در هر دهه" hint="بر اساس سال تولد (میلادی)، از ۱۹۰۰ به بعد" className="lg:col-span-2">
          <ColumnChart data={o.decades} />
        </Panel>
        <Panel title="توزیع جنسیت" hint="سهم از کل اسب‌ها">
          <SplitBar data={[
            { label: "مادیان", value: o.mares },
            { label: "نریان", value: o.stallions },
            { label: "اخته", value: o.geldings },
          ]} />
          <dl className="mt-6 space-y-3 border-t border-line pt-5 text-sm">
            {[
              ["اسب‌های فوت‌شده", num(o.deceased)],
              ["بدون هیچ والد مشخص", num(o.total - o.anyParent)],
              ["دارای نتایج مسابقه", pct(o.withResults, o.total)],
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
        <Panel title="بزرگ‌ترین دفترهای نژاد" hint="تعداد اسب ثبت‌شده، ۱۰ مورد برتر">
          <BarList data={o.studbooks} />
        </Panel>
        <Panel title="پرتولیدترین پدرها" hint="تعداد فرزندان ثبت‌شده، ۱۰ مورد برتر">
          <BarList data={o.sires} unit="فرزند" />
        </Panel>
      </div>

      <p className="text-xs text-charcoal/50">
        داده‌ها هر ساعت به‌روز می‌شوند{o.lastSeen ? ` · آخرین به‌روزرسانی اسب‌ها: ${dateFa(o.lastSeen)}` : ""} · زمان پاسخ پایگاه داده: {num(db.latencyMs)} میلی‌ثانیه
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
      <PageHeader title="نمای کلی" subtitle="خلاصه‌ای از پایگاه داده‌ی شجره‌نامه‌ی اسب‌ها." />
      <Suspense fallback={<OverviewSkeleton />}>
        <OverviewContent />
      </Suspense>
    </div>
  );
}
