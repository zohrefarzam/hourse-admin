import type { ComponentType, SVGProps } from "react";

type Props = { label: string; value: string; hint?: string; icon?: ComponentType<SVGProps<SVGSVGElement>>; /** 0–100, draws a thin progress meter */ meter?: number };

export function StatCard({ label, value, hint, icon: Icon, meter }: Props) {
  return (
    <div className="spotlight min-w-0 rounded-2xl border border-line bg-white p-5 transition-colors duration-200 hover:border-line-strong">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold text-charcoal/65">{label}</p>
        {Icon && (
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-forest/10 text-forest">
            <Icon aria-hidden className="size-4" />
          </span>
        )}
      </div>
      <p className="tnum mt-3 text-3xl font-extrabold text-forest">{value}</p>
      {meter != null && (
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-soft" aria-hidden>
          <div className="grow-x h-full rounded-full bg-gold" style={{ width: `${Math.min(100, Math.max(0, meter))}%` }} />
        </div>
      )}
      {hint && <p className="mt-2.5 text-xs leading-5 text-charcoal/60">{hint}</p>}
    </div>
  );
}
