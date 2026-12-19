import { yr } from "@/lib/format";

export type SexKey = "stallion" | "mare" | "gelding" | "embryo" | "unknown";

// 0–2 are HorseTelex's codes; 48–50 are the same digits stored as character codes ("0", "1", "2"); 3 and 5 only occur on embryos.
export const SEX_SQL = "(case when sex between 48 and 50 then sex - 48 else sex end)";

const INFO: Record<SexKey, { label: string; hint: string }> = {
  stallion: { label: "Stallion", hint: "Intact male horse that can breed" },
  mare: { label: "Mare", hint: "Female horse" },
  gelding: { label: "Gelding", hint: "Castrated male horse; cannot breed" },
  embryo: { label: "Embryo", hint: "Not yet born, sex not recorded" },
  unknown: { label: "Unknown", hint: "Sex not recorded" },
};

export function sexKey(code: number | null): SexKey {
  if (code == null) return "unknown";
  const c = code >= 48 && code <= 50 ? code - 48 : code;
  return c === 0 ? "stallion" : c === 1 ? "gelding" : c === 2 ? "mare" : c === 3 || c === 5 ? "embryo" : "unknown";
}

export const sexInfo = (code: number | null) => ({ key: sexKey(code), ...INFO[sexKey(code)] });

/** "14 years old", "Foal of this year" for a foal born this year, null when the year is unknown or still ahead. */
export function ageLabel(year: number | null, now = new Date().getFullYear()) {
  if (!year || year < 1900) return null;
  const age = now - year;
  return age > 0 ? `${yr(age)} years old` : age === 0 ? "Foal of this year" : null;
}
