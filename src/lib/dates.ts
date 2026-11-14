const MONTHS = [
  "Ocak",
  "Şubat",
  "Mart",
  "Nisan",
  "Mayıs",
  "Haziran",
  "Temmuz",
  "Ağustos",
  "Eylül",
  "Ekim",
  "Kasım",
  "Aralık",
];

export function isPeriod(value: string): boolean {
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) return false;
  const month = Number(match[2]);
  return month >= 1 && month <= 12;
}

export function isDay(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12) return false;
  return day >= 1 && day <= lastDay(year, month);
}

export function lastDay(year: number, month: number): number {
  if (month === 2) {
    const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    return leap ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

export function monthBounds(period: string): { start: string; end: string } {
  const [yearText, monthText] = period.split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  const end = lastDay(year, month);
  return {
    start: `${period}-01`,
    end: `${period}-${String(end).padStart(2, "0")}`,
  };
}

export function shiftMonth(period: string, delta: number): string {
  let year = Number(period.slice(0, 4));
  let month = Number(period.slice(5, 7)) + delta;
  while (month > 12) {
    month -= 12;
    year += 1;
  }
  while (month < 1) {
    month += 12;
    year -= 1;
  }
  return `${year}-${String(month).padStart(2, "0")}`;
}

export function formatMonth(period: string): string {
  const month = Number(period.slice(5, 7));
  const year = period.slice(0, 4);
  return `${MONTHS[month - 1] ?? period} ${year}`;
}

export function formatDay(iso: string): string {
  if (!isDay(iso)) return iso;
  const year = iso.slice(0, 4);
  const month = Number(iso.slice(5, 7));
  const day = Number(iso.slice(8, 10));
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

function serial(iso: string): number {
  const year = Number(iso.slice(0, 4));
  const month = Number(iso.slice(5, 7));
  const day = Number(iso.slice(8, 10));
  const shiftedYear = month <= 2 ? year - 1 : year;
  const era = Math.floor(shiftedYear / 400);
  const yearOfEra = shiftedYear - era * 400;
  const dayOfYear = Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1;
  const dayOfEra = yearOfEra * 365 + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100) + dayOfYear;
  return era * 146097 + dayOfEra - 719468;
}

export function weekday(iso: string): number {
  const base = serial("1970-01-01");
  const delta = serial(iso) - base;
  return ((3 + delta) % 7 + 7) % 7;
}

export function weekStart(iso: string): string {
  return addDays(iso, -weekday(iso));
}

export function daysUntil(today: string, end: string): number {
  return serial(end) - serial(today);
}

export function addMonths(iso: string, months: number): string {
  let year = Number(iso.slice(0, 4));
  let month = Number(iso.slice(5, 7)) + months;
  const day = Number(iso.slice(8, 10));
  while (month > 12) {
    month -= 12;
    year += 1;
  }
  while (month < 1) {
    month += 12;
    year -= 1;
  }
  const clamped = Math.min(day, lastDay(year, month));
  return `${year}-${String(month).padStart(2, "0")}-${String(clamped).padStart(2, "0")}`;
}

export function addDays(iso: string, days: number): string {
  let year = Number(iso.slice(0, 4));
  let month = Number(iso.slice(5, 7));
  let day = Number(iso.slice(8, 10)) + days;
  while (day > lastDay(year, month)) {
    day -= lastDay(year, month);
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  while (day < 1) {
    month -= 1;
    if (month < 1) {
      month = 12;
      year -= 1;
    }
    day += lastDay(year, month);
  }
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function istanbulToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Istanbul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function istanbulStamp(value: unknown): string {
  const date = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("tr-TR", {
    timeZone: "Europe/Istanbul",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export type ContractPhase = "draft" | "cancelled" | "expired" | "ending" | "active";

export function contractPhase(status: string, endDate: string, today: string): ContractPhase {
  if (status === "draft" || status === "cancelled") return status;
  if (endDate < today) return "expired";
  if (endDate <= addDays(today, 45)) return "ending";
  return "active";
}

export function dueLabel(today: string, due: string): string {
  if (!due) return "";
  const days = daysUntil(today, due);
  if (days < 0) return `${Math.abs(days)} gün gecikti`;
  if (days === 0) return "Bugün";
  if (days === 1) return "Yarın";
  return `${days} gün`;
}
