import { Suspense } from "react";
import { connection } from "next/server";
import { num, yr } from "@/lib/format";
import { getStudbookOptions, listHorses, PAGE_SIZE, parseFilters, type HorseFilters } from "@/lib/db/horses";
import { HorseFilterForm } from "@/components/horses/filters";
import { PageHeader, TableToolbar } from "@/components/ui/data-table";
import { HorseTable } from "@/components/horses/horse-table";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";

type SP = Promise<Record<string, string | string[] | undefined>>;

function hrefFor(f: HorseFilters, page: number) {
  const p = new URLSearchParams();
  const { page: _page, ...rest } = f;
  for (const [k, v] of Object.entries(rest)) if (v) p.set(k, v);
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
    return <ErrorState title="Could not load horses" description="The database did not respond in time. Narrow the filters and try again." />;
  }
  const first = (f.page - 1) * PAGE_SIZE + 1;
  return (
    <div className="space-y-4">
      <TableToolbar>
        {data.total === 0 ? "No results found" : (
          <>
            <span><b>{data.capped ? "More than 100,000" : num(data.total)}</b> horses</span>
            <span aria-hidden className="text-charcoal/30">|</span>
            <span>Showing <b>{yr(first)}</b> to <b>{yr(first + data.rows.length - 1)}</b></span>
          </>
        )}
      </TableToolbar>
      {data.rows.length === 0 ? (
        <EmptyState title="No horses match these filters" description="Enter a shorter name or remove a filter." />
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
      initial={{ name: f.name, father: f.father, mother: f.mother, damsire: f.damsire, year: f.year, fei: f.fei, studbook: f.studbook, ueln: f.ueln, chip: f.chip }}
      studbooks={studbooks.map((s) => ({ value: String(s.id), label: s.name }))}
    />
  );
}

export default function HorsesPage({ searchParams }: { searchParams: SP }) {
  return (
    <div className="space-y-6">
      <PageHeader title="Horses" subtitle="Search and filter across the whole database." />
      <Suspense fallback={<Skeleton className="h-44" />}>
        <FilterBar sp={searchParams} />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-[34rem]" />}>
        <Results sp={searchParams} />
      </Suspense>
    </div>
  );
}
