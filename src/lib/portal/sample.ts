// Faz 0 örnek veri seti. Gerçek bağlantılar Faz 2'de aynı şekli dolduracak.
// Tarihler sabit: sayfalar statik üretilir ve her açılışta aynı görünür.

export const DATA_AS_OF = "2026-12-08";

export type ModuleKey = "seo" | "social" | "performance";
export type Platform = "wordpress" | "shopify" | "custom";
export type ConnectionState = "connected" | "expiring" | "error" | "off";

export type Brand = {
  slug: string;
  name: string;
  company: string;
  website: string;
  platform: Platform;
  instagram: string;
  startedOn: string;
  modules: Record<ModuleKey, boolean>;
  connections: { key: string; label: string; state: ConnectionState; detail: string }[];
  sample: boolean;
};

export const BRANDS: Brand[] = [
  {
    slug: "nolimitra",
    name: "Nolimitra",
    company: "Nolimitra",
    website: "https://nolimitra.com",
    platform: "wordpress",
    instagram: "@nolimitra",
    startedOn: "2025-09-01",
    modules: { seo: true, social: true, performance: true },
    connections: [
      { key: "gsc", label: "Search Console", state: "connected", detail: "Ajans hesabı ile" },
      { key: "ga4", label: "Google Analytics 4", state: "connected", detail: "Ajans hesabı ile" },
      { key: "wordpress", label: "WordPress", state: "expiring", detail: "Uygulama şifresi, eklentiye geçilecek" },
      { key: "instagram", label: "Instagram", state: "connected", detail: "Meta Business iş ortağı erişimi" },
      { key: "meta_ads", label: "Meta Ads", state: "off", detail: "Henüz bağlanmadı" },
    ],
    sample: false,
  },
  {
    slug: "ornek-moda",
    name: "Örnek Moda",
    company: "Örnek Tekstil A.Ş.",
    website: "https://ornek-moda.example",
    platform: "shopify",
    instagram: "@ornekmoda",
    startedOn: "2026-03-01",
    modules: { seo: true, social: true, performance: true },
    connections: [
      { key: "gsc", label: "Search Console", state: "connected", detail: "Ajans hesabı ile" },
      { key: "ga4", label: "Google Analytics 4", state: "connected", detail: "Ajans hesabı ile" },
      { key: "shopify", label: "Shopify", state: "connected", detail: "Nolimitra uygulaması" },
      { key: "instagram", label: "Instagram", state: "error", detail: "Token süresi doldu" },
      { key: "meta_ads", label: "Meta Ads", state: "connected", detail: "Meta Business iş ortağı erişimi" },
    ],
    sample: true,
  },
  {
    slug: "ornek-mobilya",
    name: "Örnek Mobilya",
    company: "Örnek Mobilya Ltd.",
    website: "https://ornek-mobilya.example",
    platform: "custom",
    instagram: "@ornekmobilya",
    startedOn: "2026-06-15",
    modules: { seo: true, social: false, performance: true },
    connections: [
      { key: "gsc", label: "Search Console", state: "connected", detail: "Ajans hesabı ile" },
      { key: "ga4", label: "Google Analytics 4", state: "connected", detail: "Ajans hesabı ile" },
      { key: "custom", label: "Özel yazılım", state: "off", detail: "Kademe 2: CSV ile teslim" },
      { key: "meta_ads", label: "Meta Ads", state: "connected", detail: "Meta Business iş ortağı erişimi" },
    ],
    sample: true,
  },
  {
    slug: "ornek-kozmetik",
    name: "Örnek Kozmetik",
    company: "Örnek Kozmetik A.Ş.",
    website: "https://ornek-kozmetik.example",
    platform: "shopify",
    instagram: "@ornekkozmetik",
    startedOn: "2026-10-01",
    modules: { seo: false, social: true, performance: false },
    connections: [
      { key: "shopify", label: "Shopify", state: "connected", detail: "Nolimitra uygulaması" },
      { key: "instagram", label: "Instagram", state: "connected", detail: "Instagram ile bağlan" },
    ],
    sample: true,
  },
];

