import Link from "next/link";
import { sexLabel } from "@/lib/db/horses";
import { ordinalFa, yr } from "@/lib/format";
import { EmptyState } from "@/components/ui/states";
import {
  KEY_ROLES, knownName, parentage, relationLabel, repeatedAncestors, side,
  type KeyRole, type Pedigree, type PedigreeRoot, type RepeatedAncestor,
} from "@/lib/pedigree";

type Root = PedigreeRoot & { name: string; year: number | null; sex: number | null };
type Ctx = { nodes: Pedigree; root: Root; depth: number; repeats: Map<string, RepeatedAncestor> };

const ROLE_LABEL: Record<KeyRole, string> = { sire: "Sire", dam: "Dam", damsire: "Damsire" };
const CHIP: Record<KeyRole, string> = { sire: "bg-ivory/15 text-ivory", dam: "bg-gold/15 text-gold-ink", damsire: "bg-gold/30 text-gold-ink" };
const ACCENT = { paternal: "border-s-forest", maternal: "border-s-gold" };
// Pseudo-elements do not inherit border-color, so each connector sets it on before/after.
const WIRE = { paternal: "before:border-forest/35 after:border-forest/35", maternal: "before:border-gold/60 after:border-gold/60" };
const STUB = { paternal: "after:border-forest/35", maternal: "after:border-gold/60", root: "after:border-line-strong" };

function Meta({ year, sb, className = "" }: { year: number | null; sb: string | null; className?: string }) {
  if (!year && !sb) return null;
  return (
    <span className={`tnum block truncate text-xs ${className}`}>
      {year ? yr(year) : null}
      {year && sb ? " · " : null}
      {sb ? <bdi>{sb}</bdi> : null}
    </span>
  );
}

function Cell({ path, ctx }: { path: string; ctx: Ctx }) {
  const n = ctx.nodes.get(path);
  const role = KEY_ROLES[path] as KeyRole | undefined;
  const leaf = path.length === ctx.depth;
  const accent = ACCENT[side(path)];
  const rel = relationLabel(path);
  const chipTone = role && (n ? CHIP[role] : "bg-soft text-charcoal/65");
  const chip = role ? <span className={`mb-1 inline-block rounded-full px-2 text-xs font-semibold ${chipTone}`}>{ROLE_LABEL[role]}</span> : null;

  if (!n) {
    const name = knownName(ctx.nodes, ctx.root, path);
    return (
      <div title={name ? `${rel}: ${name} (no record in the database)` : `${rel}: unknown`} className={`w-full min-w-0 rounded-lg border border-s-[3px] border-dashed border-line-strong ${accent} bg-white/70 px-2.5 py-1.5 text-xs`}>
        {chip && <div>{chip}</div>}
        {name ? <span className="block truncate font-medium text-charcoal/65"><bdi>{name}</bdi></span> : <span className="text-charcoal/50">Unknown</span>}
      </div>
    );
  }

  const rep = ctx.repeats.get(n.id);
  const tone =
    role === "sire" ? "border-forest bg-forest text-ivory hover:bg-forest/90"
    : role === "damsire" ? `border-gold/50 ${accent} bg-gold/15 hover:bg-gold/25`
    : `border-line ${accent} bg-white hover:bg-ivory`;
  const muted = role === "sire" ? "text-ivory/75" : "text-charcoal/60";
  const repTag = rep && (
    <span title={`${rep.paths.length} times in the pedigree`} className={`tnum shrink-0 rounded-full px-1.5 text-xs font-semibold ${role === "sire" ? "bg-ivory/20 text-ivory" : "bg-sage/25 text-sage-ink"}`}>
      ×{yr(rep.paths.length)}
    </span>
  );

  return (
    <Link
      href={`/admin/horses/${n.id}`}
      title={`${rel}: ${n.name}`}
      className={`press block w-full min-w-0 rounded-lg border border-s-[3px] px-2.5 py-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${tone}`}
    >
      {chip && <div>{chip}</div>}
      {leaf ? (
        <span className="flex items-baseline gap-2 text-xs">
          <span className="min-w-0 flex-1 truncate font-semibold"><bdi>{n.name}</bdi></span>
          {repTag}
          {n.year ? <span className={`tnum shrink-0 ${muted}`}>{yr(n.year)}</span> : null}
        </span>
      ) : (
        <>
          <span className="flex items-center gap-2">
            <span className={`min-w-0 flex-1 truncate font-semibold ${path.length <= 2 ? "text-sm" : "text-xs"}`}><bdi>{n.name}</bdi></span>
            {repTag}
          </span>
          <Meta year={n.year} sb={n.sb} className={muted} />
        </>
      )}
    </Link>
  );
}

function RootCell({ root }: { root: Root }) {
  return (
    <div className="w-full min-w-0 rounded-lg border border-line-strong bg-ivory px-3 py-2">
      <span className="block truncate text-sm font-bold text-forest"><bdi>{root.name}</bdi></span>
      <span className="tnum block text-xs text-charcoal/60">{sexLabel(root.sex)}{root.year ? ` · ${yr(root.year)}` : ""}</span>
    </div>
  );
}

