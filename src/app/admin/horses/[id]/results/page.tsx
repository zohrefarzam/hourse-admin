import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { countOffspring, getHorse, type HorseDetail } from "@/lib/db/horses";
import { getResults } from "@/lib/results";
import { dateFa, num, yr } from "@/lib/format";
import { pageParam, type SearchParams } from "@/lib/paging";
import { SexLine } from "@/components/horses/sex-badge";
import { Badge, TableToolbar, TableWrap, Td, Th } from "@/components/ui/data-table";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";

type SP = Promise<SearchParams>;

const eur = new Intl.NumberFormat("en-US", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

async function Results({ h, sp }: { h: HorseDetail; sp: SearchParams }) {
  const page = pageParam(sp);
  let r;
  try {
    r = await getResults(h.id, page);
  } catch {
    return <ErrorState title="Could not load results" description="HorseTelex Results did not respond. Reload the page in a moment." />;
  }
  if (!r.totalItems) return <EmptyState title="No competition results" description="HorseTelex Results has no competition entries for this horse." />;
  const totalPages = Math.max(1, Math.ceil(r.totalItems / r.itemsPerPage));
  const first = (r.page - 1) * r.itemsPerPage + 1;
  return (
    <div className="space-y-4">
      <TableToolbar>
        <span><b>{num(r.totalItems)}</b> results</span>
        {r.entities.length > 0 && (
          <>
            <span aria-hidden className="text-charcoal/30">|</span>
            <span>Showing <b>{yr(first)}</b> to <b>{yr(first + r.entities.length - 1)}</b></span>
          </>
        )}
      </TableToolbar>
      <TableWrap>
        <thead>
          <tr>
            <Th>Date</Th><Th>City/Show</Th><Th>Country</Th><Th>Discipline</Th><Th right>Comp. nr.</Th>
            <Th right>Obst. height</Th><Th right>Rank</Th><Th right>Result</Th><Th right>Prize</Th>
          </tr>
        </thead>
        <tbody>
          {r.entities.map((e, i) => (
            <tr key={i}>
              <Td className="whitespace-nowrap">{dateFa(e.date)}</Td>
              <Td><bdi>{e.tourneyName}</bdi></Td>
              <Td><bdi>{e.countryName}</bdi></Td>
              <Td><bdi>{[e.sportType, e.categoryName, e.competitionName, e.sportClass].filter(Boolean).join(" / ")}</bdi></Td>
              <Td right>{e.competitionNumber ?? "—"}</Td>
              <Td right>{e.obstacleHeight ?? "—"}</Td>
              <Td right>{e.rank ?? "—"}</Td>
              <Td right>{e.result ?? "—"}</Td>
              <Td right>{eur.format(e.currencyeur ?? 0)}</Td>
            </tr>
          ))}
        </tbody>
      </TableWrap>
      <Pagination
        page={r.page}
        hasNext={r.page < totalPages}
        totalPages={totalPages}
        hrefFor={(p) => `/admin/horses/${h.id}/results${p > 1 ? `?page=${p}` : ""}`}
      />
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
          <ArrowLeft aria-hidden className="size-4" /> <bdi>{h.name}</bdi>
        </Link>
        <h1 className="text-3xl font-extrabold text-forest">Results of <bdi>{h.name}</bdi></h1>
        <div className="mt-3"><SexLine sex={h.sex} year={h.year} kids={h.sex === 1 ? await countOffspring(h.id) : 0} /></div>
        <div className="mt-3 flex flex-wrap gap-2">
          {h.studbook_shortname && <Badge tone="gold"><bdi>{h.studbook_shortname}</bdi></Badge>}
          {h.father && <Badge>Sire: <bdi>{h.father}</bdi></Badge>}
          {h.father_of_mother && <Badge>Damsire: <bdi>{h.father_of_mother}</bdi></Badge>}
        </div>
      </div>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Results h={h} sp={sp} />
      </Suspense>
    </div>
  );
}

export default function ResultsPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  return (
    <Suspense fallback={<div className="space-y-6"><Skeleton className="h-24" /><Skeleton className="h-96" /></div>}>
      <View params={params} searchParams={searchParams} />
    </Suspense>
  );
}