export function brandBySlug(slug: string): Brand | undefined {
  return BRANDS.find((brand) => brand.slug === slug);
}

export const PLATFORM_LABEL: Record<Platform, string> = {
  wordpress: "WordPress",
  shopify: "Shopify",
  custom: "Özel yazılım",
};

// ---------------------------------------------------------------------------
// Yardımcılar

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seedOf(text: string): number {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 864e5);
}

export type DayPoint = { date: string; value: number };

function sumRange(points: DayPoint[], from: number, to: number) {
  return points.slice(from, to).reduce((total, p) => total + p.value, 0);
}

export type Kpi = { label: string; value: number; previous: number; baseline: number; unit?: "count" | "pct" | "pos" | "money"; lowerIsBetter?: boolean };

// ---------------------------------------------------------------------------
// SEO

export type SeoSeries = { clicks: DayPoint[]; impressions: DayPoint[]; position: DayPoint[]; sessions: DayPoint[] };

const SEO_DAYS = 486; // ~16 ay, Search Console'un tuttuğu geçmiş kadar

export function seoSeries(brand: Brand): SeoSeries {
  const r = rng(seedOf(`seo:${brand.slug}`));
  const start = addDays(DATA_AS_OF, -(SEO_DAYS - 1));
  const begin = Math.max(0, daysBetween(start, brand.startedOn));
  const base = 30 + r() * 30;
  const clicks: DayPoint[] = [];
  const impressions: DayPoint[] = [];
  const position: DayPoint[] = [];
  const sessions: DayPoint[] = [];
  for (let i = 0; i < SEO_DAYS; i++) {
    const date = addDays(start, i);
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
    const week = weekday === 0 || weekday === 6 ? 0.72 : 1.06;
    const since = Math.max(0, i - begin);
    const growth = 1 + Math.min(since / 260, 1.6) + (since > 0 ? Math.sin(since / 40) * 0.05 : 0);
    const dip = i > SEO_DAYS - 16 && i < SEO_DAYS - 9 ? 0.86 : 1;
    const value = Math.round(base * growth * week * dip * (0.88 + r() * 0.24));
    clicks.push({ date, value });
    impressions.push({ date, value: Math.round(value * (34 + r() * 8)) });
    position.push({ date, value: Math.round((27 - Math.min(since / 34, 12.5) + r() * 1.6) * 10) / 10 });
    sessions.push({ date, value: Math.round(value * (1.18 + r() * 0.1)) });
  }
  return { clicks, impressions, position, sessions };
}

function avgRange(points: DayPoint[], from: number, to: number) {
  const slice = points.slice(from, to);
  return slice.reduce((t, p) => t + p.value, 0) / Math.max(slice.length, 1);
}

export function seoKpis(brand: Brand): Kpi[] {
  const s = seoSeries(brand);
  const n = s.clicks.length;
  const begin = Math.max(0, daysBetween(s.clicks[0].date, brand.startedOn));
  return [
    { label: "Organik tıklama", value: sumRange(s.clicks, n - 28, n), previous: sumRange(s.clicks, n - 56, n - 28), baseline: sumRange(s.clicks, begin, begin + 28) },
    { label: "Gösterim", value: sumRange(s.impressions, n - 28, n), previous: sumRange(s.impressions, n - 56, n - 28), baseline: sumRange(s.impressions, begin, begin + 28) },
    {
      label: "Ortalama pozisyon",
      value: Math.round(avgRange(s.position, n - 28, n) * 10) / 10,
      previous: Math.round(avgRange(s.position, n - 56, n - 28) * 10) / 10,
      baseline: Math.round(avgRange(s.position, begin, begin + 28) * 10) / 10,
      unit: "pos",
      lowerIsBetter: true,
    },
    {
      label: "Organik form / dönüşüm",
      value: Math.round(sumRange(s.sessions, n - 28, n) * 0.021),
      previous: Math.round(sumRange(s.sessions, n - 56, n - 28) * 0.021),
      baseline: Math.round(sumRange(s.sessions, begin, begin + 28) * 0.018),
    },
  ];
}

export type Milestone = { date: string; label: string };

