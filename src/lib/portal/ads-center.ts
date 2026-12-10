import { DATA_AS_OF, type Brand, type DayPoint } from "@/lib/portal/sample";

// Reklam merkezi örnek verisi. Faz 4'te kampanyalar Google Ads API ve Meta Marketing API'den okunur;
// bütçe, durum ve yeni kampanya değişiklikleri uzman onayıyla aynı API'lere yazılır.
// GA4 reklam açmaz: yalnızca ölçüm ve öneri kaynağıdır.

export type AdPlatform = "google" | "meta";
export type CenterTab = AdPlatform | "ga4";

export const AD_PLATFORM_LABEL: Record<CenterTab, string> = { google: "Google Ads", meta: "Meta Ads", ga4: "GA4" };

export type AdGroup = { name: string; status: "active" | "paused"; spend: number; conversions: number; ctr: number };

export type AdCampaign = {
  id: string;
  platform: AdPlatform;
  name: string;
  type: string;
  objective: string;
  status: "active" | "paused" | "draft";
  dailyBudget: number;
  bidStrategy: string;
  spend: number;
  revenue: number;
  clicks: number;
  impressions: number;
  conversions: number;
  audience: string;
  groups: AdGroup[];
  daily: DayPoint[];
};

export type AdSuggestionKind = "bütçe" | "durdur" | "teklif" | "hedefleme" | "kreatif" | "anahtar kelime";

export type AdProposal = {
  id: string;
  platform: AdPlatform;
  campaignId: string;
  kind: AdSuggestionKind;
  title: string;
  why: string;
  evidence: { label: string; value: string }[];
  impact: string;
  risk: "düşük" | "orta";
  confidence: number;
  /** Bütçe önerilerinde önerilen yeni günlük bütçe. */
  budgetTo?: number;
  /** Bütçedeki her ek liranın getirmesi beklenen dönüşüm oranı (azalan getiri). */
  marginalCpa?: number;
  /** Uzun gerekçe: AI'nın ne gördüğü, neden şimdi, alternatifler, riskler. */
  story?: { title: string; text: string }[];
};

