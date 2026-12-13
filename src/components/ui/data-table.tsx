import { Badge as UiBadge } from "@/components/ui/badge";
import { Table, TableCell, TableHead } from "@/components/ui/table";

/** Page-level table wrapper: shadcn Table inside a hairline rounded card. */
export function TableWrap({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white">
      <Table className="[&_tbody_tr:hover]:bg-forest/[0.035] [&_tbody_tr:last-child]:border-0 [&_tbody_tr]:border-b [&_tbody_tr]:border-line [&_tbody_tr]:transition-colors [&_tbody_tr]:duration-150 [&_thead]:bg-ivory [&_thead_tr]:border-b [&_thead_tr]:border-line">{children}</Table>
    </div>
  );
}
export function Th({ children, right }: { children?: React.ReactNode; right?: boolean }) {
  return <TableHead scope="col" className={`text-charcoal/75 ${right ? "text-end" : ""}`}>{children}</TableHead>;
}
export function Td({ children, right, className = "" }: { children?: React.ReactNode; right?: boolean; className?: string }) {
  return <TableCell className={`${right ? "tnum text-end" : ""} ${className}`}>{children}</TableCell>;
}

/** Result summary above a table, a white bar like Pagination so it does not float on the dotted canvas. */
export function TableToolbar({ children }: { children: React.ReactNode }) {
  return (
    <div className="tnum flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1 rounded-full border border-line bg-white px-5 py-2.5 text-sm text-charcoal/80 [&_b]:font-semibold [&_b]:text-charcoal">
      {children}
    </div>
  );
}

/** Latin identifiers (IDs, UELN, FEI…) stay left-to-right inside RTL text. */
export function Ltr({ children }: { children: React.ReactNode }) {
  return <span dir="ltr" className="tnum inline-block">{children}</span>;
}

export function Badge({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "forest" | "gold" | "sage" | "neutral" | "red" }) {
  return <UiBadge variant={tone}>{children}</UiBadge>;
}

export function PageHeader({ title, subtitle, back }: { title: string; subtitle?: React.ReactNode; back?: React.ReactNode }) {
  return (
    <div>
      {back}
      <h1 className="text-3xl font-extrabold text-forest">{title}</h1>
      {subtitle && <p className="mt-1.5 text-sm text-charcoal/65">{subtitle}</p>}
    </div>
  );
}
