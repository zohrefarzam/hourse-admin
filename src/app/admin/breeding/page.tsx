import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { getTopParents } from "@/lib/db/catalog";
import { fmt, num, pct, yr } from "@/lib/format";
import { PageHeader, TableWrap, Td, Th } from "@/components/ui/data-table";
import { Skeleton } from "@/components/ui/states";
import { TablePager } from "@/components/ui/pagination";
import { pageParam, paginate } from "@/lib/paging";

type SP = Promise<Record<string, string | string[] | undefined>>;

async function Leaderboard({ sp }: { sp: SP }) {
  await connection();
  const params = await sp;
  const raw = params.role;
  const role = (Array.isArray(raw) ? raw[0] : raw) === "dam" ? "dam" : "sire";
  const rows = await getTopParents(role);
  const max = Math.max(1, ...rows.map((r) => r.offspring));
  const pg = paginate(rows, pageParam(params));
  const tab = (r: "sire" | "dam", text: string) => (
    <Link href={`/admin/breeding?role=${r}`} aria-current={role === r ? "page" : undefined}
      className={`press rounded-full px-5 py-2 text-sm font-semibold ${role === r ? "bg-forest text-ivory" : "bg-white text-charcoal/70 hover:bg-soft"} border border-line-strong`}>
      {text}
    </Link>
  );
  return (
    <div className="space-y-4">
      <div className="flex gap-2">{tab("sire", "Top sires")}{tab("dam", "Top dams")}</div>
      <TableWrap>
        <thead><tr><Th right>#</Th><Th>{role === "sire" ? "Sire" : "Dam"}</Th><Th>Registered offspring</Th><Th right>In competition</Th><Th right>Birth years</Th></tr></thead>
        <tbody>
          {pg.rows.map((r, i) => (
            <tr key={r.id}>
              <Td right className="text-charcoal/50">{yr(pg.offset + i + 1)}</Td>
              <Td className="font-semibold"><Link href={`/admin/horses/${r.id}`} className="text-forest hover:underline"><bdi>{r.name}</bdi></Link></Td>
              <Td className="min-w-56">
                <div className="flex items-center gap-3" title={`${num(r.offspring)} offspring`}>
                  <span aria-hidden className="h-2 flex-1 rounded-e-full bg-soft"><span className="block h-full rounded-e-full bg-forest" style={{ width: `${(r.offspring / max) * 100}%` }} /></span>
                  <span className="tnum w-16 text-end font-semibold">{fmt(r.offspring)}</span>
                </div>
              </Td>
              <Td right>{fmt(r.competing)} · {pct(r.competing, r.offspring)}</Td>
              <Td right>{r.first ? `${yr(r.first)} to ${yr(r.last!)}` : "—"}</Td>
            </tr>
          ))}
        </tbody>
      </TableWrap>
      <TablePager page={pg.page} totalPages={pg.totalPages} path="/admin/breeding" sp={params} keepScroll={false} />
    </div>
  );
}

export default function BreedingPage({ searchParams }: { searchParams: SP }) {
  return (
    <div className="space-y-6">
      <PageHeader title="Breeding" subtitle="The most influential parents by number of registered offspring." />
      <Suspense fallback={<Skeleton className="h-[40rem]" />}>
        <Leaderboard sp={searchParams} />
      </Suspense>
    </div>
  );
}