export function seoMilestones(brand: Brand): Milestone[] {
  return [
    { date: brand.startedOn, label: "Başlangıç kaydı ve teknik denetim" },
    { date: addDays(brand.startedOn, 45), label: "38 sayfanın meta başlığı yenilendi" },
    { date: addDays(brand.startedOn, 120), label: "Hizmet sayfalarına FAQ schema" },
    { date: addDays(brand.startedOn, 210), label: "Blog içerik takvimi başladı" },
    { date: addDays(brand.startedOn, 330), label: "İç linkleme düzenlemesi" },
  ].filter((m) => m.date <= DATA_AS_OF);
}

export type HealthArea = { key: string; label: string; score: number; issues: number; note: string };

export function seoHealth(): HealthArea[] {
  return [
    { key: "index", label: "İndeks", score: 92, issues: 4, note: "4 öncelikli sayfa indeks dışı" },
    { key: "technical", label: "Teknik", score: 78, issues: 11, note: "3 yönlendirme zinciri, 6 kırık link" },
    { key: "cwv", label: "Core Web Vitals", score: 64, issues: 2, note: "Mobil LCP 3,1 sn" },
    { key: "content", label: "İçerik ve meta", score: 71, issues: 17, note: "9 eksik, 8 uzun meta açıklama" },
  ];
}

export type VisibilityMonth = { month: string; top3: number; top10: number; top20: number };