const STORIES: Record<string, { title: string; text: string }[]> = {
  s1: [
    { title: "Ne gördük", text: "Sepeti terk edenlere giden kampanya son 14 günde her harcanan 1 liraya 6,1 lira gelir getirdi. Bu, hesabın ortalamasının (4,2) belirgin üstünde. Aynı dönemde bir kişi reklamı ortalama 2,3 kez gördü; 4'ün altındaki frekans, kitlenin reklamdan henüz bıkmadığını gösterir." },
    { title: "Sorun ne", text: "Günlük bütçe her gün 11:00 civarında bitiyor. Saatlik veriye göre siparişlerin %58'i 12:00-23:00 arasında geliyor. Yani en çok satış yapılan saatlerde reklam hiç görünmüyor; Meta bunu \"bütçe nedeniyle kaçan gösterim payı %34\" olarak raporluyor." },
    { title: "Neden şimdi", text: "Yılbaşı alışverişi 15 Aralık'tan itibaren hızlanıyor. Geçen yıl aynı dönemde sepet terk sayısı %41 arttı. Bütçe artışının öğrenme aşamasını tetiklememesi için değişikliği %33 ile sınırlı tuttuk (₺450 → ₺600); Meta %20-30 üstü artışlarda öğrenmeye yeniden girebiliyor." },
    { title: "Alternatifler", text: "Bütçeyi geniş kitle kampanyasından aktarmak da mümkün, ama o kampanya yeni müşteri getiriyor ve kesmek gelecek ayın yeniden pazarlama havuzunu küçültür. Gösterimi gün içine yaymak (dayparting) ise Meta'da yalnızca ömür boyu bütçede çalışıyor." },
    { title: "Riskler ve izleme", text: "Ek her lira, mevcut ortalamadan biraz daha pahalı dönüşüm getirir (azalan getiri). 7 gün boyunca ROAS 5'in, frekans 3'ün altında kalıyor mu izleyeceğiz. İkisinden biri aşılırsa bütçe otomatik olarak eski haline dönmesi için uyarı gelir." },
  ],
  s2: [
    { title: "Ne gördük", text: "\"Video 2 · kış kombin\" son 7 günde ₺3.120 harcadı ve 1 satış getirdi. Aynı reklam setindeki diğer iki reklam aynı sürede 9 ve 7 satış getirdi. Tıklama oranı %0,4; setin ortalaması %1,3." },
    { title: "Neden oluyor", text: "Videonun ilk 3 saniyesinde ürün görünmüyor; izleyenlerin %81'i ilk 3 saniyede geçiyor. Meta yine de bu reklama bütçe vermeye devam ediyor çünkü gösterim başı maliyeti ucuz; ama ucuz gösterim satışa dönmüyor." },
    { title: "Alternatifler", text: "Videonun ilk saniyelerini yeniden kurgulamak da bir seçenek; Stüdyo'da 2 dakikada yeni versiyon hazırlanabilir. Önerimiz önce durdurmak, yeni kurguyu ayrı bir test olarak eklemek." },
    { title: "Riskler ve izleme", text: "Risk düşük: durdurulan reklamın getirdiği tek satış diğer reklamlarla kolayca karşılanır. Durdurmanın ardından 3 gün setin sipariş başı maliyetini izleyeceğiz." },
  ],
  s3: [
    { title: "Ne gördük", text: "Geniş kitle kampanyasında 45 yaş ve üstü kullanıcılar harcamanın %22'sini alıyor ama satışların yalnızca %6'sını getiriyor. Bu grupta sipariş başı maliyet ₺1.460, 25-44 yaşta ₺310." },
    { title: "Neden önemli", text: "Meta'nın otomatik dağıtımı bu yaş grubunu ucuz gösterim nedeniyle seçiyor. Mağazanın ürün fiyat aralığı ve görsel dili 25-44'e hitap ediyor; GA4'te de 45+ ziyaretçilerin dönüşüm oranı %0,7 (ortalama %2,4)." },
    { title: "Riskler", text: "Orta risk: kitleyi daraltmak gösterim maliyetini %8-12 artırabilir ve 45+ hediye alışverişi yapanları kaçırabilir. Bu yüzden önce 7 günlük test olarak uygulamanızı öneriyoruz." },
  ],
  s4: [
    { title: "Ne gördük", text: "Instagram'daki \"kış kombin\" carousel'i organikte %4,1 kaydetme oranına ulaştı; hesabın ortalaması %1,2. Bu içerik hiç reklam olarak denenmedi." },
    { title: "Öneri", text: "Carousel'in ilk karesini değiştirerek 3 varyasyon üretip yeniden pazarlama setinde 7 günlük A/B testi yapmak. Kazanan varyasyon mevcut reklamların yerine geçer." },
    { title: "Maliyet", text: "Test bütçesi ₺1.500. Kazanan reklam %15 daha iyi tıklama oranı getirirse yeniden pazarlama kampanyasının sipariş başı maliyeti ~₺20 düşer." },
  ],
  s5: [
    { title: "Ne gördük", text: "Marka dışı arama kampanyasında gösterimlerin %38'i bütçe yüzünden değil, sıralama yüzünden kaçıyor. Hedef ROAS %400 ama gerçekleşen 4,6; yani sistem hedefi tutturmak için açık artırmalara çok temkinli giriyor." },
    { title: "Neden şimdi", text: "Aralık'ta rakiplerin teklifleri arttı (ortalama tıklama başı maliyet +%14). Hedef sabit kaldıkça kampanya giderek daha az açık artırmaya giriyor." },
    { title: "Riskler", text: "ROAS 3,8 civarına inebilir; bu yine kârlılık eşiğinin (2,8) üstünde. 14 gün sonra tekrar değerlendirip hedefi %375'e çekmeyi önereceğiz." },
  ],
  s6: [
    { title: "Ne gördük", text: "Arama terimleri raporunda 14 terim 30 günde ₺1.940 harcadı ve hiç dönüşüm getirmedi: \"ücretsiz\", \"ikinci el\", \"nasıl dikilir\", \"kalıp\" gibi. Bu aramalar satın alma niyeti taşımıyor." },
    { title: "Öneri", text: "Hepsini kampanya düzeyinde tam eşleme negatif olarak eklemek. Liste ekte; istediğiniz terimi çıkarabilirsiniz." },
    { title: "Riskler", text: "Çok düşük: bu terimlerin hiçbiri son 90 günde dönüşüm getirmedi." },
  ],
  s7: [
    { title: "Ne gördük", text: "Performance Max kampanyası 30 günde 4,5 ROAS ile çalışıyor ve 9 gündür \"bütçe kısıtlı\" uyarısı veriyor. Google'ın tahmini, bütçe ₺1.000 olursa günde ~2 ek satış." },
    { title: "Neden şimdi", text: "Alışveriş reklamlarında yılbaşı talebi 15 Aralık'tan sonra zirve yapıyor; geçen yıl bu dönemde dönüşümler %52 arttı." },
    { title: "Riskler ve izleme", text: "Bütçe tavanına dikkat: bu artış ay sonu tahminini yükseltir. 7 gün boyunca ROAS'ın 4'ün üstünde kalmasını izleyeceğiz." },
  ],
};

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

