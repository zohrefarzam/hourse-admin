import Link from "next/link";

export type PillItem = { key: string; label: string; href: string; count?: string };

/** Segmented links for tabs, filters and sort order; the active item carries aria-current. */
export function PillNav({ label, items, active, scroll = false }: { label: string; items: PillItem[]; active: string; scroll?: boolean }) {
  return (
    <nav aria-label={label} className="max-w-full overflow-x-auto">
      <div className="inline-flex gap-0.5 rounded-full border border-line bg-white p-1.5">
        {items.map((t) => {
          const on = t.key === active;
          return (
            <Link
              key={t.key}
              href={t.href}
              scroll={scroll}
              aria-current={on ? "page" : undefined}
              className={`press inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-sm font-semibold sm:px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
                on ? "bg-forest text-ivory" : "text-charcoal/70 hover:bg-forest/[0.06] hover:text-forest"
              }`}
            >
              {t.label}
              {t.count != null && <span className={`tnum text-xs font-medium ${on ? "text-ivory/75" : "text-charcoal/50"}`}>{t.count}</span>}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
