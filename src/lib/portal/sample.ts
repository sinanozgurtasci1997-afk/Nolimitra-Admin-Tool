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
      { key: "meta_ads", label: "Meta Ads", state: "connected", detail: "Meta Business iş ortağı erişimi" },
      { key: "facebook", label: "Facebook Sayfası", state: "connected", detail: "Meta Business iş ortağı erişimi" },
      { key: "google_ads", label: "Google Ads", state: "off", detail: "Henüz bağlanmadı" },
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
      { key: "facebook", label: "Facebook Sayfası", state: "connected", detail: "Meta Business iş ortağı erişimi" },
      { key: "google_ads", label: "Google Ads", state: "connected", detail: "Yönetici (MCC) hesabı ile" },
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
      { key: "facebook", label: "Facebook Sayfası", state: "connected", detail: "Meta Business iş ortağı erişimi" },
      { key: "google_ads", label: "Google Ads", state: "connected", detail: "Yönetici (MCC) hesabı ile" },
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

export type Kpi = { label: string; value: number; previous: number; baseline: number; unit?: "count" | "pct" | "pos" | "money"; lowerIsBetter?: boolean; neutral?: boolean };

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

export type WorkItem = {
  id: string;
  date: string;
  title: string;
  note: string;
  status: "done" | "doing" | "next";
  area: "İçerik" | "Teknik" | "Meta" | "Strateji" | "Hız";
  owner: string;
  pages: string[];
  steps: string[];
  /** Ölçülen ya da beklenen etki. */
  impact: string;
};

export function seoWork(): WorkItem[] {
  return [
    {
      id: "w1", date: "2026-12-04", title: "Blog yazısı yayında: Shopify'da kategori SEO'su", note: "1.450 kelime, 3 iç link, FAQ schema ile.", status: "done",
      area: "İçerik", owner: "Ece (içerik)", pages: ["/blog/shopify-kategori-seo/"],
      steps: ["Anahtar kelime ve rakip içerik analizi", "Taslak yazıldı, uzman kontrolünden geçti", "FAQ schema ve 3 iç link eklendi", "Search Console'dan indeks isteği gönderildi"],
      impact: "4 günde indekslendi; \"shopify kategori seo\" sorgusunda 18. sıradan başladı.",
    },
    {
      id: "w2", date: "2026-12-02", title: "12 görselin alt metni dolduruldu", note: "Hizmet sayfalarındaki görseller.", status: "done",
      area: "Meta", owner: "Mert (teknik SEO)", pages: ["/seo-hizmeti/", "/performans-pazarlama/", "/sosyal-medya-yonetimi/"],
      steps: ["Alt metni boş 12 görsel tarandı", "Sayfa konusuna uygun alt metinler yazıldı", "WordPress medya kütüphanesinde güncellendi"],
      impact: "Erişilebilirlik puanı 88'den 96'ya çıktı; görsel aramada gösterim artışı bekleniyor.",
    },
    {
      id: "w3", date: "2026-11-28", title: "3 yönlendirme zinciri tek adıma indirildi", note: "Eski /hizmetler/ adresleri.", status: "done",
      area: "Teknik", owner: "Mert (teknik SEO)", pages: ["/hizmetler/seo/", "/hizmetler/ads/", "/hizmetler/sosyal/"],
      steps: ["Tarama ile 2+ adımlı yönlendirmeler bulundu", "301 kuralları doğrudan son adrese çevrildi", "İç linkler yeni adreslere güncellendi"],
      impact: "Tarama bütçesi kaybı azaldı; ilgili sayfaların yüklenme süresi ortalama 320 ms kısaldı.",
    },
    {
      id: "w4", date: "2026-11-25", title: "Aylık rapor ve strateji görüşmesi", note: "Aralık önceliği: fiyat sayfası ve yerel SEO.", status: "done",
      area: "Strateji", owner: "Deniz (hesap yöneticisi)", pages: [],
      steps: ["Kasım raporu paylaşıldı", "Düşen sorgular ve fırsatlar konuşuldu", "Aralık öncelikleri birlikte belirlendi"],
      impact: "Aralık planı: fiyat sayfası yenileme, mobil hız, yerel SEO hazırlığı.",
    },
    {
      id: "w5", date: "2026-12-10", title: "Fiyat sayfası yeniden yazılıyor", note: "Düşen sorgu için içerik ve başlık güncellemesi.", status: "doing",
      area: "İçerik", owner: "Ece (içerik)", pages: ["/blog/seo-fiyatlari/"],
      steps: ["İlk 5 rakibin fiyat sayfaları incelendi", "Yeni başlık ve tablo taslağı hazır", "Uzman onayı bekleniyor"],
      impact: "\"seo fiyatları 2026\" sorgusunda yeniden ilk 10.",
    },
    {
      id: "w6", date: "2026-12-15", title: "Mobil LCP iyileştirmesi", note: "Ana sayfa görsellerinin sıkıştırılması.", status: "next",
      area: "Hız", owner: "Mert (teknik SEO)", pages: ["/"],
      steps: ["Ana görsel WebP/AVIF'e çevrilecek", "Kritik CSS satır içine alınacak", "Önbellek eklentisi ayarlanacak"],
      impact: "mobil LCP 3,1 sn'den 2,5 sn altına.",
    },
    {
      id: "w7", date: "2026-12-18", title: "Yeni blog taslağı: WordPress hız rehberi", note: "Taslak onayınıza gelecek.", status: "next",
      area: "İçerik", owner: "Ece (içerik)", pages: [],
      steps: ["Konu ve anahtar kelime seçildi", "Taslak yazılacak", "Onayınıza gönderilecek"],
      impact: "\"wordpress hızlandırma\" kümesinde ilk görünürlük.",
    },
  ];
}