function daily(id: string, budget: number, paused: boolean): DayPoint[] {
  const r = rng(seedOf(id));
  const out: DayPoint[] = [];
  const end = Date.parse(`${DATA_AS_OF}T00:00:00Z`);
  for (let i = 29; i >= 0; i--) {
    const date = new Date(end - i * 864e5).toISOString().slice(0, 10);
    const off = paused && i < 9;
    out.push({ date, value: off ? 0 : Math.round(budget * (0.82 + r() * 0.2)) });
  }
  return out;
}

type Seed = Omit<AdCampaign, "daily" | "spend"> & { spendRatio?: number };

const SEEDS: Seed[] = [
  {
    id: "m1", platform: "meta", name: "Yeniden pazarlama · sepet", type: "Satış", objective: "Satın alma", status: "active", dailyBudget: 450,
    bidStrategy: "En düşük maliyet", revenue: 82300, clicks: 3120, impressions: 148000, conversions: 81, audience: "Son 30 gün sepete ekleyen, satın almayan",
    groups: [
      { name: "Sepet 7 gün", status: "active", spend: 6100, conversions: 39, ctr: 2.6 },
      { name: "Sepet 8-30 gün", status: "active", spend: 7400, conversions: 42, ctr: 1.8 },
    ],
  },
  {
    id: "m2", platform: "meta", name: "Geniş kitle · Kış koleksiyonu", type: "Satış", objective: "Satın alma", status: "active", dailyBudget: 900,
    bidStrategy: "En yüksek hacim", revenue: 88700, clicks: 5240, impressions: 412000, conversions: 63, audience: "TR, 25-44, ilgi alanı: moda, ev",
    groups: [
      { name: "Video 1 · ürün yakın çekim", status: "active", spend: 11200, conversions: 34, ctr: 1.5 },
      { name: "Video 2 · kış kombin", status: "active", spend: 3120, conversions: 1, ctr: 0.4 },
      { name: "Carousel · 6 ürün", status: "active", spend: 12600, conversions: 28, ctr: 1.3 },
    ],
  },
  {
    id: "m3", platform: "meta", name: "Advantage+ alışveriş", type: "Satış", objective: "Satın alma", status: "active", dailyBudget: 500,
    bidStrategy: "Advantage+ (otomatik)", revenue: 61900, clicks: 2210, impressions: 183000, conversions: 44, audience: "Advantage+ (Meta belirler)",
    groups: [{ name: "Katalog · tüm ürünler", status: "active", spend: 14200, conversions: 44, ctr: 1.2 }],
  },
  {
    id: "m4", platform: "meta", name: "Marka bilinirliği · Reels", type: "Bilinirlik", objective: "Erişim", status: "paused", dailyBudget: 300,
    bidStrategy: "Erişim", revenue: 4300, clicks: 1410, impressions: 296000, conversions: 3, audience: "TR, 18-34",
    groups: [{ name: "Reels · ajans hayatı", status: "paused", spend: 6100, conversions: 3, ctr: 0.5 }],
  },
  {
    id: "g1", platform: "google", name: "Arama · Marka", type: "Arama", objective: "Dönüşüm", status: "active", dailyBudget: 150,
    bidStrategy: "Hedef GBM", revenue: 48200, clicks: 1890, impressions: 6100, conversions: 52, audience: "Marka adı ve varyasyonları",
    groups: [{ name: "Marka · tam eşleme", status: "active", spend: 4100, conversions: 52, ctr: 31 }],
  },
  {
    id: "g2", platform: "google", name: "Arama · Marka dışı", type: "Arama", objective: "Dönüşüm", status: "active", dailyBudget: 650,
    bidStrategy: "Hedef ROAS %400", revenue: 71400, clicks: 4320, impressions: 96000, conversions: 47, audience: "Kategori ve ürün sorguları",
    groups: [
      { name: "Kış montu", status: "active", spend: 8200, conversions: 21, ctr: 4.8 },
      { name: "Triko", status: "active", spend: 6900, conversions: 17, ctr: 4.1 },
      { name: "Genel giyim", status: "active", spend: 4300, conversions: 9, ctr: 2.2 },
    ],
  },
  {
    id: "g3", platform: "google", name: "Performance Max · Katalog", type: "Performance Max", objective: "Satış", status: "active", dailyBudget: 800,
    bidStrategy: "Dönüşüm değerini artır", revenue: 104600, clicks: 6880, impressions: 402000, conversions: 71, audience: "Kitle sinyali: siteyi ziyaret edenler",
    groups: [{ name: "Öğe grubu · tüm ürünler", status: "active", spend: 23100, conversions: 71, ctr: 1.7 }],
  },
  {
    id: "g4", platform: "google", name: "YouTube · Kış tanıtım", type: "Video", objective: "Bilinirlik", status: "paused", dailyBudget: 250,
    bidStrategy: "Hedef BGBM", revenue: 2100, clicks: 640, impressions: 188000, conversions: 2, audience: "Moda ilgi alanı, 25-44",
    groups: [{ name: "15 sn bumper", status: "paused", spend: 5200, conversions: 2, ctr: 0.3 }],
  },
];

