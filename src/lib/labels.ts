export const SERVICES = ["seo", "software", "performance"] as const;
export type Service = (typeof SERVICES)[number];

export const SERVICE_LABEL: Record<Service, string> = {
  seo: "SEO",
  software: "Yazılım",
  performance: "Performans",
};

export const COLUMNS = ["backlog", "todo", "doing", "review", "done"] as const;
export type ColumnKey = (typeof COLUMNS)[number];

export const COLUMN_LABEL: Record<ColumnKey, string> = {
  backlog: "Havuz",
  todo: "Yapılacak",
  doing: "Yapılıyor",
  review: "Kontrol",
  done: "Bitti",
};

export const PRIORITIES = ["low", "normal", "high", "urgent"] as const;
export const PRIORITY_LABEL: Record<(typeof PRIORITIES)[number], string> = {
  low: "Düşük",
  normal: "Normal",
  high: "Yüksek",
  urgent: "Acil",
};

export const ROLES = ["lead", "finance", "account", "seo", "software", "performance"] as const;
export const ROLE_LABEL: Record<(typeof ROLES)[number], string> = {
  lead: "Yürütme",
  finance: "Finans",
  account: "Müşteri",
  seo: "SEO",
  software: "Yazılım",
  performance: "Performans",
};

export const BOARDS = [
  { id: "b_ajans", label: "Ajans" },
  { id: "b_seo", label: "SEO" },
  { id: "b_software", label: "Yazılım" },
  { id: "b_performance", label: "Performans" },
] as const;

export const DEFAULT_LISTS = [
  { name: "SEO", service: "seo" },
  { name: "Web Tasarım", service: "software" },
  { name: "Performans Pazarlama", service: "performance" },
  { name: "Analiz", service: "" },
] as const;

export const LABEL_COLORS = ["copper", "pine", "ink", "clay", "moss", "gold", "rose", "sky"] as const;
export type LabelColor = (typeof LABEL_COLORS)[number];

export const LABEL_COLOR_CLASS: Record<LabelColor, string> = {
  copper: "bg-copper",
  pine: "bg-pine",
  ink: "bg-[#24527a]",
  clay: "bg-[#a15c12]",
  moss: "bg-[#2f6d4f]",
  gold: "bg-[#c9a227]",
  rose: "bg-[#a33b4a]",
  sky: "bg-[#3d7ea6]",
};

export function cardHref(id: string, projectId: string) {
  return projectId ? `/projeler/${projectId}?kart=${id}` : `/gorevler/${id}`;
}

export const COMPANY_STATUSES = ["active", "paused", "ended"] as const;
export const COMPANY_STATUS_LABEL: Record<(typeof COMPANY_STATUSES)[number], string> = {
  active: "Aktif",
  paused: "Ara verildi",
  ended: "Kapandı",
};

export const CONTRACT_STATUSES = ["draft", "active", "cancelled"] as const;
export const CONTRACT_STATUS_LABEL: Record<(typeof CONTRACT_STATUSES)[number], string> = {
  draft: "Taslak",
  active: "Yürürlükte",
  cancelled: "İptal",
};

export const PHASE_LABEL = {
  draft: "Taslak",
  cancelled: "İptal",
  expired: "Süresi doldu",
  ending: "Bitiyor",
  active: "Yürürlükte",
} as const;

export const REVENUE_STATUSES = ["planned", "invoiced", "partial", "collected"] as const;
export const REVENUE_STATUS_LABEL: Record<(typeof REVENUE_STATUSES)[number], string> = {
  planned: "Plan",
  invoiced: "Faturalandı",
  partial: "Kısmi tahsil",
  collected: "Tahsil edildi",
};

export const EXPENSE_CATEGORIES = [
  "maas",
  "arac",
  "hosting",
  "ofis",
  "freelancer",
  "reklam_aktarma",
  "diger",
] as const;

export const EXPENSE_CATEGORY_LABEL: Record<(typeof EXPENSE_CATEGORIES)[number], string> = {
  maas: "Maaş",
  arac: "Araç ve yazılım",
  hosting: "Barındırma",
  ofis: "Ofis",
  freelancer: "Freelancer",
  reklam_aktarma: "Reklam aktarımı",
  diger: "Diğer",
};

export const EXPENSE_STATUSES = ["planned", "paid"] as const;
export const EXPENSE_STATUS_LABEL: Record<(typeof EXPENSE_STATUSES)[number], string> = {
  planned: "Plan",
  paid: "Ödendi",
};

export const CURRENCIES = ["TRY", "USD", "EUR"] as const;

export const CREDENTIAL_KINDS = [
  "wordpress",
  "hosting",
  "domain",
  "ga4",
  "gsc",
  "shopify",
  "meta",
  "google_ads",
  "diger",
] as const;

export const CREDENTIAL_KIND_LABEL: Record<(typeof CREDENTIAL_KINDS)[number], string> = {
  wordpress: "WordPress",
  hosting: "Hosting",
  domain: "Alan adı",
  ga4: "GA4",
  gsc: "Search Console",
  shopify: "Shopify",
  meta: "Meta Ads",
  google_ads: "Google Ads",
  diger: "Diğer",
};

export const PLATFORMS = [
  "meta_ads",
  "ga4",
  "google_ads",
  "shopify",
  "search_console",
  "manual",
] as const;

export const PLATFORM_LABEL: Record<(typeof PLATFORMS)[number], string> = {
  meta_ads: "Meta Ads",
  ga4: "GA4",
  google_ads: "Google Ads",
  shopify: "Shopify",
  search_console: "Search Console",
  manual: "Elle",
};

export const CAMPAIGN_STATUSES = ["draft", "active", "paused", "ended"] as const;
export const CAMPAIGN_STATUS_LABEL: Record<(typeof CAMPAIGN_STATUSES)[number], string> = {
  draft: "Taslak",
  active: "Açık",
  paused: "Durdu",
  ended: "Bitti",
};

export const JOB_KINDS = ["seo_brief", "ad_copy", "report"] as const;
export const JOB_KIND_LABEL: Record<(typeof JOB_KINDS)[number], string> = {
  seo_brief: "SEO briefi",
  ad_copy: "Reklam metni",
  report: "Aylık not",
};

export const PROVIDERS = ["claude", "grok"] as const;
export const PROVIDER_LABEL: Record<(typeof PROVIDERS)[number], string> = {
  claude: "Claude",
  grok: "Grok",
};

export const JOB_STATUS_LABEL: Record<string, string> = {
  queued: "Sırada",
  done: "Taslak hazır",
  failed: "Olmadı",
  needs_key: "Anahtar bekliyor",
};

export function isOneOf<T extends string>(value: string, list: readonly T[]): value is T {
  return (list as readonly string[]).includes(value);
}
