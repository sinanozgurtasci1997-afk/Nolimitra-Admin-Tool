import {
  CAMPAIGN_STATUSES,
  COLUMNS,
  COMPANY_STATUSES,
  CONTRACT_STATUSES,
  CREDENTIAL_KINDS,
  CURRENCIES,
  EXPENSE_CATEGORIES,
  EXPENSE_STATUSES,
  isOneOf,
  JOB_KINDS,
  PLATFORMS,
  PRIORITIES,
  PROVIDERS,
  REVENUE_STATUSES,
  ROLES,
  SERVICES,
  type Service,
} from "@/lib/labels";
import { isDay, isPeriod } from "@/lib/dates";

const ID = /^[a-zA-Z0-9_-]{2,80}$/;

export function isId(value: string): boolean {
  return ID.test(value);
}

export function cleanText(value: string, max: number): string {
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

export function cleanMultiline(value: string, max: number): string {
  return value.replace(/\r\n/g, "\n").trim().slice(0, max);
}

export function readRequired(form: FormData, key: string, max: number, label: string): string | { error: string } {
  const value = cleanText(String(form.get(key) ?? ""), max);
  if (!value) return { error: `${label} gerekli.` };
  return value;
}

export function readOptional(form: FormData, key: string, max: number): string {
  return cleanText(String(form.get(key) ?? ""), max);
}

export function readNotes(form: FormData, key = "notes"): string {
  return cleanMultiline(String(form.get(key) ?? ""), 4000);
}

export function readIdField(form: FormData, key: string, required: boolean): string | { error: string } {
  const value = String(form.get(key) ?? "").trim();
  if (!value) {
    if (required) return { error: "Kayıt seçilmedi." };
    return "";
  }
  if (!isId(value)) return { error: "Kayıt bulunamadı." };
  return value;
}

export function readService(form: FormData, required: boolean): Service | "" | { error: string } {
  const value = String(form.get("service") ?? "").trim();
  if (!value && !required) return "";
  if (!isOneOf(value, SERVICES)) return { error: "Hizmet hattı geçersiz." };
  return value;
}

export function readMoney(form: FormData, key: string, label: string): number | { error: string } {
  const raw = String(form.get(key) ?? "").trim().replace(/\s/g, "").replace(",", ".");
  if (!raw) return { error: `${label} gerekli.` };
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0 || value > 1_000_000_000) {
    return { error: `${label} geçersiz.` };
  }
  return Math.round(value * 100) / 100;
}

export function readDay(form: FormData, key: string, label: string, required: boolean): string | { error: string } {
  const value = String(form.get(key) ?? "").trim();
  if (!value && !required) return "";
  if (!isDay(value)) return { error: `${label} tarihini gün.ay.yıl olarak seçin.` };
  return value;
}

export function readPeriod(form: FormData): string | { error: string } {
  const value = String(form.get("period") ?? "").trim();
  if (!isPeriod(value)) return { error: "Ay seçilmedi." };
  return value;
}

export function readChoice<T extends string>(
  form: FormData,
  key: string,
  list: readonly T[],
  label: string,
  required = true,
): T | "" | { error: string } {
  const value = String(form.get(key) ?? "").trim();
  if (!value && !required) return "";
  if (!isOneOf(value, list)) return { error: `${label} geçersiz.` };
  return value;
}

export function readUrl(form: FormData, key = "url"): string | { error: string } {
  const raw = String(form.get(key) ?? "").trim();
  if (!raw) return "";
  const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== "http:" && url.protocol !== "https:") return { error: "Adres http veya https olmalı." };
    if (!url.hostname.includes(".") || url.username || url.password) return { error: "Adres geçersiz." };
    if (url.toString().length > 500) return { error: "Adres çok uzun." };
    return url.toString();
  } catch {
    return { error: "Adres geçersiz." };
  }
}

export function fail(value: unknown): value is { error: string } {
  return typeof value === "object" && value !== null && "error" in value;
}

export const lists = {
  services: SERVICES,
  columns: COLUMNS,
  priorities: PRIORITIES,
  roles: ROLES,
  companyStatuses: COMPANY_STATUSES,
  contractStatuses: CONTRACT_STATUSES,
  revenueStatuses: REVENUE_STATUSES,
  expenseCategories: EXPENSE_CATEGORIES,
  expenseStatuses: EXPENSE_STATUSES,
  currencies: CURRENCIES,
  credentialKinds: CREDENTIAL_KINDS,
  platforms: PLATFORMS,
  campaignStatuses: CAMPAIGN_STATUSES,
  jobKinds: JOB_KINDS,
  providers: PROVIDERS,
};
