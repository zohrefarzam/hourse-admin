import { Fragment } from "react";
import Link from "next/link";
import { Check, Ellipsis } from "lucide-react";
import type { HorseRow } from "@/lib/db/horses";
import { SexBadge } from "@/components/horses/sex-badge";
import { yr } from "@/lib/format";
import { sportLevel } from "@/lib/sport";
import { Badge, TableWrap, Td, Th } from "@/components/ui/data-table";
import { ExpandableRow, ExpandToggle } from "@/components/horses/expandable-row";

const none = <span className="text-charcoal/35">—</span>;

const predicateText = (x: unknown) =>
  Array.isArray(x) ? x.map((p) => (p && typeof p === "object" && "name" in p ? String(p.name) : String(p))).join(", ") : "";

/** HorseTelex's red R: the horse has competition results; opens its results page. */
export function ResultsMark({ id }: { id: string }) {
  return (
    <Link href={`/admin/horses/${id}/results`} aria-label="Competition results" title="Competition results"
      className="press inline-grid size-5 shrink-0 place-items-center rounded-full bg-destructive text-[11px] font-bold leading-none text-white hover:bg-destructive/85">R</Link>
  );
}

function HorseLink({ id, name }: { id: string | null; name: string | null }) {
  if (!name) return none;
  return id ? <Link href={`/admin/horses/${id}`} className="hover:text-forest hover:underline"><bdi>{name}</bdi></Link> : <bdi>{name}</bdi>;
}

/** `href` sends the ⋯ button to another page (a stallion's offspring report); `detail` opens under the row. */
export type RowExpand = { label: string; href: string } | { label: string; detail: React.ReactNode; open?: boolean };

function ExpandLink({ label, href }: { label: string; href: string }) {
  return (
    <Link
      href={href}
      aria-label={label}
      title={label}
      className="press inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-charcoal/45 text-white hover:bg-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
    >
      <Ellipsis aria-hidden className="size-4" />
    </Link>
  );
}

type Props = {
  rows: HorseRow[];
  /** "dam" swaps the sire column for dam and dam's sire, for a stallion's offspring. */
  parent?: "sire" | "dam";
  highlight?: { id: string; label: string };
  /** Relationship to the horse being viewed, shown as a badge next to the name. */
  relation?: (h: HorseRow) => string | null;
  /** Rows that return a value get a ⋯ button for their offspring. */
  expand?: (h: HorseRow) => RowExpand | null;
};

/** Columns follow the HorseTelex family table: name, year, sire, sex, studbook, sport level, approved, predicates, results. */
export function HorseTable({ rows, parent = "sire", highlight, relation, expand }: Props) {
  const cols = parent === "dam" ? 10 : 9;
  return (
    <TableWrap>
      <thead>
        <tr>
          <Th>Name</Th><Th right>Birth year</Th>
          {parent === "dam" ? <><Th>Dam</Th><Th>Damsire</Th></> : <Th>Sire</Th>}
          <Th>Sex</Th><Th>Studbook</Th><Th>Sport level</Th><Th>Approved</Th><Th>Titles</Th><Th>Results</Th>
        </tr>
      </thead>
      <tbody>
        {rows.map((h) => {
          const predicates = predicateText(h.predicates);
          const sport = sportLevel(h);
          const rel = relation?.(h);
          const ex = expand?.(h);
          const row = (
            <tr>
              <Td className="font-semibold">
                <span className="flex items-center gap-2">
                  <Link href={`/admin/horses/${h.id}`} className="whitespace-nowrap text-forest hover:underline"><bdi>{h.name}</bdi></Link>
                  {ex && ("href" in ex ? <ExpandLink {...ex} /> : <ExpandToggle label={ex.label} />)}
                  {highlight?.id === h.id && <Badge tone="gold">{highlight.label}</Badge>}
                  {rel && <Badge>{rel}</Badge>}
                  {h.is_deceased && <Badge>Deceased</Badge>}
                </span>
              </Td>
              <Td right>{h.year ? yr(h.year) : "—"}</Td>
              {parent === "dam" ? (
                <>
                  <Td><HorseLink id={h.mother_id} name={h.mother} /></Td>
                  <Td><HorseLink id={h.father_of_mother_id} name={h.father_of_mother} /></Td>
                </>
              ) : (
                <Td><HorseLink id={h.father_id} name={h.father} /></Td>
              )}
              <Td><SexBadge sex={h.sex} /></Td>
              <Td>{h.sb ? <bdi>{h.sb}</bdi> : none}</Td>
              <Td className="tnum whitespace-nowrap">{sport ?? none}</Td>
              <Td>{h.approved ? <Check aria-label="Approved" className="size-4 text-forest" /> : null}</Td>
              <Td>{predicates ? <span title={predicates} className="block max-w-40 truncate"><bdi>{predicates}</bdi></span> : null}</Td>
              <Td>{h.has_results && <ResultsMark id={h.id} />}</Td>
            </tr>
          );
          return ex && "detail" in ex ? (
            <ExpandableRow key={h.id} id={`kids-${h.id}`} cols={cols} defaultOpen={ex.open} detail={ex.detail}>{row}</ExpandableRow>
          ) : (
            <Fragment key={h.id}>{row}</Fragment>
          );
        })}
      </tbody>
    </TableWrap>
  );
}
