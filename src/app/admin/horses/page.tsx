import { Suspense } from "react";
import { connection } from "next/server";
import { num, yr } from "@/lib/format";
import { getStudbookOptions, listHorses, PAGE_SIZE, parseFilters, SEX_LABEL, SORTS, type HorseFilters } from "@/lib/db/horses";
import { HorseFilterForm } from "@/components/horses/filters";
import { PageHeader, TableToolbar } from "@/components/ui/data-table";
import { HorseTable } from "@/components/horses/horse-table";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";

type SP = Promise<Record<string, string | string[] | undefined>>;

function hrefFor(f: HorseFilters, page: number) {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.sex) p.set("sex", f.sex);
  if (f.studbook) p.set("studbook", f.studbook);
  if (f.from) p.set("from", f.from);
  if (f.to) p.set("to", f.to);
  if (f.results) p.set("results", "1");
  if (f.sort !== "newest") p.set("sort", f.sort);
  if (page > 1) p.set("page", String(page));
  const s = p.toString();
  return `/admin/horses${s ? `?${s}` : ""}`;
}

async function Results({ sp }: { sp: SP }) {
  await connection();
  const f = parseFilters(await sp);
  let data;
  try {
    data = await listHorses(f);
  } catch {
    return <ErrorState title="بارگذاری اسب‌ها انجام نشد" description="پایگاه داده به‌موقع پاسخ نداد. فیلترها را محدودتر کنید و دوباره تلاش کنید." />;
  }
  const first = (f.page - 1) * PAGE_SIZE + 1;
  return (
    <div className="space-y-4">
      <TableToolbar>
        {data.total === 0 ? "موردی یافت نشد" : (
          <>
            <span><b>{data.capped ? "بیش از ۱۰۰٬۰۰۰" : num(data.total)}</b> اسب</span>
            <span aria-hidden className="text-charcoal/30">|</span>
            <span>نمایش <b>{yr(first)}</b> تا <b>{yr(first + data.rows.length - 1)}</b></span>
          </>
        )}
      </TableToolbar>
      {data.rows.length === 0 ? (
        <EmptyState title="اسبی با این فیلترها پیدا نشد" description="نام کوتاه‌تری وارد کنید یا یکی از فیلترها را بردارید." />
      ) : (
        <HorseTable rows={data.rows} />
      )}
      <Pagination page={f.page} hasNext={data.hasNext} totalPages={data.capped ? undefined : Math.ceil(data.total / PAGE_SIZE)} hrefFor={(p) => hrefFor(f, Math.max(1, p))} />
    </div>
  );
}

async function FilterBar({ sp }: { sp: SP }) {
  const f = parseFilters(await sp);
  const studbooks = await getStudbookOptions();
  return (
    <HorseFilterForm
      initial={{ q: f.q, sex: f.sex, studbook: f.studbook, from: f.from, to: f.to, sort: f.sort, results: f.results }}
      sexes={Object.entries(SEX_LABEL).map(([value, label]) => ({ value, label }))}
      sorts={Object.entries(SORTS).map(([value, s]) => ({ value, label: s.label }))}
      studbooks={studbooks.map((s) => ({ value: String(s.id), label: s.name }))}
    />
  );
}

export default function HorsesPage({ searchParams }: { searchParams: SP }) {
  return (
    <div className="space-y-6">
      <PageHeader title="اسب‌ها" subtitle="در کل پایگاه داده جست‌وجو و فیلتر کنید." />
      <Suspense fallback={<Skeleton className="h-44" />}>
        <FilterBar sp={searchParams} />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-[34rem]" />}>
        <Results sp={searchParams} />
      </Suspense>
    </div>
  );
}
