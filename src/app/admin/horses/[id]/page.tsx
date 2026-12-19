import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { countOffspring, getHorse, getPedigree } from "@/lib/db/horses";
import { OffspringReportLink } from "@/components/horses/offspring-report";
import { SexLine } from "@/components/horses/sex-badge";
import { ResultsMark } from "@/components/horses/horse-table";
import { HorseProfile } from "@/components/horses/profile";
import { dateFa } from "@/lib/format";
import { KeyAncestors, PedigreeTree } from "@/components/horses/pedigree";
import { DamLine, FamilyTabs, Offspring, parseTab, Siblings } from "@/components/horses/family";
import { Panel } from "@/components/ui/panel";
import { Badge, Ltr } from "@/components/ui/data-table";
import { Skeleton } from "@/components/ui/states";

const PEDIGREE_DEPTH = 4;
type SP = Promise<Record<string, string | string[] | undefined>>;

/** Empty fields are left out; most horses only have a few identifiers. */
function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  if (!children) return null;
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-charcoal/55">{label}</dt>
      <dd className="mt-0.5 break-words text-sm">{children}</dd>
      {hint && <dd className="mt-0.5 text-xs text-charcoal/50">{hint}</dd>}
    </div>
  );
}

async function HorseView({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  await connection();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const tab = parseTab(sp.tab);
  const h = await getHorse(id);
  if (!h) notFound();
  const [nodes, kids] = await Promise.all([getPedigree(h, PEDIGREE_DEPTH), h.sex === 0 || h.sex === 1 ? countOffspring(h.id) : 0]);
  const paging = { path: `/admin/horses/${h.id}`, sp };
  const aliases = [h.alias1, h.alias2, h.alias3].filter(Boolean).join(" · ");

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/horses" className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-forest hover:underline">
          <ArrowLeft aria-hidden className="size-4" /> All horses
        </Link>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <h1 className="text-3xl font-extrabold text-forest"><bdi>{h.name}</bdi></h1>
          {kids > 0 && <OffspringReportLink id={h.id} total={kids} />}
        </div>
        {aliases && (
          <p className="mt-1.5 text-sm text-charcoal/65" title="The same horse under another name: an earlier name, or the name another studbook registered it under">
            Also registered as: <bdi>{aliases}</bdi>
          </p>
        )}
        <div className="mt-3"><SexLine sex={h.sex} year={h.year} kids={kids} /></div>
        <div className="mt-3 flex flex-wrap gap-2">
          {h.studbook_shortname && <Badge tone="gold"><bdi>{h.studbook_shortname}</bdi></Badge>}
          {h.has_results && <ResultsMark id={h.id} />}
          {h.is_deceased && <Badge>Deceased</Badge>}
          {h.approved && <Badge tone="gold">Approved</Badge>}
          {h.is_base_mare && <Badge>Foundation mare</Badge>}
        </div>
        <div className="mt-4"><HorseProfile h={h} /></div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Ancestry" hint="Sire and damsire, the key bloodlines of this horse">
          <KeyAncestors nodes={nodes} root={h} />
          <dl className="mt-4">
            <Field label="Studbook">{h.studbook_name && <bdi>{h.studbook_name}</bdi>}</Field>
          </dl>
        </Panel>
        <Panel title="Identifiers">
          <dl className="grid grid-cols-2 gap-3">
            <Field label="Horse ID" hint="HorseTelex record number; also used in this panel's links"><Ltr>{h.id}</Ltr></Field>
            <Field label="Registration number" hint="Number the studbook registered the horse under, as in the passport">{h.reg && <Ltr>{h.reg}</Ltr>}</Field>
            <Field label="UELN" hint="Universal Equine Life Number: country code, studbook code, then the horse's number">{h.ueln && <Ltr>{h.ueln}</Ltr>}</Field>
            <Field label="Life number" hint="The UELN with the country in letters (528 = NLD, 276 = DEU)">{h.life_number_alpha3 && <Ltr>{h.life_number_alpha3}</Ltr>}</Field>
            <Field label="FEI" hint="FEI number for international competitions">{h.fei && <Ltr>{h.fei}</Ltr>}</Field>
            <Field label="USEF" hint="US Equestrian number">{h.usef && <Ltr>{h.usef}</Ltr>}</Field>
            <Field label="Microchip" hint="Transponder number, usually on the first page of the passport">{h.chipnumber && <Ltr>{h.chipnumber}</Ltr>}</Field>
            <Field label="Sport name" hint="Name used in competition when it differs from the registered name">{h.sport_name && <bdi>{h.sport_name}</bdi>}</Field>
          </dl>
        </Panel>
      </div>

      <Panel title="Pedigree" hint="Paternal branch on top, maternal branch below. Select an ancestor to open its page.">
        <PedigreeTree nodes={nodes} root={h} depth={PEDIGREE_DEPTH} />
      </Panel>

      <Panel title="Family" hint="Siblings, the dam line up to the fourth dam, and offspring">
        <div className="space-y-5">
          <FamilyTabs id={h.id} active={tab} />
          <Suspense key={tab} fallback={<Skeleton className="h-64" />}>
            {tab === "siblings" && <Siblings h={h} nodes={nodes} paging={paging} />}
            {tab === "damline" && <DamLine h={h} nodes={nodes} depth={PEDIGREE_DEPTH} paging={paging} />}
            {tab === "offspring" && <Offspring h={h} paging={paging} />}
          </Suspense>
        </div>
      </Panel>

      <p className="text-xs text-charcoal/55">
        First seen {dateFa(h.first_seen_at)} · Last seen {dateFa(h.last_seen_at)} · Source record modified {dateFa(h.modified)}
      </p>
    </div>
  );
}

export default function HorsePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  return (
    <Suspense fallback={<div className="space-y-6"><Skeleton className="h-24" /><Skeleton className="h-64" /></div>}>
      <HorseView params={params} searchParams={searchParams} />
    </Suspense>
  );
}
