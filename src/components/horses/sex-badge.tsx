import { Mars, Venus } from "lucide-react";
import { ageLabel, sexInfo, type SexKey } from "@/lib/sex";
import { yr } from "@/lib/format";

const STYLE: Record<SexKey, string> = {
  stallion: "border-forest/25 bg-forest/10 text-forest",
  mare: "border-gold/40 bg-gold/15 text-gold-ink",
  gelding: "border-sage/60 bg-sage/20 text-sage-ink",
  embryo: "border-dashed border-line-strong bg-white text-charcoal/65",
  unknown: "border-line-strong bg-soft/60 text-charcoal/65",
};

/** Sex as icon plus word, so the colour is never the only cue; the tooltip explains it (gelding: cannot breed). */
export function SexBadge({ sex, size = "sm" }: { sex: number | null; size?: "sm" | "md" }) {
  const s = sexInfo(sex);
  const Icon = s.key === "mare" ? Venus : s.key === "stallion" || s.key === "gelding" ? Mars : null;
  return (
    <span
      title={s.hint}
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border font-semibold ${STYLE[s.key]} ${
        size === "md" ? "h-8 px-3 text-sm" : "h-6 px-2 text-xs"
      }`}
    >
      {Icon && <Icon aria-hidden className={`${size === "md" ? "size-4" : "size-3.5"} ${s.key === "gelding" ? "opacity-60" : ""}`} />}
      {s.label}
    </span>
  );
}

/** Profile line under a horse's name, as on HorseTelex («Stallion 2012»): sex, age, birth year, and what the sex means for breeding. */
export function SexLine({ sex, year, kids = 0 }: { sex: number | null; year: number | null; kids?: number }) {
  const s = sexInfo(sex);
  const known = year != null && year > 1900;
  const embryo = s.key === "embryo";
  const age = embryo ? null : ageLabel(year);
  const note =
    s.key === "gelding" ? (kids > 0 ? "پیش از اخته شدن تولید نسل کرده است" : "نمی‌تواند تولید نسل کند")
    : embryo ? "به‌صورت جنین ثبت شده است" : null;
  return (
    <div className="tnum flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-sm text-charcoal/75">
      <SexBadge sex={sex} size="md" />
      {age && <span className="font-semibold text-charcoal">{age}</span>}
      {known && <span>{embryo ? "سال ثبت" : "متولد"} {yr(year)}</span>}
      {note && (
        <>
          <span aria-hidden className="text-charcoal/30">·</span>
          <span className="text-charcoal/65">{note}</span>
        </>
      )}
    </div>
  );
}