// ---------------------------------------------------------------------------
// SEO: dönem bazlı hesaplar (tarih filtresi için)

function indexOfDate(points: DayPoint[], iso: string): number {
  const first = points[0].date;
  return Math.min(Math.max(daysBetween(first, iso), 0), points.length);
}

export function sliceRange(points: DayPoint[], from: string, to: string): DayPoint[] {
  return points.slice(indexOfDate(points, from), indexOfDate(points, to) + 1);
}

function sumOf(points: DayPoint[]) {
  return points.reduce((t, p) => t + p.value, 0);
}

function avgOf(points: DayPoint[]) {
  return points.length ? sumOf(points) / points.length : 0;
}

/** Seçili aralık, önceki eşit aralık ve çalışmaya başladığımız ilk eşit aralık. */
export function seoKpisRange(brand: Brand, from: string, to: string, prevFrom: string, prevTo: string): Kpi[] {
  const s = seoSeries(brand);
  const days = daysBetween(from, to) + 1;
  const baseFrom = brand.startedOn < s.clicks[0].date ? s.clicks[0].date : brand.startedOn;
  const baseTo = addDays(baseFrom, days - 1);
  const pick = (pts: DayPoint[], f: string, t: string) => sliceRange(pts, f, t);
  const round1 = (v: number) => Math.round(v * 10) / 10;
  const hasPrev = prevFrom >= s.clicks[0].date;
  const clicks = [pick(s.clicks, from, to), pick(s.clicks, prevFrom, prevTo), pick(s.clicks, baseFrom, baseTo)];
  const impressions = [pick(s.impressions, from, to), pick(s.impressions, prevFrom, prevTo), pick(s.impressions, baseFrom, baseTo)];
  const position = [pick(s.position, from, to), pick(s.position, prevFrom, prevTo), pick(s.position, baseFrom, baseTo)];
  const sessions = [pick(s.sessions, from, to), pick(s.sessions, prevFrom, prevTo), pick(s.sessions, baseFrom, baseTo)];
  return [
    { label: "Organik tıklama", value: sumOf(clicks[0]), previous: hasPrev ? sumOf(clicks[1]) : 0, baseline: sumOf(clicks[2]) },
    { label: "Gösterim", value: sumOf(impressions[0]), previous: hasPrev ? sumOf(impressions[1]) : 0, baseline: sumOf(impressions[2]) },
    {
      label: "Ortalama pozisyon",
      value: round1(avgOf(position[0])),
      previous: hasPrev ? round1(avgOf(position[1])) : round1(avgOf(position[0])),
      baseline: round1(avgOf(position[2])),
      unit: "pos",
      lowerIsBetter: true,
    },
    {
      label: "Organik form / dönüşüm",
      value: Math.round(sumOf(sessions[0]) * 0.021),
      previous: hasPrev ? Math.round(sumOf(sessions[1]) * 0.021) : 0,
      baseline: Math.round(sumOf(sessions[2]) * 0.018),
    },
  ];
}

/** Bir tarihteki site sağlığı. Başlangıçta düşük, yapılan işlerle bugüne doğru yükselir. */
export function seoHealthAt(brand: Brand, iso: string): HealthArea[] {
  const now = seoHealth();
  const start = { index: 71, technical: 52, cwv: 48, content: 39 } as Record<string, number>;
  const total = Math.max(daysBetween(brand.startedOn, DATA_AS_OF), 1);
  const progress = Math.min(Math.max(daysBetween(brand.startedOn, iso) / total, 0), 1);
  const eased = 1 - Math.pow(1 - progress, 1.6);
  return now.map((h) => {
    const s0 = start[h.key] ?? h.score - 20;
    return { ...h, score: Math.round(s0 + (h.score - s0) * eased) };
  });
}

