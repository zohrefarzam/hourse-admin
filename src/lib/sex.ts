import { yr } from "@/lib/format";

export type SexKey = "stallion" | "mare" | "gelding" | "embryo" | "unknown";

// 0–2 are HorseTelex's codes; 48–50 are the same digits stored as character codes ("0", "1", "2"); 3 and 5 only occur on embryos.
export const SEX_SQL = "(case when sex between 48 and 50 then sex - 48 else sex end)";

const INFO: Record<SexKey, { label: string; hint: string }> = {
  stallion: { label: "نریان", hint: "اسب نر اخته‌نشده که می‌تواند تولید نسل کند" },
  mare: { label: "مادیان", hint: "اسب ماده" },
  gelding: { label: "اخته", hint: "اسب نر اخته‌شده؛ نمی‌تواند تولید نسل کند" },
  embryo: { label: "جنین", hint: "هنوز متولد نشده و جنسیتش ثبت نشده است" },
  unknown: { label: "نامشخص", hint: "جنسیت ثبت نشده است" },
};

export function sexKey(code: number | null): SexKey {
  if (code == null) return "unknown";
  const c = code >= 48 && code <= 50 ? code - 48 : code;
  return c === 0 ? "stallion" : c === 1 ? "gelding" : c === 2 ? "mare" : c === 3 || c === 5 ? "embryo" : "unknown";
}

export const sexInfo = (code: number | null) => ({ key: sexKey(code), ...INFO[sexKey(code)] });

/** «۱۴ ساله» this year, «کره‌ی امسال» for a foal born this year, null when the year is unknown or still ahead. */
export function ageLabel(year: number | null, now = new Date().getFullYear()) {
  if (!year || year < 1900) return null;
  const age = now - year;
  return age > 0 ? `${yr(age)} ساله` : age === 0 ? "کره‌ی امسال" : null;
}