export function keywordVisibility(): VisibilityMonth[] {
  const months = ["Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
  return months.map((month, i) => ({ month, top3: 6 + i * 2, top10: 24 + i * 5, top20: 58 + i * 7 }));
}

export type QueryRow = { query: string; clicks: number; impressions: number; ctr: number; position: number; change: number };

export function topQueries(): QueryRow[] {
  const rows: [string, number, number, number, number][] = [
    ["seo ajansı", 412, 9800, 6.4, 0.9],
    ["shopify seo", 286, 6400, 4.8, 1.6],
    ["performans pazarlama ajansı", 198, 7200, 7.9, 2.4],
    ["e-ticaret seo", 174, 5100, 6.1, -0.4],
    ["meta reklam ajansı istanbul", 133, 3900, 5.2, 0.7],
    ["wordpress seo hizmeti", 121, 4600, 9.4, 3.1],
    ["google ads ajansı", 96, 5300, 12.8, 1.2],
    ["seo fiyatları 2026", 88, 6100, 11.6, -2.3],
    ["nolimitra", 84, 310, 1.1, 0],
    ["instagram reklam yönetimi", 71, 2800, 10.2, 0.5],
  ];
  return rows.map(([query, clicks, impressions, position, change]) => ({
    query,
    clicks,
    impressions,
    ctr: Math.round((clicks / impressions) * 1000) / 10,
    position,
    change,
  }));
}

export type PageRow = { path: string; clicks: number; change: number };

export function topPages(): PageRow[] {
  return [
    { path: "/", clicks: 820, change: 12 },
    { path: "/seo-hizmeti/", clicks: 640, change: 18 },
    { path: "/performans-pazarlama/", clicks: 410, change: 6 },
    { path: "/blog/shopify-seo-rehberi/", clicks: 386, change: 41 },
    { path: "/blog/seo-fiyatlari/", clicks: 214, change: -22 },
    { path: "/sosyal-medya-yonetimi/", clicks: 168, change: 4 },
  ];
}

export type Alert = { tone: "warn" | "bad" | "info"; title: string; detail: string };

export function seoAlerts(): Alert[] {
  return [
    { tone: "bad", title: "\"seo fiyatları 2026\" sorgusunda düşüş", detail: "Pozisyon 9,3'ten 11,6'ya geriledi, tıklama %22 azaldı. Sayfa güncellemesi planlandı." },
    { tone: "warn", title: "2 yeni 404 sayfası", detail: "/blog/eski-rehber/ ve /hizmetler/ads/ adreslerine iç link var." },
    { tone: "info", title: "6 meta önerisi uzman onayında", detail: "Onaylanınca siteye yazılacak." },
  ];
}

export type WorkItem = { date: string; title: string; note: string; status: "done" | "doing" | "next" };

export function seoWork(): WorkItem[] {
  return [
    { date: "2026-12-04", title: "Blog yazısı yayında: Shopify'da kategori SEO'su", note: "1.450 kelime, 3 iç link, FAQ schema ile.", status: "done" },
    { date: "2026-12-02", title: "12 görselin alt metni dolduruldu", note: "Hizmet sayfalarındaki görseller.", status: "done" },
    { date: "2026-11-28", title: "3 yönlendirme zinciri tek adıma indirildi", note: "Eski /hizmetler/ adresleri.", status: "done" },
    { date: "2026-11-25", title: "Aylık rapor ve strateji görüşmesi", note: "Aralık önceliği: fiyat sayfası ve yerel SEO.", status: "done" },
    { date: "2026-12-10", title: "Fiyat sayfası yeniden yazılıyor", note: "Düşen sorgu için içerik ve başlık güncellemesi.", status: "doing" },
    { date: "2026-12-15", title: "Mobil LCP iyileştirmesi", note: "Ana sayfa görsellerinin sıkıştırılması.", status: "next" },
    { date: "2026-12-18", title: "Yeni blog taslağı: WordPress hız rehberi", note: "Taslak onayınıza gelecek.", status: "next" },
  ];
}

export type TechIssue = { area: string; title: string; count: number; owner: "us" | "client"; severity: "high" | "medium" | "low" };

export function techIssues(): TechIssue[] {
  return [
    { area: "İndeks", title: "Öncelikli sayfa indeks dışı (Tarandı, dizine eklenmedi)", count: 4, owner: "us", severity: "high" },
    { area: "İndeks", title: "Yeni 404 sayfası", count: 2, owner: "us", severity: "medium" },
    { area: "Teknik", title: "Yönlendirme zinciri (2+ adım)", count: 3, owner: "us", severity: "medium" },
    { area: "Teknik", title: "Kırık iç link", count: 6, owner: "us", severity: "medium" },
    { area: "Teknik", title: "Canonical başka sayfayı gösteriyor", count: 1, owner: "us", severity: "high" },
    { area: "Teknik", title: "Site haritasında 404 veren adres", count: 1, owner: "us", severity: "low" },
    { area: "Core Web Vitals", title: "Mobil LCP 2,5 sn üzerinde", count: 1, owner: "us", severity: "high" },
    { area: "Core Web Vitals", title: "CLS sorunu (çerez bandı)", count: 1, owner: "client", severity: "low" },
  ];
}

export type CwvRow = { metric: string; mobile: string; desktop: string; target: string; ok: [boolean, boolean] };

export function cwv(): CwvRow[] {
  return [
    { metric: "LCP (en büyük içerik)", mobile: "3,1 sn", desktop: "1,8 sn", target: "≤ 2,5 sn", ok: [false, true] },
    { metric: "INP (etkileşim)", mobile: "180 ms", desktop: "90 ms", target: "≤ 200 ms", ok: [true, true] },
    { metric: "CLS (kayma)", mobile: "0,12", desktop: "0,04", target: "≤ 0,1", ok: [false, true] },
  ];
}

export type MetaRow = { id: string; path: string; issue: "missing" | "long" | "duplicate"; current: string; suggestion: string; status: "pending" | "approved" | "applied" };

export function metaRows(): MetaRow[] {
  return [
    { id: "m1", path: "/seo-hizmeti/", issue: "long", current: "SEO Hizmeti | Arama Motoru Optimizasyonu, Teknik SEO, İçerik ve Link Çalışmaları | Nolimitra Dijital Ajans", suggestion: "SEO Hizmeti: Teknik SEO ve İçerik | Nolimitra", status: "pending" },
    { id: "m2", path: "/blog/seo-fiyatlari/", issue: "duplicate", current: "SEO Fiyatları | Nolimitra", suggestion: "SEO Fiyatları 2026: Paketler ve Neye Göre Değişir", status: "pending" },
    { id: "m3", path: "/sosyal-medya-yonetimi/", issue: "missing", current: "", suggestion: "Sosyal Medya Yönetimi ve Instagram İçerik Üretimi | Nolimitra", status: "pending" },
    { id: "m4", path: "/iletisim/", issue: "missing", current: "", suggestion: "İletişim: Ücretsiz SEO Ön Analizi İsteyin | Nolimitra", status: "approved" },
    { id: "m5", path: "/blog/shopify-seo-rehberi/", issue: "long", current: "Shopify SEO Rehberi: Shopify Mağazanızı Google'da Üst Sıralara Taşımak İçin Bilmeniz Gereken Her Şey", suggestion: "Shopify SEO Rehberi: Mağazanızı Üst Sıralara Taşıyın", status: "applied" },
    { id: "m6", path: "/performans-pazarlama/", issue: "duplicate", current: "Performans Pazarlama | Nolimitra", suggestion: "Performans Pazarlama: Meta ve Google Ads Yönetimi", status: "pending" },
  ];
}

export type Opportunity = { query: string; position: number; impressions: number; page: string; action: string };

export function opportunities(): Opportunity[] {
  return [
    { query: "wordpress seo hizmeti", position: 11.4, impressions: 4600, page: "/seo-hizmeti/", action: "WordPress bölümü ve SSS ekle" },
    { query: "google ads ajansı", position: 12.8, impressions: 5300, page: "/performans-pazarlama/", action: "Google Ads için ayrı açılış sayfası" },
    { query: "seo fiyatları 2026", position: 11.6, impressions: 6100, page: "/blog/seo-fiyatlari/", action: "Fiyat tablosunu güncelle, başlığı yenile" },
    { query: "instagram reklam yönetimi", position: 13.2, impressions: 2800, page: "/sosyal-medya-yonetimi/", action: "Örnek çalışmalar bölümü" },
  ];
}

export type Gap = { topic: string; volume: string; competitors: number; plan: string };

export function contentGaps(): Gap[] {
  return [
    { topic: "Yerel SEO (Google İşletme Profili)", volume: "Orta", competitors: 3, plan: "Ocak blog takvimi" },
    { topic: "E-ticaret site taşıma SEO kontrol listesi", volume: "Düşük", competitors: 2, plan: "Rehber + indirilebilir liste" },
    { topic: "Yapay zekâ aramalarında görünürlük", volume: "Artıyor", competitors: 1, plan: "Şubat blog takvimi" },
  ];
}

export type InternalLink = { from: string; to: string; anchor: string };

export function internalLinks(): InternalLink[] {
  return [
    { from: "/blog/shopify-seo-rehberi/", to: "/seo-hizmeti/", anchor: "Shopify SEO hizmeti" },
    { from: "/blog/seo-fiyatlari/", to: "/iletisim/", anchor: "ücretsiz ön analiz" },
    { from: "/performans-pazarlama/", to: "/blog/meta-reklam-butcesi/", anchor: "Meta reklam bütçesi" },
  ];
}

export type CalendarItem = { date: string; title: string; keyword: string; status: "idea" | "draft" | "review" | "published" };

export function contentCalendar(): CalendarItem[] {
  return [
    { date: "2026-12-04", title: "Shopify'da kategori SEO'su", keyword: "shopify kategori seo", status: "published" },
    { date: "2026-12-18", title: "WordPress site hızı rehberi", keyword: "wordpress hızlandırma", status: "review" },
    { date: "2027-01-08", title: "Google İşletme Profili ile yerel SEO", keyword: "yerel seo", status: "draft" },
    { date: "2027-01-22", title: "SEO fiyatları neye göre değişir?", keyword: "seo fiyatları", status: "draft" },
    { date: "2027-02-05", title: "Yapay zekâ aramalarında markanız", keyword: "ai arama seo", status: "idea" },
  ];
}

export type Report = { month: string; title: string; summary: string };

export function reports(): Report[] {
  return [
    { month: "Kasım 2026", title: "Kasım SEO raporu", summary: "Organik tıklama %14 arttı, 2 yeni sorgu ilk 3'e girdi." },
    { month: "Ekim 2026", title: "Ekim SEO raporu", summary: "Teknik denetim bulgularının %80'i kapandı." },
    { month: "Eylül 2026", title: "Eylül SEO raporu", summary: "Blog takvimi başladı, 4 yazı yayında." },
  ];
}