/** Bir tarihte ilk 3 / 10 / 20'deki sorgu sayısı. */
export function visibilityAt(brand: Brand, iso: string): { top3: number; top10: number; top20: number } {
  const total = Math.max(daysBetween(brand.startedOn, DATA_AS_OF), 1);
  const p = Math.min(Math.max(daysBetween(brand.startedOn, iso) / total, 0), 1);
  return { top3: Math.round(2 + 14 * p), top10: Math.round(11 + 38 * p), top20: Math.round(34 + 66 * p) };
}

const MONTH_SHORT = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];

/** Aralıktaki her ayın sonundaki görünürlük; en fazla 12 sütun. */
export function visibilitySeries(brand: Brand, from: string, to: string): VisibilityMonth[] {
  const out: VisibilityMonth[] = [];
  let cursor = `${to.slice(0, 7)}-01`;
  while (out.length < 12) {
    const end = out.length === 0 ? to : addDays(`${addDays(cursor, 32).slice(0, 7)}-01`, -1);
    const v = visibilityAt(brand, end);
    out.unshift({ month: MONTH_SHORT[Number(cursor.slice(5, 7)) - 1], ...v });
    if (cursor <= from) break;
    cursor = `${addDays(cursor, -1).slice(0, 7)}-01`;
  }
  if (out.length < 3) {
    // Kısa aralıklarda ay yerine haftalara böl.
    const weeks: VisibilityMonth[] = [];
    for (let d = to; weeks.length < 6; d = addDays(d, -7)) {
      weeks.unshift({ month: `${Number(d.slice(8, 10))} ${MONTH_SHORT[Number(d.slice(5, 7)) - 1]}`, ...visibilityAt(brand, d) });
    }
    return weeks;
  }
  return out;
}

// ---------------------------------------------------------------------------
// SEO: rakipler

export type Competitor = {
  domain: string;
  you?: boolean;
  /** 0-100 arası görünürlük skoru (sorgu sıralamalarının tıklama payıyla ağırlıklı). */
  visibility: number;
  top10: number;
  traffic: number;
  authority: number;
  backlinks: number;
  hue: number;
};

export function competitors(brand: Brand): Competitor[] {
  const own = brand.slug === "nolimitra" ? "nolimitra.com" : `${brand.slug.replace("ornek-", "")}.example`;
  return [
    { domain: own, you: true, visibility: 18.4, top10: 49, traffic: 7300, authority: 31, backlinks: 412, hue: 262 },
    { domain: "rakip-ajans-a.com", visibility: 26.1, top10: 71, traffic: 11800, authority: 44, backlinks: 1980, hue: 25 },
    { domain: "rakip-ajans-b.com", visibility: 15.2, top10: 38, traffic: 5600, authority: 36, backlinks: 860, hue: 150 },
    { domain: "rakip-ajans-c.com", visibility: 9.7, top10: 22, traffic: 3100, authority: 28, backlinks: 290, hue: 300 },
  ];
}

/** Rakiplerin aralıktaki haftalık görünürlük skoru. */
export function competitorSeries(brand: Brand, from: string, to: string): { domain: string; you?: boolean; hue: number; points: DayPoint[] }[] {
  const days = Math.max(daysBetween(from, to) + 1, 14);
  const start = addDays(to, -(days - 1));
  const step = days > 120 ? 7 : days > 31 ? 3 : 1;
  return competitors(brand).map((c, k) => {
    const r = rng(seedOf(`comp:${brand.slug}:${c.domain}`));
    const points: DayPoint[] = [];
    for (let i = 0; i < days; i += step) {
      const date = addDays(start, i);
      const back = daysBetween(date, DATA_AS_OF);
      const trend = c.you ? -back * 0.022 : k === 1 ? -back * 0.004 : k === 2 ? back * 0.006 : -back * 0.002;
      points.push({ date, value: Math.max(1, Math.round((c.visibility + trend + (r() - 0.5) * 1.2) * 10) / 10) });
    }
    return { domain: c.domain, you: c.you, hue: c.hue, points };
  });
}

export type KeywordBattle = { query: string; volume: number; positions: (number | null)[] };

