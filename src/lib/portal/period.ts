import { DATA_AS_OF } from "@/lib/portal/sample";

// Panolardaki dönem filtresi. Adres çubuğunda ?donem=haftalik ya da ?donem=ozel&bas=...&bit=... olarak taşınır,
// böylece bağlantı paylaşılınca aynı görünüm açılır.

export const PERIODS = [
  { key: "gunluk", label: "Günlük", days: 1 },
  { key: "haftalik", label: "Haftalık", days: 7 },
  { key: "aylik", label: "Aylık", days: 30 },
  { key: "ceyrek", label: "Çeyrek", days: 90 },
  { key: "yillik", label: "Yıllık", days: 365 },
] as const;

export type PeriodKey = (typeof PERIODS)[number]["key"] | "ozel";

export type Period = {
  key: PeriodKey;
  from: string;
  to: string;
  days: number;
  prevFrom: string;
  prevTo: string;
  /** "son 30 gün" gibi kısa anlatım; karşılaştırma etiketlerinde kullanılır. */
  label: string;
};

export type PeriodSearch = { donem?: string | string[]; bas?: string | string[]; bit?: string | string[] };

export const DEFAULT_PERIOD: PeriodKey = "aylik";

function one(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 864e5);
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Arama parametrelerinden dönemi çözer. earliest: verinin başladığı gün. */
export function resolvePeriod(search: PeriodSearch, earliest: string): Period {
  const key = one(search.donem) as PeriodKey | undefined;
  let from: string;
  let to = DATA_AS_OF;
  let resolved: PeriodKey = DEFAULT_PERIOD;
  const bas = one(search.bas);
  const bit = one(search.bit);
  if (key === "ozel" && bas && bit && ISO.test(bas) && ISO.test(bit)) {
    from = bas < bit ? bas : bit;
    to = bas < bit ? bit : bas;
    if (to > DATA_AS_OF) to = DATA_AS_OF;
    if (from < earliest) from = earliest;
    if (from > to) from = to;
    resolved = "ozel";
  } else {
    const preset = PERIODS.find((p) => p.key === key) ?? PERIODS.find((p) => p.key === DEFAULT_PERIOD)!;
    resolved = preset.key;
    from = addDays(to, -(preset.days - 1));
    if (from < earliest) from = earliest;
  }
  const days = daysBetween(from, to) + 1;
  const prevTo = addDays(from, -1);
  const prevFrom = addDays(prevTo, -(days - 1));
  const label =
    resolved === "gunluk" ? "önceki güne göre" : resolved === "haftalik" ? "önceki haftaya göre" : `önceki ${days} güne göre`;
  return { key: resolved, from, to, days, prevFrom, prevTo, label };
}

/** Sık istenen hazır aralıklar. */
export function presets(startedOn: string, earliest: string): { label: string; from: string; to: string }[] {
  const to = DATA_AS_OF;
  const monthStart = `${to.slice(0, 7)}-01`;
  const lastMonthEnd = addDays(monthStart, -1);
  const lastMonthStart = `${lastMonthEnd.slice(0, 7)}-01`;
  const yearStart = `${to.slice(0, 4)}-01-01`;
  const lyStart = `${Number(to.slice(0, 4)) - 1}${monthStart.slice(4)}`;
  const lyEnd = addDays(`${addDays(lyStart, 32).slice(0, 7)}-01`, -1);
  const list = [
    { label: "Bu ay", from: monthStart, to },
    { label: "Geçen ay", from: lastMonthStart, to: lastMonthEnd },
    { label: "Son 28 gün", from: addDays(to, -27), to },
    { label: "Yılbaşından beri", from: yearStart, to },
    { label: "Geçen yıl bu ay", from: lyStart, to: lyEnd },
    { label: "Çalışmaya başladığımızdan beri", from: startedOn < earliest ? earliest : startedOn, to },
  ];
  return list.filter((p) => p.to >= earliest);
}

export function formatDots(iso: string): string {
  return `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;
}
