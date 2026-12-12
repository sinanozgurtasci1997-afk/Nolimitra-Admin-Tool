import { adCampaigns, adProposals, AD_PLATFORM_LABEL, type AdPlatform } from "@/lib/portal/ads-center";
import { BRANDS, metaRows, plannedPosts, type Brand } from "@/lib/portal/sample";

// Ajans tarafındaki yönetim yapıları için örnek veri: tek onay kuyruğu, değişiklik geçmişi,
// bütçe tavanları, roller ve uyarı kuralları. Faz 1'de veritabanı tablolarına taşınır.

export type ApprovalKind = "seo" | "sosyal" | "reklam";

export type Approval = {
  id: string;
  kind: ApprovalKind;
  brand: Brand;
  title: string;
  detail: string;
  /** Kimin onayı bekleniyor. */
  waitingOn: "uzman" | "müşteri";
  hours: number;
  href: string;
  platform?: string;
};

const brand = (slug: string) => BRANDS.find((b) => b.slug === slug) ?? BRANDS[0];

export function approvals(): Approval[] {
  const out: Approval[] = [];
  metaRows()
    .filter((m) => m.status === "pending")
    .forEach((m, i) =>
      out.push({
        id: `seo-${m.id}`,
        kind: "seo",
        brand: brand("nolimitra"),
        title: `Meta başlık önerisi · ${m.path}`,
        detail: m.suggestion,
        waitingOn: "uzman",
        hours: [52, 30, 20, 6][i] ?? 4,
        href: "/onaylar?tur=seo",
      }),
    );
  plannedPosts()
    .filter((p) => p.status === "review")
    .forEach((p, i) =>
      out.push({
        id: `sos-${p.id}`,
        kind: "sosyal",
        brand: brand("nolimitra"),
        title: p.caption,
        detail: `${(p.platforms ?? ["instagram"]).map((x) => (x === "instagram" ? "Instagram" : "Facebook")).join(" + ")} · ${p.date.slice(8, 10)}.${p.date.slice(5, 7)} ${p.time}`,
        waitingOn: "müşteri",
        hours: [60, 22, 9][i] ?? 3,
        href: "/portal/nolimitra/sosyal/planlayici",
        platform: (p.platforms ?? ["instagram"]).join(","),
      }),
    );
  (["nolimitra", "ornek-moda"] as const).forEach((slug) => {
    const b = brand(slug);
    (["meta", "google"] as AdPlatform[]).forEach((pl) => {
      if (b.connections.find((c) => c.key === (pl === "meta" ? "meta_ads" : "google_ads"))?.state === "off") return;
      adProposals(b, pl).forEach((p, i) =>
        out.push({
          id: `ads-${slug}-${p.id}`,
          kind: "reklam",
          brand: b,
          title: p.title,
          detail: `${AD_PLATFORM_LABEL[pl]} · ${adCampaigns(b, pl).find((c) => c.id === p.campaignId)?.name ?? ""} · ${p.impact}`,
          waitingOn: "uzman",
          hours: (i * 17 + (slug === "nolimitra" ? 5 : 31)) % 70,
          href: `/reklam?marka=${slug}&platform=${pl}&oneri=${p.id}`,
          platform: AD_PLATFORM_LABEL[pl],
        }),
      );
    });
  });
  return out.sort((a, b) => b.hours - a.hours);
}

// ---------------------------------------------------------------------------

export type Change = {
  id: string;
  at: string;
  who: string;
  brand: string;
  module: "Reklam" | "SEO" | "Sosyal" | "Bağlantı" | "Ayar";
  platform: string;
  what: string;
  before: string;
  after: string;
  source: "elle" | "AI önerisi" | "kural";
  state: "uygulandı" | "geri alındı" | "bekliyor";
};

