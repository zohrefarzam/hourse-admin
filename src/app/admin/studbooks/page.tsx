import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { getStudbooks } from "@/lib/db/catalog";
import { fmt, num, pct, yr } from "@/lib/format";
import { PageHeader, TableToolbar, TableWrap, Td, Th } from "@/components/ui/data-table";
import { EmptyState, Skeleton } from "@/components/ui/states";
import { TablePager } from "@/components/ui/pagination";
import { pageParam, paginate } from "@/lib/paging";
import { Search } from "lucide-react";

type SP = Promise<Record<string, string | string[] | undefined>>;

async function Table({ sp }: { sp: SP }) {
  await connection();
  const params = await sp;
  const raw = params.q;
  const q = (Array.isArray(raw) ? raw[0] : raw)?.trim().toLowerCase() ?? "";
  const all = await getStudbooks();
  const rows = (q ? all.filter((s) => `${s.name} ${s.short ?? ""} ${s.code ?? ""}`.toLowerCase().includes(q)) : all);
  const max = Math.max(1, ...all.map((s) => s.horses));
  const pg = paginate(rows, pageParam(params));
  return (
    <div className="space-y-3">
      <TableToolbar><span><b>{num(rows.length)}</b> از {num(all.length)} دفتر نژاد</span></TableToolbar>
      {rows.length === 0 ? <EmptyState title="دفتری پیدا نشد" description="نام یا کد دیگری را امتحان کنید." /> : (
        <TableWrap>
          <thead><tr><Th>دفتر نژاد</Th><Th>کد</Th><Th>تعداد اسب</Th><Th right>در مسابقات</Th><Th right>سال‌های تولد</Th></tr></thead>
          <tbody>
            {pg.rows.map((s) => (
              <tr key={s.id}>
                <Td className="font-semibold">
                  <Link href={`/admin/horses?studbook=${s.id}`} className="text-forest hover:underline"><bdi>{s.name}</bdi></Link>
                </Td>
                <Td>{s.short ?? s.code ? <bdi>{s.short ?? s.code}</bdi> : <span className="text-charcoal/35">—</span>}</Td>
                <Td className="min-w-48">
                  <div className="flex items-center gap-3" title={`${num(s.horses)} اسب`}>
                    <span aria-hidden className="h-2 flex-1 rounded-e-full bg-soft"><span className="block h-full rounded-e-full bg-forest" style={{ width: `${(s.horses / max) * 100}%` }} /></span>
                    <span className="tnum w-16 text-end font-semibold">{fmt(s.horses)}</span>
                  </div>
                </Td>
                <Td right>{s.horses ? `${fmt(s.results)} · ${pct(s.results, s.horses)}` : "—"}</Td>
                <Td right>{s.minYear ? `${yr(s.minYear)} تا ${yr(s.maxYear!)}` : "—"}</Td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
      <TablePager page={pg.page} totalPages={pg.totalPages} path="/admin/studbooks" sp={params} keepScroll={false} />
    </div>
  );
}

export default function StudbooksPage({ searchParams }: { searchParams: SP }) {
  return (
    <div className="space-y-6">
      <PageHeader title="دفترهای نژاد" subtitle="همه‌ی دفترهای نژاد با تعداد اسب‌ها. یک دفتر را انتخاب کنید تا اسب‌هایش را ببینید." />
      <form method="get" className="relative max-w-sm">
        <Search aria-hidden className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-charcoal/45" />
        <input name="q" type="search" placeholder="فیلتر دفترها…" aria-label="فیلتر دفترهای نژاد" className="h-10 w-full rounded-full border border-line-strong bg-white ps-10 pe-4 text-sm outline-none transition-colors hover:border-sage focus:border-forest focus:ring-2 focus:ring-forest/20" />
      </form>
      <Suspense fallback={<Skeleton className="h-[32rem]" />}>
        <Table sp={searchParams} />
      </Suspense>
    </div>
  );
}
