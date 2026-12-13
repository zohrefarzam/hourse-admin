import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowRight } from "lucide-react";
import { countOffspring, getHorse, getPedigree, sexLabel, type HorseDetail } from "@/lib/db/horses";
import { OffspringReportLink } from "@/components/horses/offspring-report";
import { dateFa, yr } from "@/lib/format";
import { KeyAncestors, PedigreeTree } from "@/components/horses/pedigree";
import { DamLine, FamilyTabs, Offspring, parseTab, Siblings } from "@/components/horses/family";
import { Panel } from "@/components/ui/panel";
import { Badge, Ltr } from "@/components/ui/data-table";
import { Skeleton } from "@/components/ui/states";

const PEDIGREE_DEPTH = 4;
type SP = Promise<Record<string, string | string[] | undefined>>;

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-charcoal/55">{label}</dt>
      <dd className="mt-0.5 break-words text-sm">{children || <span className="text-charcoal/35">—</span>}</dd>
    </div>
  );
}

const label = (x: unknown) => (typeof x === "string" ? x : x && typeof x === "object" ? String((x as Record<string, unknown>).name ?? JSON.stringify(x)) : String(x));
const list = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
const score = (v: number | null) => (v == null ? null : new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 2 }).format(v));

function Scores({ h }: { h: HorseDetail }) {
  const items: [string, number | null][] = [
    ["امتیاز کلی", h.max_score], ["پرش", h.jumpscore], ["درساژ", h.dressagescore],
    ["مسابقه‌ی سه‌روزه", h.eventingscore], ["PSR پرش", h.psr_jumping], ["PSR درساژ", h.psr_dressage],
  ];
  const shown = items.filter(([, v]) => v != null);
  if (!shown.length) return <p className="text-sm text-charcoal/55">امتیاز مسابقه‌ای ثبت نشده است.</p>;
  return (
    <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
      {shown.map(([k, v]) => (
        <div key={k}>
          <dt className="text-xs font-medium text-charcoal/55">{k}</dt>
          <dd className="tnum mt-0.5 text-2xl font-bold text-forest">{score(v)}</dd>
        </div>
      ))}
    </dl>
  );
}

async function HorseView({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  await connection();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const tab = parseTab(sp.tab);
  const h = await getHorse(id);
  if (!h) notFound();
  const [nodes, kids] = await Promise.all([getPedigree(h, PEDIGREE_DEPTH), h.sex === 0 ? countOffspring(h.id) : 0]);
  const paging = { path: `/admin/horses/${h.id}`, sp };
  const aliases = [h.alias1, h.alias2, h.alias3].filter(Boolean).join(" · ");
  const riders = list(h.riders);
  const predicates = list(h.predicates);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/horses" className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-forest hover:underline">
          <ArrowRight aria-hidden className="size-4" /> همه‌ی اسب‌ها
        </Link>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <h1 className="text-3xl font-extrabold text-forest"><bdi>{h.name}</bdi></h1>
          {kids > 0 && <OffspringReportLink id={h.id} total={kids} />}
        </div>
        {aliases && <p className="mt-1.5 text-sm text-charcoal/65">نام‌های دیگر: <bdi>{aliases}</bdi></p>}
        <div className="mt-3 flex flex-wrap gap-2">
          <Badge tone="forest">{sexLabel(h.sex)}</Badge>
          {h.year && <Badge>متولد {yr(h.year)}</Badge>}
          {h.studbook_shortname && <Badge tone="gold"><bdi>{h.studbook_shortname}</bdi></Badge>}
          {h.has_results && <Badge tone="forest">در مسابقات</Badge>}
          {h.is_deceased && <Badge>فوت‌شده</Badge>}
          {h.approved && <Badge tone="gold">تأییدشده</Badge>}
          {h.is_base_mare && <Badge>مادیان مولد</Badge>}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="اصل و نسب" hint="پدر و پدر مادر، مهم‌ترین نشانه‌های خون این اسب">
          <KeyAncestors nodes={nodes} root={h} />
          <dl className="mt-4">
            <Field label="دفتر نژاد">{h.studbook_name && <bdi>{h.studbook_name}</bdi>}</Field>
          </dl>
        </Panel>
        <Panel title="شناسه‌ها">
          <dl className="grid grid-cols-2 gap-3">
            <Field label="شناسه‌ی اسب"><Ltr>{h.id}</Ltr></Field>
            <Field label="شماره ثبت">{h.reg && <Ltr>{h.reg}</Ltr>}</Field>
            <Field label="UELN">{h.ueln && <Ltr>{h.ueln}</Ltr>}</Field>
            <Field label="شماره حیات">{h.life_number_alpha3 && <Ltr>{h.life_number_alpha3}</Ltr>}</Field>
            <Field label="FEI">{h.fei && <Ltr>{h.fei}</Ltr>}</Field>
            <Field label="USEF">{h.usef && <Ltr>{h.usef}</Ltr>}</Field>
            <Field label="ریزتراشه">{h.chipnumber && <Ltr>{h.chipnumber}</Ltr>}</Field>
            <Field label="نام ورزشی">{h.sport_name && <bdi>{h.sport_name}</bdi>}</Field>
          </dl>
        </Panel>
        <Panel title="عملکرد">
          <Scores h={h} />
          {riders.length > 0 && (
            <div className="mt-5 border-t border-line pt-4">
              <p className="mb-1.5 text-xs font-medium text-charcoal/55">سوارکاران</p>
              <p className="text-sm"><bdi>{riders.map(label).join("، ")}</bdi></p>
            </div>
          )}
          {predicates.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">{predicates.map((p, i) => <Badge key={i} tone="gold"><bdi>{label(p)}</bdi></Badge>)}</div>
          )}
        </Panel>
      </div>

      <Panel title="شجره‌نامه" hint="شاخه‌ی پدری بالا و شاخه‌ی مادری پایین. روی هر جد بزنید تا صفحه‌ی آن باز شود.">
        <PedigreeTree nodes={nodes} root={h} depth={PEDIGREE_DEPTH} />
      </Panel>

      <Panel title="روابط خانوادگی" hint="خواهر و برادرها، خانواده‌ی مادری تا مادر چهارم، و فرزندان">
        <div className="space-y-5">
          <FamilyTabs id={h.id} active={tab} />
          <Suspense key={tab} fallback={<Skeleton className="h-64" />}>
            {tab === "siblings" && <Siblings h={h} paging={paging} />}
            {tab === "damline" && <DamLine h={h} nodes={nodes} depth={PEDIGREE_DEPTH} paging={paging} />}
            {tab === "offspring" && <Offspring h={h} paging={paging} />}
          </Suspense>
        </div>
      </Panel>

      <p className="text-xs text-charcoal/55">
        اولین مشاهده {dateFa(h.first_seen_at)} · آخرین مشاهده {dateFa(h.last_seen_at)} · ویرایش رکورد مبدأ {dateFa(h.modified)}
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