export function changeHistory(): Change[] {
  return [
    { id: "c1", at: "2026-12-10 11:42", who: "Deniz Aksoy", brand: "Nolimitra", module: "Reklam", platform: "Meta Ads", what: "Yeniden pazarlama · sepet: günlük bütçe", before: "₺450", after: "₺600", source: "AI önerisi", state: "uygulandı" },
    { id: "c2", at: "2026-12-10 10:15", who: "Ece Yılmaz", brand: "Örnek Moda", module: "Reklam", platform: "Meta Ads", what: "Video 2 · kış kombin: reklam durumu", before: "Aktif", after: "Durduruldu", source: "AI önerisi", state: "uygulandı" },
    { id: "c3", at: "2026-12-09 17:30", who: "Kerem Usta", brand: "Nolimitra", module: "SEO", platform: "WordPress", what: "/iletisim/ meta başlık", before: "(boş)", after: "İletişim: Ücretsiz SEO Ön Analizi İsteyin | Nolimitra", source: "AI önerisi", state: "uygulandı" },
    { id: "c4", at: "2026-12-09 15:02", who: "Deniz Aksoy", brand: "Örnek Moda", module: "Reklam", platform: "Google Ads", what: "Arama · Marka dışı: 14 negatif anahtar kelime", before: "–", after: "14 terim eklendi", source: "AI önerisi", state: "uygulandı" },
    { id: "c5", at: "2026-12-09 12:20", who: "Selin Karaca", brand: "Örnek Mobilya", module: "Ayar", platform: "Atölye", what: "Aylık reklam bütçe tavanı", before: "₺60.000", after: "₺75.000", source: "elle", state: "uygulandı" },
    { id: "c6", at: "2026-12-08 19:00", who: "Sistem", brand: "Nolimitra", module: "Sosyal", platform: "Instagram + Facebook", what: "\"SEO'da 3 hızlı kazanım\" yayınlandı", before: "Planlandı", after: "Yayında", source: "kural", state: "uygulandı" },
    { id: "c7", at: "2026-12-08 09:45", who: "Ece Yılmaz", brand: "Örnek Moda", module: "Reklam", platform: "Meta Ads", what: "Geniş kitle: yaş hedefi", before: "18-65+", after: "18-44", source: "AI önerisi", state: "geri alındı" },
    { id: "c8", at: "2026-12-07 14:10", who: "Deniz Aksoy", brand: "Örnek Moda", module: "Bağlantı", platform: "Instagram", what: "Instagram bağlantısı", before: "Bağlı", after: "Hata (token süresi doldu)", source: "kural", state: "uygulandı" },
  ];
}

// ---------------------------------------------------------------------------

export type BudgetCap = { slug: string; cap: number; spent: number; day: number; days: number };

/** Ay içi harcama ve tavan. day: ayın kaçıncı günü (örnek veride 8 Aralık). */
export function budgetCaps(): BudgetCap[] {
  return [
    { slug: "nolimitra", cap: 90000, spent: 19800, day: 8, days: 31 },
    { slug: "ornek-moda", cap: 110000, spent: 33400, day: 8, days: 31 },
    { slug: "ornek-mobilya", cap: 75000, spent: 17100, day: 8, days: 31 },
  ];
}

export function capFor(slug: string): (BudgetCap & { projected: number; ratio: number; level: "ok" | "warn" | "over" }) | null {
  const c = budgetCaps().find((b) => b.slug === slug);
  if (!c) return null;
  const projected = Math.round((c.spent / c.day) * c.days);
  const ratio = projected / c.cap;
  return { ...c, projected, ratio, level: ratio > 1 ? "over" : ratio > 0.9 ? "warn" : "ok" };
}

// ---------------------------------------------------------------------------

export const PERMISSIONS = [
  { key: "ads.view", group: "Reklam", label: "Kampanyaları ve önerileri görür" },
  { key: "ads.change", group: "Reklam", label: "Bütçe ve durum değiştirir" },
  { key: "ads.publish", group: "Reklam", label: "Yeni kampanyayı yayına alır" },
  { key: "ads.cap", group: "Reklam", label: "Bütçe tavanını değiştirir" },
  { key: "seo.approve", group: "SEO", label: "Site değişikliğini onaylar" },
  { key: "social.publish", group: "Sosyal", label: "Gönderiyi yayınlar / planlar" },
  { key: "connections", group: "Bağlantı", label: "Hesap bağlar / kaldırır" },
  { key: "team", group: "Yönetim", label: "Rolleri ve kuralları düzenler" },
] as const;

export type PermissionKey = (typeof PERMISSIONS)[number]["key"];

export const ROLE_PRESETS: { key: string; label: string; perms: PermissionKey[] }[] = [
  { key: "yonetici", label: "Ajans yöneticisi", perms: PERMISSIONS.map((p) => p.key) },
  { key: "reklam", label: "Reklam uzmanı", perms: ["ads.view", "ads.change", "ads.publish", "connections"] },
  { key: "seo", label: "SEO uzmanı", perms: ["ads.view", "seo.approve", "connections"] },
  { key: "sosyal", label: "Sosyal medya uzmanı", perms: ["ads.view", "social.publish"] },
  { key: "stajyer", label: "Gözlemci", perms: ["ads.view"] },
];

