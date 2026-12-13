import { Fragment } from "react";
import Link from "next/link";
import { Check, Ellipsis } from "lucide-react";
import { sexLabel, type HorseRow } from "@/lib/db/horses";
import { yr } from "@/lib/format";
import { sportLevel } from "@/lib/sport";
import { Badge, TableWrap, Td, Th } from "@/components/ui/data-table";
import { ExpandableRow, ExpandToggle } from "@/components/horses/expandable-row";

const TONE = { 0: "forest", 1: "sage", 2: "gold" } as const;
const none = <span className="text-charcoal/35">—</span>;

const predicateText = (x: unknown) =>
  Array.isArray(x) ? x.map((p) => (p && typeof p === "object" && "name" in p ? String(p.name) : String(p))).join("، ") : "";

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
          <Th>نام</Th><Th right>سال تولد</Th>
          {parent === "dam" ? <><Th>مادر</Th><Th>پدر مادر</Th></> : <Th>پدر</Th>}
          <Th>جنسیت</Th><Th>دفتر نژاد</Th><Th>سطح ورزشی</Th><Th>تأییدشده</Th><Th>عنوان‌ها</Th><Th>نتایج</Th>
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
                  {h.is_deceased && <Badge>فوت‌شده</Badge>}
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
              <Td>{h.sex != null && h.sex in TONE ? <Badge tone={TONE[h.sex as 0 | 1 | 2]}>{sexLabel(h.sex)}</Badge> : none}</Td>
              <Td>{h.sb ? <bdi>{h.sb}</bdi> : none}</Td>
              <Td className="tnum whitespace-nowrap">{sport ?? none}</Td>
              <Td>{h.approved ? <Check aria-label="تأییدشده" className="size-4 text-forest" /> : null}</Td>
              <Td>{predicates ? <span title={predicates} className="block max-w-40 truncate"><bdi>{predicates}</bdi></span> : null}</Td>
              <Td>{h.has_results && <Badge tone="forest">در مسابقات</Badge>}</Td>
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