/** Ortak sorgularda sıralar: [biz, A, B, C]; null = ilk 100'de yok. */
export function keywordBattles(): KeywordBattle[] {
  return [
    { query: "seo ajansı", volume: 8100, positions: [4, 2, 7, 15] },
    { query: "shopify seo", volume: 2900, positions: [3, 9, 5, null] },
    { query: "performans pazarlama ajansı", volume: 1900, positions: [8, 1, 4, 12] },
    { query: "e-ticaret seo", volume: 2400, positions: [6, 3, 11, 9] },
    { query: "google ads ajansı", volume: 3600, positions: [13, 2, 6, 18] },
    { query: "seo fiyatları 2026", volume: 1300, positions: [12, 4, 3, null] },
    { query: "yerel seo", volume: 1600, positions: [null, 5, 8, 14] },
    { query: "wordpress seo hizmeti", volume: 720, positions: [9, 14, null, 6] },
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

export type ReportMetric = { area: ModuleKey; label: string; value: string; change: string; good: boolean };
export type Report = {
  key: string;
  month: string;
  title: string;
  summary: string;
  note: string;
  metrics: ReportMetric[];
  done: { title: string; date: string }[];
};

export function reports(): Report[] {
  return [
    {
      key: "2026-11", month: "Kasım 2026", title: "Kasım raporu", summary: "Organik tıklama %14 arttı, 2 yeni sorgu ilk 3'e girdi.",
      note: "Organik tıklamalar büyümeye devam ediyor. Fiyat sayfasındaki düşüş için içerik güncellemesi Aralık'ın önceliği. Instagram'da reels, carousel'in iki katı erişim alıyor; Aralık'ta reels payını artırıyoruz.",
      metrics: [
        { area: "seo", label: "Organik tıklama", value: "4.820", change: "+%14", good: true },
        { area: "seo", label: "Ortalama sıra", value: "11,8", change: "önceki 13,1", good: true },
        { area: "social", label: "Erişim", value: "38.400", change: "+%9", good: true },
        { area: "performance", label: "Reklamdan gelen talep", value: "52", change: "+%6", good: true },
      ],
      done: [
        { title: "Aylık rapor ve strateji görüşmesi", date: "2026-11-25" },
        { title: "3 yönlendirme zinciri tek adıma indirildi", date: "2026-11-28" },
        { title: "14 sayfanın meta başlığı güncellendi", date: "2026-11-20" },
        { title: "Kasım içerik takvimi: 12 gönderi yayında", date: "2026-11-30" },
      ],
    },
    {
      key: "2026-10", month: "Ekim 2026", title: "Ekim raporu", summary: "Teknik denetim bulgularının %80'i kapandı.",
      note: "Ekim'de teknik altyapıya odaklandık: denetimde çıkan 25 bulgunun 20'si kapandı. Sitenin taranması hızlandı; yeni içeriklerin indekslenme süresi 9 günden 4 güne indi.",
      metrics: [
        { area: "seo", label: "Organik tıklama", value: "4.230", change: "+%7", good: true },
        { area: "seo", label: "Kapanan teknik bulgu", value: "20 / 25", change: "%80", good: true },
        { area: "social", label: "Erişim", value: "35.200", change: "−%3", good: false },
        { area: "performance", label: "Reklamdan gelen talep", value: "49", change: "+%11", good: true },
      ],
      done: [
        { title: "Teknik SEO denetimi tamamlandı", date: "2026-10-08" },
        { title: "Kırık 37 iç link düzeltildi", date: "2026-10-15" },
        { title: "Site haritası yeniden oluşturuldu", date: "2026-10-16" },
        { title: "Reklam hesaplarında dönüşüm takibi yenilendi", date: "2026-10-22" },
      ],
    },
    {
      key: "2026-09", month: "Eylül 2026", title: "Eylül raporu", summary: "Blog takvimi başladı, 4 yazı yayında.",
      note: "İlk ayda hesapları devraldık, ölçümü kurduk ve blog takvimini başlattık. 4 yazı yayında; ikisi ilk 20'ye girdi.",
      metrics: [
        { area: "seo", label: "Organik tıklama", value: "3.950", change: "başlangıç", good: true },
        { area: "seo", label: "Yayınlanan yazı", value: "4", change: "plan 4", good: true },
        { area: "social", label: "Erişim", value: "36.300", change: "başlangıç", good: true },
        { area: "performance", label: "Reklamdan gelen talep", value: "44", change: "başlangıç", good: true },
      ],
      done: [
        { title: "Search Console ve GA4 bağlandı", date: "2026-09-03" },
        { title: "Anahtar kelime ve rakip analizi", date: "2026-09-10" },
        { title: "Blog takvimi başladı: 4 yazı", date: "2026-09-29" },
      ],
    },
  ];
}

// ---------------------------------------------------------------------------
// Destek

export type SupportTicket = { id: string; subject: string; date: string; status: "open" | "answered" | "closed"; last: string };

export const REPRESENTATIVE = { name: "Selin Karaca", title: "Müşteri temsilciniz", email: "selin@nolimitra.com", phone: "0212 000 00 00", hours: "Hafta içi 09:00-18:00" };

export function supportTickets(): SupportTicket[] {
  return [
    { id: "t3", subject: "Yılbaşı kampanyası için görsel isteği", date: "2026-12-09", status: "answered", last: "Görseller 12 Aralık'ta onayınıza gelecek." },
    { id: "t2", subject: "Fatura adresi değişikliği", date: "2026-12-02", status: "open", last: "Talebiniz alındı, muhasebeye iletildi." },
    { id: "t1", subject: "Search Console erişimi", date: "2026-11-18", status: "closed", last: "Erişim verildi, bağlantı çalışıyor." },
  ];
}

// ---------------------------------------------------------------------------
// Sosyal medya (Instagram)

export type SocialSeries = { followers: DayPoint[]; reach: DayPoint[]; views: DayPoint[] };

const SOCIAL_DAYS = 180;

export type SocialPlatform = "instagram" | "facebook" | "tumu";

function socialSeriesOne(brand: Brand, platform: "instagram" | "facebook"): SocialSeries {
  const fb = platform === "facebook";
  const r = rng(seedOf(`social${fb ? "-fb" : ""}:${brand.slug}`));
  const start = addDays(DATA_AS_OF, -(SOCIAL_DAYS - 1));
  let followers = fb ? 5200 + Math.round(r() * 800) : 2400 + Math.round(r() * 1500);
  const out: SocialSeries = { followers: [], reach: [], views: [] };
  for (let i = 0; i < SOCIAL_DAYS; i++) {
    const date = addDays(start, i);
    const postDay = i % 3 === 0;
    followers += fb ? Math.round(1 + r() * 4) : Math.round(4 + r() * 9 + (postDay ? r() * 14 : 0));
    const reach = Math.round((fb ? 520 + i * 3 : 900 + i * 9) * (postDay ? 1.9 : 1) * (0.8 + r() * 0.4));
    out.followers.push({ date, value: followers });
    out.reach.push({ date, value: reach });
    out.views.push({ date, value: Math.round(reach * (fb ? 1.4 + r() * 0.3 : 2.1 + r() * 0.6)) });
  }
  return out;
}

export function socialSeries(brand: Brand, platform: SocialPlatform = "instagram"): SocialSeries {
  if (platform !== "tumu") return socialSeriesOne(brand, platform);
  const a = socialSeriesOne(brand, "instagram");
  const b = socialSeriesOne(brand, "facebook");
  const add = (x: DayPoint[], y: DayPoint[]) => x.map((p, i) => ({ date: p.date, value: p.value + y[i].value }));
  return { followers: add(a.followers, b.followers), reach: add(a.reach, b.reach), views: add(a.views, b.views) };
}

export function socialKpis(brand: Brand): Kpi[] {
  const s = socialSeries(brand);
  const n = s.followers.length;
  const engaged = (from: number, to: number) => Math.round(sumRange(s.reach, from, to) * 0.046);
  const rate = (from: number, to: number) => Math.round((engaged(from, to) / sumRange(s.reach, from, to)) * 1000) / 10;
  return [
    { label: "Takipçi", value: s.followers[n - 1].value, previous: s.followers[n - 29].value, baseline: s.followers[0].value },
    { label: "Erişim", value: sumRange(s.reach, n - 28, n), previous: sumRange(s.reach, n - 56, n - 28), baseline: sumRange(s.reach, 0, 28) },
    { label: "Görüntülenme", value: sumRange(s.views, n - 28, n), previous: sumRange(s.views, n - 56, n - 28), baseline: sumRange(s.views, 0, 28) },
    { label: "Etkileşim oranı", value: rate(n - 28, n) + 0.6, previous: rate(n - 56, n - 28) + 0.3, baseline: rate(0, 28), unit: "pct" },
  ];
}

/** Seçili aralık için Instagram özetleri. */
export function socialKpisRange(brand: Brand, from: string, to: string, prevFrom: string, prevTo: string, platform: SocialPlatform = "instagram"): Kpi[] {
  const s = socialSeries(brand, platform);
  const first = s.followers[0].date;
  const hasPrev = prevFrom >= first;
  const reach = [sumOf(sliceRange(s.reach, from, to)), hasPrev ? sumOf(sliceRange(s.reach, prevFrom, prevTo)) : 0, sumOf(s.reach.slice(0, daysBetween(from, to) + 1))];
  const views = [sumOf(sliceRange(s.views, from, to)), hasPrev ? sumOf(sliceRange(s.views, prevFrom, prevTo)) : 0, sumOf(s.views.slice(0, daysBetween(from, to) + 1))];
  const at = (iso: string) => s.followers[Math.min(Math.max(daysBetween(first, iso), 0), s.followers.length - 1)].value;
  const gain = at(to) - at(addDays(from, -1));
  const prevGain = hasPrev ? at(prevTo) - at(addDays(prevFrom, -1)) : 0;
  const firstGain = at(addDays(first, daysBetween(from, to))) - at(first);
  return [
    { label: "Yeni takipçi", value: gain, previous: prevGain, baseline: firstGain },
    { label: "Erişim", value: reach[0], previous: reach[1], baseline: reach[2] },
    { label: "Görüntülenme", value: views[0], previous: views[1], baseline: views[2] },
    { label: "Profil ziyareti", value: Math.round(reach[0] * 0.061), previous: Math.round(reach[1] * 0.057), baseline: Math.round(reach[2] * 0.04) },
    { label: "Bağlantı tıklaması", value: Math.round(reach[0] * 0.0072), previous: Math.round(reach[1] * 0.0064), baseline: Math.round(reach[2] * 0.003) },
    platform === "facebook"
      ? { label: "Etkileşim oranı", value: 2.1, previous: 1.9, baseline: 1.4, unit: "pct" }
      : platform === "tumu"
        ? { label: "Etkileşim oranı", value: 4.1, previous: 3.8, baseline: 2.5, unit: "pct" }
        : { label: "Etkileşim oranı", value: 5.2, previous: 4.8, baseline: 3.1, unit: "pct" },
  ];
}

/** Haftanın günü × saat dilimi: ortalama etkileşim (0-100). */
export function bestTimes(): { days: string[]; slots: string[]; grid: number[][] } {
  const days = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
  const slots = ["08", "10", "12", "14", "16", "18", "20", "22"];
  const r = rng(seedOf("times"));
  const grid = days.map((_, d) =>
    slots.map((h) => {
      const hour = Number(h);
      const peak = Math.exp(-Math.pow(hour - 20, 2) / 10) * 70 + Math.exp(-Math.pow(hour - 12.5, 2) / 4) * 40;
      const weekend = d >= 5 ? (hour < 12 ? 0.7 : 1.1) : 1;
      return Math.round(Math.min(100, (peak * weekend + r() * 15) * (d === 3 ? 1.12 : 1)));
    }),
  );
  return { days, slots, grid };
}

export function audience(): { ages: { label: string; women: number; men: number }[]; cities: { city: string; share: number }[] } {
  return {
    ages: [
      { label: "18-24", women: 7, men: 6 },
      { label: "25-34", women: 21, men: 19 },
      { label: "35-44", women: 15, men: 14 },
      { label: "45-54", women: 6, men: 7 },
      { label: "55+", women: 2, men: 3 },
    ],
    cities: [
      { city: "İstanbul", share: 46 },
      { city: "Ankara", share: 14 },
      { city: "İzmir", share: 11 },
      { city: "Bursa", share: 5 },
      { city: "Antalya", share: 4 },
    ],
  };
}

export type Pillar = { name: string; posts: number; reach: number; engagement: number };

export function contentPillars(): Pillar[] {
  return [
    { name: "Eğitici (SEO ipuçları)", posts: 14, reach: 3900, engagement: 6.8 },
    { name: "Başarı hikâyesi", posts: 5, reach: 4600, engagement: 5.9 },
    { name: "Ekip ve kültür", posts: 8, reach: 2100, engagement: 7.4 },
    { name: "Kampanya / duyuru", posts: 6, reach: 1700, engagement: 2.6 },
  ];
}

export function socialRivals(brand: Brand): { handle: string; you?: boolean; followers: number; growth: number; postsPerWeek: number; engagement: number }[] {
  return [
    { handle: brand.instagram, you: true, followers: socialSeries(brand).followers.at(-1)?.value ?? 0, growth: 8.4, postsPerWeek: 3.5, engagement: 5.2 },
    { handle: "@rakipajansa", followers: 18400, growth: 2.1, postsPerWeek: 5, engagement: 2.4 },
    { handle: "@rakipajansb", followers: 6900, growth: 4.6, postsPerWeek: 2, engagement: 3.9 },
    { handle: "@rakipajansc", followers: 3200, growth: 1.2, postsPerWeek: 1.5, engagement: 4.1 },
  ];
}

export type PostType = "reels" | "carousel" | "image";

export type Post = {
  id: string;
  date: string;
  type: PostType;
  caption: string;
  views: number;
  likes: number;
  comments: number;
  saves: number;
  shares: number;
  hue: number;
  ai: boolean;
  /** Gönderinin yayınlandığı yerler. */
  platforms: ("instagram" | "facebook")[];
};

export function posts(): Post[] {
  const captions: [PostType, string, boolean][] = [
    ["reels", "SEO'da 3 hızlı kazanım: 30 saniyede anlatıyoruz", false],
    ["carousel", "Shopify mağazanız için 7 maddelik SEO kontrol listesi", false],
    ["image", "Aralık ekip fotoğrafı: yıl sonu planlama günü", false],
    ["reels", "Meta reklamlarında bütçe nasıl bölünür?", true],
    ["carousel", "Müşteri başarı hikâyesi: organik trafik 3 ayda %80 arttı", false],
    ["image", "Yeni blog yazısı yayında: kategori SEO'su", true],
    ["reels", "Ajans hayatı: bir rapor günü", false],
    ["carousel", "Core Web Vitals nedir? 5 slaytta", true],
    ["image", "Ekibimize katılın: SEO uzmanı arıyoruz", false],
    ["reels", "Yapay zekâ ile ürün görseli: önce / sonra", true],
    ["carousel", "Google Ads mı Meta Ads mı? Karar ağacı", false],
    ["image", "Kasım raporundan bir grafik", false],
  ];
  const r = rng(seedOf("posts"));
  return captions.map(([type, caption, ai], i) => {
    const base = type === "reels" ? 5200 : type === "carousel" ? 2600 : 1400;
    const views = Math.round(base * (0.7 + r() * 0.9) * (1 + (captions.length - i) * 0.02));
    return {
      id: `p${i + 1}`,
      date: addDays(DATA_AS_OF, -2 - i * 4),
      type,
      caption,
      views,
      likes: Math.round(views * (0.035 + r() * 0.03)),
      comments: Math.round(views * (0.002 + r() * 0.004)),
      saves: Math.round(views * (type === "carousel" ? 0.03 : 0.008) * (0.6 + r())),
      shares: Math.round(views * 0.006 * (0.5 + r())),
      hue: Math.round(r() * 360),
      ai,
      platforms: type === "reels" ? ["instagram", "facebook"] : i % 3 === 0 ? ["facebook"] : i % 2 === 0 ? ["instagram", "facebook"] : ["instagram"],
    };
  });
}

export type PlannedPost = { id: string; date: string; time: string; type: PostType; caption: string; status: "draft" | "review" | "scheduled" | "published"; hue: number; platforms?: ("instagram" | "facebook")[] };

export function plannedPosts(): PlannedPost[] {
  return [
    { id: "q1", date: "2026-12-06", time: "19:00", type: "reels", caption: "SEO'da 3 hızlı kazanım", status: "published", hue: 220, platforms: ["instagram", "facebook"] },
    { id: "q2", date: "2026-12-09", time: "12:30", type: "carousel", caption: "Yıl sonu SEO kontrol listesi", status: "review", hue: 30, platforms: ["instagram"] },
    { id: "q3", date: "2026-12-10", time: "19:00", type: "reels", caption: "Ürün görseli: önce / sonra", status: "review", hue: 320, platforms: ["instagram", "facebook"] },
    { id: "q4", date: "2026-12-11", time: "10:00", type: "image", caption: "Webinar duyurusu", status: "scheduled", hue: 160, platforms: ["facebook"] },
    { id: "q5", date: "2026-12-12", time: "19:00", type: "carousel", caption: "2027 dijital pazarlama trendleri", status: "review", hue: 260, platforms: ["instagram", "facebook"] },
    { id: "q6", date: "2026-12-13", time: "14:00", type: "image", caption: "Hafta sonu ofis kareleri", status: "draft", hue: 90, platforms: ["instagram"] },
  ];
}

export type Credit = { label: string; used: number; limit: number; unit: string };

export function aiCredits(): Credit[] {
  return [
    { label: "Görsel üretimi", used: 34, limit: 60, unit: "görsel" },
    { label: "Video üretimi", used: 25, limit: 60, unit: "saniye" },
  ];
}

// ---------------------------------------------------------------------------
// Performans pazarlama

export type AdsSeries = { spend: DayPoint[]; revenue: DayPoint[] };

const ADS_DAYS = 90;

export function adsSeries(brand: Brand): AdsSeries {
  const r = rng(seedOf(`ads:${brand.slug}`));
  const start = addDays(DATA_AS_OF, -(ADS_DAYS - 1));
  const out: AdsSeries = { spend: [], revenue: [] };
  for (let i = 0; i < ADS_DAYS; i++) {
    const date = addDays(start, i);
    const spend = Math.round(1800 + i * 12 + r() * 600);
    out.spend.push({ date, value: spend });
    out.revenue.push({ date, value: Math.round(spend * (3.1 + i / 90 + r() * 1.4)) });
  }
  return out;
}

export function adsKpis(brand: Brand): Kpi[] {
  const s = adsSeries(brand);
  const n = s.spend.length;
  const spend = (a: number, b: number) => sumRange(s.spend, a, b);
  const revenue = (a: number, b: number) => sumRange(s.revenue, a, b);
  const roas = (a: number, b: number) => Math.round((revenue(a, b) / spend(a, b)) * 100) / 100;
  const orders = (a: number, b: number) => Math.round(revenue(a, b) / 1450);
  return [
    { label: "Harcama", value: spend(n - 28, n), previous: spend(n - 56, n - 28), baseline: spend(0, 28), unit: "money", neutral: true },
    { label: "Gelir", value: revenue(n - 28, n), previous: revenue(n - 56, n - 28), baseline: revenue(0, 28), unit: "money" },
    { label: "ROAS", value: roas(n - 28, n), previous: roas(n - 56, n - 28), baseline: roas(0, 28) },
    { label: "Sipariş başı maliyet", value: Math.round(spend(n - 28, n) / orders(n - 28, n)), previous: Math.round(spend(n - 56, n - 28) / orders(n - 56, n - 28)), baseline: Math.round(spend(0, 28) / orders(0, 28)), unit: "money", lowerIsBetter: true },
  ];
}

export type Campaign = { name: string; status: "active" | "paused" | "ended"; objective: string; spend: number; revenue: number; clicks: number; impressions: number; purchases: number };

export function campaigns(): Campaign[] {
  return [
    { name: "Yeniden pazarlama · 30 gün", status: "active", objective: "Satış", spend: 18400, revenue: 112300, clicks: 3120, impressions: 148000, purchases: 81 },
    { name: "Geniş kitle · Kış koleksiyonu", status: "active", objective: "Satış", spend: 26900, revenue: 88700, clicks: 5240, impressions: 412000, purchases: 63 },
    { name: "Advantage+ alışveriş", status: "active", objective: "Satış", spend: 14200, revenue: 61900, clicks: 2210, impressions: 183000, purchases: 44 },
    { name: "Marka bilinirliği · Reels", status: "paused", objective: "Erişim", spend: 6100, revenue: 4300, clicks: 1410, impressions: 296000, purchases: 3 },
    { name: "Kasım indirim haftası", status: "ended", objective: "Satış", spend: 21800, revenue: 140200, clicks: 4630, impressions: 265000, purchases: 102 },
  ];
}

export type Creative = { name: string; campaign: string; type: "video" | "image" | "carousel"; spend: number; roas: number; ctr: number; hue: number };

export function creatives(): Creative[] {
  return [
    { name: "Ürün önce / sonra · 9:16", campaign: "Yeniden pazarlama · 30 gün", type: "video", spend: 7200, roas: 7.4, ctr: 2.8, hue: 330 },
    { name: "Kış koleksiyonu carousel", campaign: "Geniş kitle · Kış koleksiyonu", type: "carousel", spend: 9800, roas: 3.9, ctr: 1.6, hue: 210 },
    { name: "Müşteri yorumu videosu", campaign: "Advantage+ alışveriş", type: "video", spend: 5100, roas: 5.2, ctr: 2.1, hue: 40 },
    { name: "%20 indirim görseli", campaign: "Kasım indirim haftası", type: "image", spend: 8400, roas: 6.8, ctr: 2.4, hue: 0 },
    { name: "Marka filmi kısa", campaign: "Marka bilinirliği · Reels", type: "video", spend: 6100, roas: 0.7, ctr: 0.5, hue: 260 },
    { name: "Ürün listesi tekli görsel", campaign: "Geniş kitle · Kış koleksiyonu", type: "image", spend: 4300, roas: 1.9, ctr: 0.9, hue: 120 },
  ];
}

export type FunnelStep = { label: string; value: number };

export function funnel(): FunnelStep[] {
  return [
    { label: "Oturum", value: 41800 },
    { label: "Ürün görüntüleme", value: 22600 },
    { label: "Sepete ekleme", value: 3910 },
    { label: "Ödeme başlatma", value: 1620 },
    { label: "Satın alma", value: 690 },
  ];
}

export type Channel = { channel: string; sessions: number; conversions: number; revenue: number };

export function channels(): Channel[] {
  return [
    { channel: "Organik arama", sessions: 15200, conversions: 212, revenue: 301000 },
    { channel: "Ücretli sosyal", sessions: 12400, conversions: 268, revenue: 372000 },
    { channel: "Doğrudan", sessions: 7100, conversions: 131, revenue: 188000 },
    { channel: "Organik sosyal", sessions: 4300, conversions: 41, revenue: 52000 },
    { channel: "E-posta", sessions: 2800, conversions: 38, revenue: 61000 },
  ];
}

/** Meta'nın bildirdiği satın alma ile GA4'ün saydığı satın alma; müşterinin en çok sorduğu fark. */
export function attribution(): { source: string; purchases: number; revenue: number }[] {
  return [
    { source: "Meta Ads Yöneticisi", purchases: 293, revenue: 407400 },
    { source: "GA4 (ücretli sosyal, son tıklama)", purchases: 268, revenue: 372000 },
  ];
}
