import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowRight } from "lucide-react";
import {
  countOffspring, getHorse, getOffspring, getOffspringBreakdown,
  OFFSPRING_SEX, OFFSPRING_SORTS, type HorseDetail, type OffspringSex, type OffspringSort,
} from "@/lib/db/horses";
import { num, pct, yr } from "@/lib/format";
import { PAGE_SIZE, pageParam, type SearchParams } from "@/lib/paging";
import { HorseTable } from "@/components/horses/horse-table";
import { jumpData, yearData } from "@/components/horses/offspring-report";
import { SexLine } from "@/components/horses/sex-badge";
import { BarList } from "@/components/charts/bar-list";
import { ColumnChart } from "@/components/charts/column-chart";
import { SplitBar } from "@/components/charts/split-bar";
import { Badge, TableToolbar } from "@/components/ui/data-table";
import { TablePager } from "@/components/ui/pagination";
import { Panel } from "@/components/ui/panel";
import { PillNav } from "@/components/ui/pill-nav";
import { StatCard } from "@/components/ui/stat-card";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";

type SP = Promise<SearchParams>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const SEX_FILTERS: { key: OffspringSex | "all"; label: string }[] = [
  { key: "all", label: "همه" }, { key: "stallion", label: "نریان" }, { key: "mare", label: "مادیان" }, { key: "gelding", label: "اخته" },
];

/** Same page with the filter or sort changed; the page number resets. */
function href(path: string, sp: SearchParams, key: string, value: string | null) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) if (k !== key && k !== "page" && typeof v === "string") q.set(k, v);
  if (value) q.set(key, value);
  const s = q.toString();
  return s ? `${path}?${s}` : path;
}