export function adCampaigns(brand: Brand, platform: AdPlatform): AdCampaign[] {
  return SEEDS.filter((c) => c.platform === platform).map((c) => {
    const d = daily(`${brand.slug}:${c.id}`, c.dailyBudget, c.status === "paused");
    return { ...c, daily: d, spend: d.reduce((t, p) => t + p.value, 0) };
  });
}

export function adProposals(brand: Brand, platform: AdPlatform): AdProposal[] {
  const all: AdProposal[] = [
    {
      id: "s1", platform: "meta", campaignId: "m1", kind: "bütçe",
      title: "Sepet kampanyasının bütçesini artır",
      why: "Son 14 günde ROAS 6,1 ve frekans 2,3, yani kitle henüz yorulmadı. Bütçe her gün 11:00 civarı bitiyor, öğleden sonraki talep kaçıyor.",
      evidence: [
        { label: "ROAS (14 gün)", value: "6,1" },
        { label: "Frekans", value: "2,3" },
        { label: "Bütçenin bittiği saat", value: "~11:00" },
        { label: "Kaçan gösterim payı (bütçe)", value: "%34" },
      ],
      impact: "Haftada ~9 ek sipariş, ROAS 5'in üstünde kalır.", risk: "düşük", confidence: 82, budgetTo: 600, marginalCpa: 260,
    },
    {
      id: "s2", platform: "meta", campaignId: "m2", kind: "durdur",
      title: "\"Video 2 · kış kombin\" reklamını durdur",
      why: "7 günde ₺3.120 harcadı, 1 satış getirdi. CTR %0,4, setin ortalamasının üçte biri.",
      evidence: [
        { label: "Harcama (7 gün)", value: "₺3.120" },
        { label: "Satış", value: "1" },
        { label: "CTR", value: "%0,4 (set ort. %1,3)" },
      ],
      impact: "Bütçe aynı setteki iki güçlü reklama kayar, sipariş başı maliyet ~%18 düşer.", risk: "düşük", confidence: 90,
    },
    {
      id: "s3", platform: "meta", campaignId: "m2", kind: "hedefleme",
      title: "Geniş kitlede 45+ yaşı hariç tut",
      why: "45+ yaş harcamanın %22'sini alıyor, satışların %6'sını getiriyor.",
      evidence: [
        { label: "45+ harcama payı", value: "%22" },
        { label: "45+ satış payı", value: "%6" },
      ],
      impact: "Aynı bütçeyle ~7 ek satış.", risk: "orta", confidence: 68,
    },
    {
      id: "s4", platform: "meta", campaignId: "m1", kind: "kreatif",
      title: "Stüdyo'daki en iyi carousel'den 3 reklam varyasyonu üret",
      why: "Organikte kaydetme oranı %4,1 olan carousel reklamda hiç denenmedi.",
      evidence: [{ label: "Organik kaydetme oranı", value: "%4,1" }],
      impact: "A/B testi: 7 gün, ₺1.500 test bütçesi.", risk: "düşük", confidence: 61,
    },
    {
      id: "s5", platform: "google", campaignId: "g2", kind: "teklif",
      title: "Marka dışı aramada hedef ROAS'ı %400'den %350'ye indir",
      why: "Gösterim payının %38'i bütçe yüzünden değil, sıralama yüzünden kaçıyor. Hedef çok sıkı.",
      evidence: [
        { label: "Kaybedilen gösterim payı (sıralama)", value: "%38" },
        { label: "Gerçekleşen ROAS", value: "4,6" },
      ],
      impact: "Tıklama +%15-20, ROAS 3,8 civarına iner.", risk: "orta", confidence: 72,
    },
    {
      id: "s6", platform: "google", campaignId: "g2", kind: "anahtar kelime",
      title: "14 boşa harcayan arama terimini negatif ekle",
      why: "\"ücretsiz\", \"ikinci el\", \"nasıl dikilir\" gibi terimler 30 günde ₺1.940 harcadı, dönüşüm yok.",
      evidence: [
        { label: "Boşa harcama (30 gün)", value: "₺1.940" },
        { label: "Terim sayısı", value: "14" },
      ],
      impact: "Aylık ~₺1.900 tasarruf.", risk: "düşük", confidence: 93,
    },
    {
      id: "s7", platform: "google", campaignId: "g3", kind: "bütçe",
      title: "Performance Max bütçesini artır",
      why: "ROAS 4,5, bütçe kısıtlı uyarısı 9 gündür açık.",
      evidence: [
        { label: "ROAS (30 gün)", value: "4,5" },
        { label: "\"Bütçe kısıtlı\" durumu", value: "9 gün" },
      ],
      impact: "Günde ~2 ek satış.", risk: "düşük", confidence: 77, budgetTo: 1000, marginalCpa: 380,
    },
  ];
  return all.filter((s) => s.platform === platform && brand.slug.length > 0).map((s) => ({ ...s, story: STORIES[s.id] }));
}