function Branch({ path, ctx }: { path: string; ctx: Ctx }) {
  const g = path.length;
  // A missing ancestor ends its branch: nothing beyond it can be known.
  const leaf = g === ctx.depth || (g > 0 && !ctx.nodes.has(path));
  const stub = g === 0 ? STUB.root : STUB[side(path)];
  return (
    <div className="flex min-w-0 flex-1">
      <div className={`relative flex min-w-0 flex-1 items-center py-0.5 ${leaf ? "" : `pe-3 after:absolute after:end-0 after:top-1/2 after:w-3 after:border-t ${stub}`}`}>
        {g === 0 ? <RootCell root={ctx.root} /> : <Cell path={path} ctx={ctx} />}
      </div>
      {!leaf && (
        <div className="flex min-w-0 flex-col" style={{ flex: `${ctx.depth - g} 1 0%` }}>
          {(["f", "m"] as const).map((s, i) => {
            const p = path + s;
            return (
              <div
                key={s}
                className={`relative flex flex-1 ps-3 before:absolute before:start-0 before:border-s after:absolute after:start-0 after:top-1/2 after:w-3 after:border-t ${i === 0 ? "before:top-1/2 before:bottom-0" : "before:top-0 before:bottom-1/2"} ${WIRE[side(p)]}`}
              >
                <Branch path={p} ctx={ctx} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Legend({ hasRepeats }: { hasRepeats: boolean }) {
  const item = (swatch: React.ReactNode, label: string) => (
    <span className="inline-flex items-center gap-1.5">{swatch}{label}</span>
  );
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-charcoal/65">
      {item(<span className="size-3 rounded-sm bg-forest" />, "Sire")}
      {item(<span className="size-3 rounded-sm border border-gold/50 bg-gold/15" />, "Damsire")}
      {item(<span className="h-3 w-1 rounded-full bg-forest" />, "Paternal line")}
      {item(<span className="h-3 w-1 rounded-full bg-gold" />, "Maternal line")}
      {item(<span className="size-3 rounded-sm border border-dashed border-line-strong" />, "No record in the database")}
      {hasRepeats && item(<span className="rounded-full bg-sage/25 px-1.5 font-semibold text-sage-ink">×2</span>, "Repeated in pedigree")}
    </div>
  );
}

const gens = (g: number[]) => (g.length ? g.map(yr).join(", ") : "—");

function Repeated({ items }: { items: RepeatedAncestor[] }) {
  return (
    <div className="rounded-xl border border-line p-4">
      <p className="text-sm font-bold">Repeated ancestors (inbreeding)</p>
      <p className="mb-3 mt-0.5 text-xs text-charcoal/60">Numbers are the generations in which the ancestor repeats, sire side × dam side.</p>
      <ul className="divide-y divide-line">
        {items.map((r) => (
          <li key={r.node.id} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-2 text-sm">
            <Link href={`/admin/horses/${r.node.id}`} className="min-w-0 font-semibold text-forest hover:underline"><bdi>{r.node.name}</bdi></Link>
            <span className="tnum font-medium">{gens(r.paternal)} × {gens(r.maternal)}</span>
            <span className="text-xs text-charcoal/60">{r.paths.map(relationLabel).join(", ")}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Bracket pedigree: the horse on the left, ancestors fan out to the right; sire branch on top, dam branch below. */
export function PedigreeTree({ nodes, root, depth = 4 }: { nodes: Pedigree; root: Root; depth?: number }) {
  const repeated = repeatedAncestors(nodes);
  const ctx: Ctx = { nodes, root, depth, repeats: new Map(repeated.map((r) => [r.node.id, r])) };
  if (!nodes.size && !root.father && !root.mother) {
    return <EmptyState title="No ancestors recorded for this horse" description="This horse's parents are not in the database, so there is no pedigree to show." />;
  }
  return (
    <div className="space-y-4">
      <p className="text-xs text-charcoal/60 sm:hidden">Drag the pedigree sideways to see further generations.</p>
      <div className="overflow-x-auto pb-1">
        <div style={{ minWidth: `${(depth + 1) * 10}rem` }}>
          <div className="mb-2 flex text-xs font-semibold text-charcoal/55">
            <span className="flex-1">Horse</span>
            {Array.from({ length: depth }, (_, i) => (
              <span key={i} className="flex-1 ps-3">{ordinalFa(i + 1)} generation{i === 0 ? " (parents)" : ""}</span>
            ))}
          </div>
          <Branch path="" ctx={ctx} />
        </div>
      </div>
      <Legend hasRepeats={repeated.length > 0} />
      {repeated.length > 0 && <Repeated items={repeated} />}
    </div>
  );
}

const KEY_STYLE: Record<KeyRole, string> = {
  sire: "border-forest/25 bg-forest/[0.06]",
  damsire: "border-gold/40 bg-gold/10",
  dam: "border-line",
};

/** The three ancestors breeders read first: sire, dam and dam's sire, each with its own "(sire × dam's sire)". */
export function KeyAncestors({ nodes, root }: { nodes: Pedigree; root: Root }) {
  return (
    <dl className="space-y-2.5">
      {(["f", "m", "mf"] as const).map((path) => {
        const role = KEY_ROLES[path];
        const n = nodes.get(path);
        const name = knownName(nodes, root, path);
        const pa = parentage(nodes, root, path);
        return (
          <div key={path} className={`min-w-0 rounded-xl border px-3 py-2.5 ${KEY_STYLE[role]}`}>
            <dt className="text-xs font-medium text-charcoal/60">{ROLE_LABEL[role]}</dt>
            <dd className="mt-0.5 min-w-0">
              {n ? (
                <Link href={`/admin/horses/${n.id}`} className="block truncate text-base font-bold text-forest hover:underline"><bdi>{n.name}</bdi></Link>
              ) : name ? (
                <span title="No record in the database" className="block truncate text-base font-bold text-charcoal/65"><bdi>{name}</bdi></span>
              ) : (
                <span className="text-sm text-charcoal/50">Not recorded</span>
              )}
              {(pa.sire || pa.damsire) && (
                <span className="block truncate text-xs text-charcoal/65">
                  (<bdi>{pa.sire ?? "?"} × {pa.damsire ?? "?"}</bdi>)
                </span>
              )}
              {n && <Meta year={n.year} sb={n.sb} className="text-charcoal/55" />}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