async function Report({ h, sp }: { h: HorseDetail; sp: SearchParams }) {
  const path = `/admin/horses/${h.id}/offspring`;
  const sex = one(sp.sex) as OffspringSex | undefined;
  const sexKey = sex && sex in OFFSPRING_SEX ? sex : undefined;
  const sortRaw = one(sp.sort) as OffspringSort | undefined;
  const sort = sortRaw && sortRaw in OFFSPRING_SORTS ? sortRaw : "sport";
  let page = pageParam(sp);

  let o, b;
  try {
    [o, b] = await Promise.all([getOffspring(h.id, page, { sex: sexKey, sort, kids: true }), getOffspringBreakdown(h.id)]);
  } catch {
    return <ErrorState title="بارگذاری فرزندان انجام نشد" description="پایگاه داده به‌موقع پاسخ نداد. صفحه را دوباره باز کنید." />;
  }
  const s = o.stats;
  if (!s.total) return <EmptyState title="فرزند ثبت‌شده‌ای وجود ندارد" description="هیچ اسبی در پایگاه داده این اسب را پدر یا مادر خود ثبت نکرده است." />;

  const shown = sexKey ? { stallion: s.stallions, mare: s.mares, gelding: s.geldings }[sexKey] : s.total;
  const totalPages = Math.max(1, Math.ceil(shown / PAGE_SIZE));
  if (page > totalPages) o = await getOffspring(h.id, (page = totalPages), { sex: sexKey, sort, kids: true });

  const now = new Date().getFullYear();
  const first = b.years[0]?.year;
  const last = b.years.at(-1)?.year;
  const jumps = jumpData(b.jumps);
  const from = (page - 1) * PAGE_SIZE + 1;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="کل فرزندان" value={num(s.total)} hint={first ? `متولد ${yr(first)} تا ${yr(last!)}` : undefined} />
        <StatCard label="با سطح ورزشی ثبت‌شده" value={num(s.sport)} meter={(s.sport / s.total) * 100} hint={`${pct(s.sport, s.total)} از فرزندان`} />
        <StatCard label="در مسابقات" value={num(s.results)} meter={(s.results / s.total) * 100} hint={`${pct(s.results, s.total)} از فرزندان نتیجه‌ی مسابقه دارند`} />
        <StatCard label="تأییدشده" value={num(s.approved)} hint="فرزندانی که دفتر نژادی آن‌ها را برای تولید نسل تأیید کرده است" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="نر و ماده" hint="فرزندان نریان، مادیان و اخته">
          <SplitBar data={[{ label: "نریان", value: s.stallions }, { label: "مادیان", value: s.mares }, { label: "اخته", value: s.geldings }]} />
        </Panel>
        <Panel title="سال تولد فرزندان" hint="تعداد کره‌ها در هر سال. نشانگر را روی ستون ببرید تا سن آن‌ها را ببینید." className="lg:col-span-2">
          {b.years.length ? <ColumnChart data={yearData(b.years, now)} unit="کره" /> : <p className="text-sm text-charcoal/55">سال تولد فرزندان ثبت نشده است.</p>}
        </Panel>
      </div>

      <Panel title="بالاترین سطح پرش فرزندان" hint="هر فرزند با بالاترین ارتفاعی که در آن پریده شمرده شده است">
        {jumps.length ? <BarList data={jumps} unit="فرزند" /> : <p className="text-sm text-charcoal/55">برای هیچ‌یک از فرزندان سطح پرش ثبت نشده است.</p>}
      </Panel>

      <Panel title="فهرست فرزندان" hint="نام، مادر، پدر مادر، دفتر نژاد و سطح ورزشی هر فرزند. کنار نریان‌هایی که خودشان فرزند دارند دکمه‌ی ⋯ هست.">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <PillNav
              label="جنسیت"
              active={sexKey ?? "all"}
              items={SEX_FILTERS.map((f) => ({
                ...f,
                href: href(path, sp, "sex", f.key === "all" ? null : f.key),
                count: num(f.key === "all" ? s.total : { stallion: s.stallions, mare: s.mares, gelding: s.geldings }[f.key]),
              }))}
            />
            <PillNav
              label="ترتیب"
              active={sort}
              items={(Object.keys(OFFSPRING_SORTS) as OffspringSort[]).map((k) => ({ key: k, label: OFFSPRING_SORTS[k].label, href: href(path, sp, "sort", k === "sport" ? null : k) }))}
            />
          </div>
          <TableToolbar>
            {shown === 0 ? "فرزندی با این جنسیت ثبت نشده است" : (
              <>
                <span><b>{num(shown)}</b> فرزند</span>
                <span aria-hidden className="text-charcoal/30">|</span>
                <span>نمایش <b>{yr(from)}</b> تا <b>{yr(from + o.rows.length - 1)}</b></span>
              </>
            )}
          </TableToolbar>
          {o.rows.length > 0 && (
            <HorseTable
              rows={o.rows}
              parent={h.sex === 2 ? "sire" : "dam"}
              expand={(r) => ((r.sex === 0 || r.sex === 1) && r.kids ? { label: `صفحه‌ی ${num(r.kids)} فرزند ${r.name}`, href: `/admin/horses/${r.id}/offspring` } : null)}
            />
          )}
          <TablePager page={page} totalPages={totalPages} path={path} sp={sp} />
        </div>
      </Panel>
    </div>
  );
}

async function View({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  await connection();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const h = await getHorse(id);
  if (!h) notFound();
  return (
    <div className="space-y-6">
      <div>
        <Link href={`/admin/horses/${h.id}`} className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-forest hover:underline">
          <ArrowRight aria-hidden className="size-4" /> <bdi>{h.name}</bdi>
        </Link>
        <h1 className="text-3xl font-extrabold text-forest">فرزندان <bdi>{h.name}</bdi></h1>
        <div className="mt-3"><SexLine sex={h.sex} year={h.year} kids={h.sex === 1 ? await countOffspring(h.id) : 0} /></div>
        <div className="mt-3 flex flex-wrap gap-2">
          {h.studbook_shortname && <Badge tone="gold"><bdi>{h.studbook_shortname}</bdi></Badge>}
          {h.father && <Badge>پدر: <bdi>{h.father}</bdi></Badge>}
          {h.father_of_mother && <Badge>پدر مادر: <bdi>{h.father_of_mother}</bdi></Badge>}
        </div>
      </div>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Report h={h} sp={sp} />
      </Suspense>
    </div>
  );
}

export default function OffspringPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  return (
    <Suspense fallback={<div className="space-y-6"><Skeleton className="h-24" /><Skeleton className="h-96" /></div>}>
      <View params={params} searchParams={searchParams} />
    </Suspense>
  );
}