export const TEAM_ROLES: { name: string; title: string; role: string; brands: string }[] = [
  { name: "Deniz Aksoy", title: "Stüdyo yürütücüsü", role: "yonetici", brands: "Tümü" },
  { name: "Ece Yılmaz", title: "Performans", role: "reklam", brands: "Örnek Moda, Nolimitra" },
  { name: "Kerem Usta", title: "SEO", role: "seo", brands: "Tümü" },
  { name: "Emre Tan", title: "Tasarım", role: "sosyal", brands: "Nolimitra, Örnek Kozmetik" },
  { name: "Selin Karaca", title: "Hesap yönetimi", role: "stajyer", brands: "Tümü" },
];

// ---------------------------------------------------------------------------

export type AlertRule = { key: string; label: string; detail: string; threshold?: string; channels: ("e-posta" | "slack" | "panel")[]; on: boolean; scope?: string[] };

export function alertRules(): AlertRule[] {
  return [
    { key: "roas", label: "ROAS düşüşü", detail: "Bir kampanyanın 3 günlük ROAS'ı önceki 14 güne göre düşerse", threshold: "%20", channels: ["slack", "panel"], on: true },
    { key: "cap", label: "Bütçe tavanına yaklaşma", detail: "Ay sonu tahmini harcama tavanın üstüne çıkarsa", threshold: "%90", channels: ["e-posta", "slack", "panel"], on: true },
    { key: "conn", label: "Kopan bağlantı", detail: "Bir hesabın erişimi biterse ya da süresi 7 gün içinde dolacaksa", channels: ["e-posta", "panel"], on: true },
    { key: "organic", label: "Organik trafik düşüşü", detail: "Haftalık organik tıklama önceki 4 haftanın ortalamasından düşerse", threshold: "%10", channels: ["panel"], on: true },
    { key: "approval", label: "Bekleyen onay", detail: "Bir onay bu süreden uzun beklerse", threshold: "48 saat", channels: ["slack", "panel"], on: true },
    { key: "spend", label: "Harcama sıçraması", detail: "Günlük harcama son 7 gün ortalamasının üstüne çıkarsa", threshold: "%50", channels: ["slack"], on: false },
  ];
}

export type AlertEvent = { id: string; at: string; level: "bad" | "warn" | "info"; slug: string; brand: string; title: string; detail: string; href: string; read: boolean };

export function alertFeed(): AlertEvent[] {
  return [
    { id: "a1", at: "bugün 09:10", level: "bad", slug: "ornek-moda", brand: "Örnek Moda", title: "Instagram bağlantısı koptu", detail: "Token süresi doldu; gönderiler planlanamıyor.", href: "/portfoy/ornek-moda", read: false },
    { id: "a2", at: "bugün 08:00", level: "warn", slug: "ornek-moda", brand: "Örnek Moda", title: "Marka bilinirliği · Reels: ROAS %38 düştü", detail: "3 günlük ROAS 0,8; kampanya şu an duraklatılmış.", href: "/reklam?marka=ornek-moda&platform=meta", read: false },
    { id: "a3", at: "dün 18:30", level: "warn", slug: "nolimitra", brand: "Nolimitra", title: "2 onay 48 saati geçti", detail: "Meta başlık önerisi ve bir sosyal gönderi bekliyor.", href: "/onaylar", read: false },
    { id: "a4", at: "dün 09:00", level: "info", slug: "nolimitra", brand: "Nolimitra", title: "WordPress bağlantısının süresi 5 gün içinde doluyor", detail: "Nolimitra Connector eklentisine geçince yenileme gerekmeyecek.", href: "/portfoy/nolimitra", read: true },
    { id: "a6", at: "dün 07:00", level: "warn", slug: "ornek-mobilya", brand: "Örnek Mobilya", title: "Organik tıklama %12 düştü", detail: "Haftalık organik tıklama önceki 4 haftanın ortalamasının altında.", href: "/portfoy/ornek-mobilya?bolum=seo", read: false },
    { id: "a7", at: "8 Ara", level: "info", slug: "ornek-kozmetik", brand: "Örnek Kozmetik", title: "Google Search Console erişimi 7 gün içinde bitiyor", detail: "Müşteriden yeniden yetki istenmeli.", href: "/portfoy/ornek-kozmetik", read: true },
    { id: "a5", at: "7 Ara", level: "info", slug: "ornek-mobilya", brand: "Örnek Mobilya", title: "Bütçe tavanı yükseltildi", detail: "₺60.000 → ₺75.000 (Selin Karaca).", href: "/gecmis", read: true },
  ];
}