export type Ga4Data = {
  channels: { channel: string; sessions: number; conversions: number; revenue: number; change: number }[];
  pages: { path: string; sessions: number; conversionRate: number }[];
  insights: { title: string; detail: string; target: CenterTab }[];
};

export function ga4Overview(): Ga4Data {
  return {
    channels: [
      { channel: "Organik arama", sessions: 18400, conversions: 212, revenue: 286000, change: 14 },
      { channel: "Ücretli arama (Google Ads)", sessions: 9100, conversions: 171, revenue: 224000, change: 8 },
      { channel: "Ücretli sosyal (Meta)", sessions: 12800, conversions: 188, revenue: 237000, change: 11 },
      { channel: "Doğrudan", sessions: 7600, conversions: 96, revenue: 131000, change: -3 },
      { channel: "Organik sosyal", sessions: 3900, conversions: 22, revenue: 26000, change: 21 },
      { channel: "E-posta", sessions: 1800, conversions: 41, revenue: 58000, change: 5 },
    ],
    pages: [
      { path: "/kis-koleksiyonu/", sessions: 9200, conversionRate: 2.9 },
      { path: "/urun/kaz-tuyu-mont/", sessions: 4100, conversionRate: 4.4 },
      { path: "/kampanya/", sessions: 3800, conversionRate: 1.1 },
      { path: "/urun/yun-triko/", sessions: 2900, conversionRate: 3.6 },
    ],
    insights: [
      { title: "Meta trafiğinin mobil dönüşümü düşük", detail: "Meta'dan gelen mobil oturumların dönüşüm oranı %0,9, masaüstünün üçte biri. Açılış sayfası mobilde 4,2 sn'de yükleniyor.", target: "meta" },
      { title: "/kampanya/ sayfası reklam trafiğini kaçırıyor", detail: "Ücretli trafiğin %21'i bu sayfaya iniyor, dönüşüm oranı %1,1. Reklamları ürün sayfalarına yönlendirmek önerilir.", target: "google" },
      { title: "E-posta en verimli kanal", detail: "Oturum başı gelir ₺32, ortalamanın iki katı. Yeniden pazarlama kitlesine e-posta abonelerini eklemek önerilir.", target: "meta" },
    ],
  };
}
