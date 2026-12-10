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
  f1: [
    { title: "Ne gördük", text: "Kanepe sayfasını görüntüleyip satın almayanlara giden set 30 günde ₺5.200 harcadı ve 8 sipariş getirdi; ortalama sepet ₺8.600. Mobilyada karar süresi uzun: siparişlerin yarısı ilk ziyaretten 9 gün sonra geliyor." },
    { title: "Sorun ne", text: "Bütçe 16:00 civarı bitiyor. Siparişlerin %62'si 19:00-23:00 arasında veriliyor; yani en sıcak saatlerde reklam görünmüyor." },
    { title: "Riskler ve izleme", text: "Ek bütçe sıklığı artırır. 14 gün boyunca frekansın 4'ün altında, ROAS'ın 7'nin üstünde kalmasını izleyeceğiz." },
  ],
  f2: [
    { title: "Ne gördük", text: "\"Showroom turu\" Reels'i 30 günde ₺3.600 harcadı; izleyenlerin %0,5'i siteye geçti, hiç satış yok. Aynı setteki \"küçük salon fikirleri\" iki kat tıklama alıyor ve 2 satış getirdi." },
    { title: "Öneri", text: "Showroom videosunu durdurup bütçeyi diğer reklama bırakmak. Video, mağaza ziyareti hedefli ayrı bir yerel kampanyada daha anlamlı olabilir." },
  ],
  f3: [
    { title: "Ne gördük", text: "Katalogdaki ürünlerin %80'i beyaz fon görselle dönüyor. Oda içinde çekilmiş görseli olan 24 ürün %60 daha fazla tıklama alıyor." },
    { title: "Öneri", text: "Katalog feed'ine oda görsellerini ikinci görsel olarak eklemek ve Advantage+ kreatif seçeneğiyle 14 gün test etmek." },
  ],
  f4: [
    { title: "Ne gördük", text: "Arama terimleri raporunda 9 terim 30 günde ₺1.580 harcadı ve satış getirmedi: \"kanepe yıkama\", \"koltuk döşeme\", \"kiralık koltuk\", \"ikinci el koltuk\" gibi." },
    { title: "Riskler", text: "Çok düşük: bu terimlerin hiçbiri son 90 günde satış getirmedi." },
  ],
  f5: [
    { title: "Ne gördük", text: "\"Koltuk takımı\" grubu 30 günde ₺3.200 harcadı ve 1 satış getirdi. Bu sorgularda kullanıcılar çoğunlukla 7 parça takım arıyor; mağazada yalnızca 3 parça takım var." },
    { title: "Riskler", text: "Orta: gösterimler azalır. 14 gün sonra arama terimlerine bakıp grubu tamamen kapatmayı değerlendireceğiz." },
  ],
  f6: [
    { title: "Ne gördük", text: "Yemek odası alışveriş kampanyası 11 gündür \"bütçe kısıtlı\". ROAS 6,1; sepet ortalaması ₺8.900." },
    { title: "Riskler ve izleme", text: "Bütçe tavanına dikkat: artış ay sonu tahminini yükseltir. 7 gün boyunca ROAS'ın 5'in üstünde kalmasını izleyeceğiz." },
  ],
  n1: [
    { title: "Ne gördük", text: "\"Ücretsiz SEO ön analizi\" formu son 14 günde 41 başvuru getirdi; satış ekibinin notlarına göre 25'i bütçesi ve sitesi olan gerçek işletme. Form başı maliyet ₺193, hesabın hedefi ₺250." },
    { title: "Sorun ne", text: "Günlük bütçe 14:00 civarı bitiyor. Formların %55'i 18:00-23:00 arasında dolduruluyor; yani karar vericilerin en aktif olduğu saatlerde reklam görünmüyor." },
    { title: "Riskler ve izleme", text: "Ek bütçe biraz daha pahalı form getirir. 7 gün boyunca nitelikli form oranının %50'nin altına düşüp düşmediğini izleyeceğiz." },
  ],
  n2: [
    { title: "Ne gördük", text: "\"Reklam hesabı denetimi\" formu 10 günde ₺2.400 harcadı ve 3 başvuru getirdi. Üçü de bütçesi olmayan bireysel başvuru; satış ekibi hiçbirini görüşmeye almadı." },
    { title: "Öneri", text: "Reklamı durdurup bütçeyi aynı setteki SEO ön analizi formuna bırakmak. Denetim teklifini ileride ayrı bir açılış sayfasıyla yeniden test edebiliriz." },
    { title: "Riskler", text: "Düşük: durdurulan reklam nitelikli talep getirmiyor." },
  ],
  n3: [
    { title: "Ne gördük", text: "Yeniden pazarlama kitlesindeki her 4 kişiden biri sitede yalnızca /kariyer/ sayfasını gezmiş. Bu gruptan son 60 günde hiç teklif isteği gelmedi." },
    { title: "Öneri", text: "Kariyer sayfası ziyaretçilerini hariç tutan bir özel kitle ekleyip reklamları yalnızca hizmet ve vaka sayfalarını gezenlere göstermek." },
  ],
  n4: [
    { title: "Ne gördük", text: "Organikte en çok kaydedilen içerik \"SEO'da 3 hızlı kazanım\" carousel'i. Vaka çalışması reklamları şu an yalnızca metin ağırlıklı görsellerle dönüyor." },
    { title: "Öneri", text: "Carousel'in ilk karesine gerçek bir müşteri sonucunu (organik tıklama +%48) koyarak 3 varyasyon üretip 7 günlük test yapmak." },
  ],
  n5: [
    { title: "Ne gördük", text: "Arama terimleri raporunda 11 terim 30 günde ₺1.320 harcadı ve hiç form getirmedi: \"seo nedir\", \"seo dersi\", \"seo kursu\", \"ücretsiz seo aracı\" gibi. Bu aramalar hizmet değil bilgi arıyor." },
    { title: "Riskler", text: "Çok düşük: bu terimlerin hiçbiri son 90 günde form getirmedi. Bilgi amaçlı aramaları blog içerikleriyle organikte karşılamaya devam ediyoruz." },
  ],
  n6: [
    { title: "Ne gördük", text: "\"seo ajansı\" ve \"seo danışmanlığı\" aramalarında gösterimlerin %41'i sıralama yüzünden kaçıyor. Rakip ajanslar Aralık'ta tekliflerini ortalama %18 artırdı." },
    { title: "Neden kârlı", text: "Bir SEO sözleşmesinin yıllık değeri ortalama ₺45.000, formların %20'si sözleşmeye dönüyor. Form maliyetinin ₺280'e çıkması bu hesapta çok küçük bir fark." },
    { title: "Riskler", text: "Orta: ay sonu harcaması ~₺1.800 artar. 14 gün sonra nitelikli form oranına bakıp hedefi yeniden değerlendireceğiz." },
  ],
  n7: [
    { title: "Ne gördük", text: "Google Ads yönetimi kampanyası 6 gündür \"bütçe kısıtlı\". Form başı maliyet ₺245, hedef ₺300." },
    { title: "Riskler ve izleme", text: "Bütçe tavanına dikkat: artış ay sonu tahminini yükseltir. 7 gün boyunca form başı maliyetin ₺300'ün altında kalmasını izleyeceğiz." },
  ],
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

// E-ticaret markaları (Örnek Moda ve benzerleri): satış amaçlı kampanyalar.
const ECOM_SEEDS: Seed[] = [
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
    groups: [{ name: "Reels · kış stil önerileri", status: "paused", spend: 6100, conversions: 3, ctr: 0.5 }],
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


// Örnek Mobilya: yüksek sepet tutarlı, uzun karar süreli e-ticaret. Ürünler kanepe, yemek masası, yatak odası.
const FURNITURE_SEEDS: Seed[] = [
  {
    id: "m1", platform: "meta", name: "Katalog · Advantage+ mobilya", type: "Satış", objective: "Satın alma", status: "active", dailyBudget: 700,
    bidStrategy: "Advantage+ (otomatik)", revenue: 186000, clicks: 3480, impressions: 264000, conversions: 21, audience: "Advantage+ (Meta belirler)",
    groups: [{ name: "Katalog · tüm ürünler", status: "active", spend: 19800, conversions: 21, ctr: 1.3 }],
  },
  {
    id: "m2", platform: "meta", name: "Yeniden pazarlama · ürün görüntüleyenler", type: "Satış", objective: "Satın alma", status: "active", dailyBudget: 350,
    bidStrategy: "En düşük maliyet", revenue: 112000, clicks: 1650, impressions: 72000, conversions: 13, audience: "Son 60 gün ürün sayfası görüntüleyen, satın almayan",
    groups: [
      { name: "Kanepe görüntüleyenler", status: "active", spend: 5200, conversions: 8, ctr: 2.4 },
      { name: "Yemek odası görüntüleyenler", status: "active", spend: 4900, conversions: 5, ctr: 1.9 },
    ],
  },
  {
    id: "m3", platform: "meta", name: "İlham · Reels salon dekorasyonu", type: "Trafik", objective: "Bağlantı tıklaması", status: "active", dailyBudget: 250,
    bidStrategy: "En yüksek hacim", revenue: 14000, clicks: 4120, impressions: 318000, conversions: 2, audience: "TR, 27-50, ilgi alanı: ev dekorasyonu, iç mimari",
    groups: [
      { name: "Reels · küçük salon fikirleri", status: "active", spend: 3900, conversions: 2, ctr: 1.1 },
      { name: "Reels · showroom turu", status: "active", spend: 3600, conversions: 0, ctr: 0.5 },
    ],
  },
  {
    id: "g1", platform: "google", name: "Arama · Marka", type: "Arama", objective: "Dönüşüm", status: "active", dailyBudget: 120,
    bidStrategy: "Hedef GBM", revenue: 64000, clicks: 980, impressions: 3900, conversions: 9, audience: "Marka adı ve varyasyonları",
    groups: [{ name: "Marka · tam eşleme", status: "active", spend: 3300, conversions: 9, ctr: 27 }],
  },
  {
    id: "g2", platform: "google", name: "Arama · Kanepe ve koltuk", type: "Arama", objective: "Dönüşüm", status: "active", dailyBudget: 550,
    bidStrategy: "Hedef ROAS %500", revenue: 98000, clicks: 2310, impressions: 61000, conversions: 11, audience: "\"köşe koltuk\", \"üçlü kanepe\", \"koltuk takımı\" sorguları",
    groups: [
      { name: "Köşe koltuk", status: "active", spend: 7400, conversions: 6, ctr: 4.1 },
      { name: "Üçlü kanepe", status: "active", spend: 5100, conversions: 4, ctr: 3.6 },
      { name: "Koltuk takımı", status: "active", spend: 3200, conversions: 1, ctr: 2.0 },
    ],
  },
  {
    id: "g3", platform: "google", name: "Alışveriş · Yemek odası", type: "Alışveriş", objective: "Satış", status: "active", dailyBudget: 400,
    bidStrategy: "Dönüşüm değerini artır", revenue: 71000, clicks: 2890, impressions: 142000, conversions: 8, audience: "Ürün feed'i: masa, sandalye, konsol",
    groups: [{ name: "Ürün grubu · yemek odası", status: "active", spend: 11600, conversions: 8, ctr: 2.0 }],
  },
];

// Nolimitra bir dijital ajans: kampanyalar satış değil potansiyel müşteri (form, teklif isteği) toplar.
// "revenue" bu markalarda gelen taleplerin tahmini sözleşme değeridir.
const LEAD_SEEDS: Seed[] = [
  {
    id: "m1", platform: "meta", name: "Ajans tanıtım · potansiyel müşteri formu", type: "Potansiyel müşteri", objective: "Form doldurma", status: "active", dailyBudget: 400,
    bidStrategy: "En düşük maliyet", revenue: 58000, clicks: 2140, impressions: 121000, conversions: 46, audience: "TR, 28-55, işletme sahibi ve pazarlama yöneticisi",
    groups: [
      { name: "Form · ücretsiz SEO ön analizi", status: "active", spend: 7900, conversions: 41, ctr: 1.9 },
      { name: "Form · reklam hesabı denetimi", status: "active", spend: 2400, conversions: 3, ctr: 0.6 },
    ],
  },
  {
    id: "m2", platform: "meta", name: "Yeniden pazarlama · site ziyaretçileri", type: "Potansiyel müşteri", objective: "Teklif isteği", status: "active", dailyBudget: 200,
    bidStrategy: "Dönüşüm başı maliyet hedefi", revenue: 24000, clicks: 860, impressions: 38000, conversions: 14, audience: "Son 60 gün nolimitra.com ziyaretçileri",
    groups: [
      { name: "Carousel · vaka çalışmaları", status: "active", spend: 3100, conversions: 9, ctr: 2.2 },
      { name: "Video · müşteri yorumu", status: "active", spend: 2600, conversions: 5, ctr: 1.4 },
    ],
  },
  {
    id: "m4", platform: "meta", name: "Bilinirlik · Reels ajans hayatı", type: "Bilinirlik", objective: "Erişim", status: "paused", dailyBudget: 150,
    bidStrategy: "Erişim", revenue: 0, clicks: 610, impressions: 142000, conversions: 0, audience: "TR, 22-40, pazarlama ilgi alanı",
    groups: [{ name: "Reels · ekip ve süreç", status: "paused", spend: 2900, conversions: 0, ctr: 0.4 }],
  },
  {
    id: "g1", platform: "google", name: "Arama · SEO hizmeti", type: "Arama", objective: "Potansiyel müşteri", status: "active", dailyBudget: 350,
    bidStrategy: "Hedef EBM ₺240", revenue: 64000, clicks: 1180, impressions: 21400, conversions: 38, audience: "\"seo ajansı\", \"seo danışmanlığı\", \"teknik seo\" sorguları",
    groups: [
      { name: "SEO ajansı", status: "active", spend: 5200, conversions: 19, ctr: 6.1 },
      { name: "SEO danışmanlığı", status: "active", spend: 3600, conversions: 13, ctr: 5.4 },
      { name: "Teknik SEO", status: "active", spend: 1700, conversions: 6, ctr: 4.2 },
    ],
  },
  {
    id: "g2", platform: "google", name: "Arama · Marka", type: "Arama", objective: "Potansiyel müşteri", status: "active", dailyBudget: 60,
    bidStrategy: "Tıklamaları artır", revenue: 21000, clicks: 520, impressions: 1600, conversions: 12, audience: "\"nolimitra\" ve varyasyonları",
    groups: [{ name: "Marka · tam eşleme", status: "active", spend: 1700, conversions: 12, ctr: 33 }],
  },
  {
    id: "g3", platform: "google", name: "Arama · Google Ads yönetimi", type: "Arama", objective: "Potansiyel müşteri", status: "active", dailyBudget: 250,
    bidStrategy: "Dönüşümleri artır", revenue: 36000, clicks: 690, impressions: 14800, conversions: 17, audience: "\"google ads ajansı\", \"reklam yönetimi\" sorguları",
    groups: [
      { name: "Google Ads ajansı", status: "active", spend: 4300, conversions: 11, ctr: 4.9 },
      { name: "Reklam yönetimi", status: "active", spend: 2900, conversions: 6, ctr: 3.6 },
    ],
  },
];

/** Potansiyel müşteri toplayan (hizmet) markaları; geri kalanı e-ticaret örneğini kullanır. */
const LEAD_BRANDS = new Set(["nolimitra"]);

export function isLeadBrand(brand: Brand): boolean {
  return LEAD_BRANDS.has(brand.slug);
}

function isFurniture(brand: Brand): boolean {
  return brand.slug === "ornek-mobilya";
}

export function adCampaigns(brand: Brand, platform: AdPlatform): AdCampaign[] {
  return (isLeadBrand(brand) ? LEAD_SEEDS : isFurniture(brand) ? FURNITURE_SEEDS : ECOM_SEEDS).filter((c) => c.platform === platform).map((c) => {
    const d = daily(`${brand.slug}:${c.id}`, c.dailyBudget, c.status === "paused");
    return { ...c, daily: d, spend: d.reduce((t, p) => t + p.value, 0) };
  });
}

export function adProposals(brand: Brand, platform: AdPlatform): AdProposal[] {
  const all = isLeadBrand(brand) ? LEAD_PROPOSALS : isFurniture(brand) ? FURNITURE_PROPOSALS : ECOM_PROPOSALS;
  return all.filter((s) => s.platform === platform).map((s) => ({ ...s, story: STORIES[s.id] }));
}

const ECOM_PROPOSALS: AdProposal[] = [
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

const FURNITURE_PROPOSALS: AdProposal[] = [
  {
    id: "f1", platform: "meta", campaignId: "m2", kind: "bütçe",
    title: "Kanepe yeniden pazarlamasının bütçesini artır",
    why: "Kanepe görüntüleyenlere giden set 30 günde ROAS 8,9 ile çalışıyor. Bütçe 16:00 civarı bitiyor; akşam saatleri en yüksek sepet saatleri.",
    evidence: [
      { label: "ROAS (30 gün)", value: "8,9" },
      { label: "Ortalama sepet", value: "₺8.600" },
      { label: "Bütçenin bittiği saat", value: "~16:00" },
    ],
    impact: "Ayda ~4 ek sipariş, ROAS 7'nin üstünde kalır.", risk: "düşük", confidence: 80, budgetTo: 460, marginalCpa: 980,
  },
  {
    id: "f2", platform: "meta", campaignId: "m3", kind: "durdur",
    title: "\"Reels · showroom turu\" reklamını durdur",
    why: "30 günde ₺3.600 harcadı, ürün sayfasına geçiş oranı %0,5 ve hiç satış yok.",
    evidence: [
      { label: "Harcama (30 gün)", value: "₺3.600" },
      { label: "Satış", value: "0" },
      { label: "CTR", value: "%0,5 (set ort. %1,1)" },
    ],
    impact: "Bütçe \"küçük salon fikirleri\" reklamına kayar, tıklama başı maliyet ~%30 düşer.", risk: "düşük", confidence: 86,
  },
  {
    id: "f3", platform: "meta", campaignId: "m1", kind: "kreatif",
    title: "Katalog reklamlarına \"evinizde görün\" oda görselleri ekle",
    why: "Beyaz fonlu ürün görselleri katalogda %1,3 tıklama alıyor; oda içinde çekilmiş görselli ürünler %2,1.",
    evidence: [
      { label: "Beyaz fon CTR", value: "%1,3" },
      { label: "Oda görseli CTR", value: "%2,1" },
    ],
    impact: "A/B testi: 14 gün, mevcut bütçe içinde.", risk: "düşük", confidence: 66,
  },
  {
    id: "f4", platform: "google", campaignId: "g2", kind: "anahtar kelime",
    title: "Kanepe aramasında 9 bilgi ve kiralama terimini negatif ekle",
    why: "\"kanepe yıkama\", \"koltuk döşeme\", \"kiralık koltuk\" gibi terimler 30 günde ₺1.580 harcadı, satış getirmedi.",
    evidence: [
      { label: "Boşa harcama (30 gün)", value: "₺1.580" },
      { label: "Terim sayısı", value: "9" },
    ],
    impact: "Aylık ~₺1.550 tasarruf.", risk: "düşük", confidence: 91,
  },
  {
    id: "f5", platform: "google", campaignId: "g2", kind: "teklif",
    title: "\"Koltuk takımı\" grubunda teklifleri %20 düşür",
    why: "Grup 30 günde ₺3.200 harcayıp 1 satış getirdi; ROAS 2,4, kârlılık eşiği 3,5.",
    evidence: [
      { label: "ROAS (30 gün)", value: "2,4" },
      { label: "Kârlılık eşiği", value: "3,5" },
    ],
    impact: "Harcama ~₺650 azalır, kaybedilen satış beklenmiyor.", risk: "orta", confidence: 69,
  },
  {
    id: "f6", platform: "google", campaignId: "g3", kind: "bütçe",
    title: "Yemek odası alışveriş kampanyasının bütçesini artır",
    why: "\"Bütçe kısıtlı\" uyarısı 11 gündür açık; ROAS 6,1.",
    evidence: [
      { label: "ROAS (30 gün)", value: "6,1" },
      { label: "\"Bütçe kısıtlı\" durumu", value: "11 gün" },
    ],
    impact: "Ayda ~3 ek sipariş.", risk: "düşük", confidence: 75, budgetTo: 520, marginalCpa: 1700,
  },
];

const LEAD_PROPOSALS: AdProposal[] = [
  {
    id: "n1", platform: "meta", campaignId: "m1", kind: "bütçe",
    title: "SEO ön analizi formunun bütçesini artır",
    why: "Form başı maliyet ₺193 ve gelen formların %62'si nitelikli. Bütçe her gün 14:00 civarı bitiyor; karar vericiler formu en çok akşam dolduruyor.",
    evidence: [
      { label: "Form başı maliyet (14 gün)", value: "₺193" },
      { label: "Nitelikli form oranı", value: "%62" },
      { label: "Bütçenin bittiği saat", value: "~14:00" },
    ],
    impact: "Haftada ~6 ek form, form başı maliyet ₺230'un altında kalır.", risk: "düşük", confidence: 79, budgetTo: 520, marginalCpa: 230,
  },
  {
    id: "n2", platform: "meta", campaignId: "m1", kind: "durdur",
    title: "\"Form · reklam hesabı denetimi\" reklamını durdur",
    why: "10 günde ₺2.400 harcadı, 3 form getirdi; üçü de bütçesi olmayan bireysel başvuru.",
    evidence: [
      { label: "Harcama (10 gün)", value: "₺2.400" },
      { label: "Form", value: "3 (nitelikli 0)" },
      { label: "CTR", value: "%0,6 (set ort. %1,9)" },
    ],
    impact: "Bütçe SEO ön analizi formuna kayar, nitelikli form başı maliyet ~%15 düşer.", risk: "düşük", confidence: 88,
  },
  {
    id: "n3", platform: "meta", campaignId: "m2", kind: "hedefleme",
    title: "Yeniden pazarlamada kariyer sayfası ziyaretçilerini hariç tut",
    why: "Yeniden pazarlama kitlesinin %27'si yalnızca /kariyer/ sayfasını gezmiş; bu kişiler hizmet değil iş arıyor.",
    evidence: [
      { label: "Kariyer ziyaretçisi payı", value: "%27" },
      { label: "Bu gruptan gelen teklif isteği", value: "0" },
    ],
    impact: "Aynı bütçeyle ~4 ek teklif isteği.", risk: "düşük", confidence: 74,
  },
  {
    id: "n4", platform: "meta", campaignId: "m2", kind: "kreatif",
    title: "En çok kaydedilen SEO ipuçları carousel'inden vaka reklamı üret",
    why: "Instagram'daki \"SEO'da 3 hızlı kazanım\" carousel'i %3,8 kaydetme oranı aldı; reklamda hiç denenmedi.",
    evidence: [{ label: "Organik kaydetme oranı", value: "%3,8" }],
    impact: "A/B testi: 7 gün, ₺1.000 test bütçesi.", risk: "düşük", confidence: 63,
  },
  {
    id: "n5", platform: "google", campaignId: "g1", kind: "anahtar kelime",
    title: "SEO aramasında 11 bilgi amaçlı terimi negatif ekle",
    why: "\"seo nedir\", \"seo dersi\", \"seo kursu\" gibi terimler 30 günde ₺1.320 harcadı, form getirmedi.",
    evidence: [
      { label: "Boşa harcama (30 gün)", value: "₺1.320" },
      { label: "Terim sayısı", value: "11" },
    ],
    impact: "Aylık ~₺1.300 tasarruf.", risk: "düşük", confidence: 92,
  },
  {
    id: "n6", platform: "google", campaignId: "g1", kind: "teklif",
    title: "SEO hizmeti aramasında hedef EBM'yi ₺240'tan ₺280'e çıkar",
    why: "Gösterim payının %41'i sıralama yüzünden kaçıyor. Bir SEO sözleşmesinin ortalama değeri ₺45.000; ₺280 form maliyeti hâlâ çok kârlı.",
    evidence: [
      { label: "Kaybedilen gösterim payı (sıralama)", value: "%41" },
      { label: "Gerçekleşen EBM", value: "₺276" },
    ],
    impact: "Ayda ~8 ek form.", risk: "orta", confidence: 70,
  },
  {
    id: "n7", platform: "google", campaignId: "g3", kind: "bütçe",
    title: "Google Ads yönetimi kampanyasının bütçesini artır",
    why: "\"Bütçe kısıtlı\" uyarısı 6 gündür açık; form başı maliyet ₺245 ile hedefin altında.",
    evidence: [
      { label: "Form başı maliyet (30 gün)", value: "₺245" },
      { label: "\"Bütçe kısıtlı\" durumu", value: "6 gün" },
    ],
    impact: "Haftada ~2 ek form.", risk: "düşük", confidence: 76, budgetTo: 320, marginalCpa: 290,
  },
];

export type Ga4Data = {
  channels: { channel: string; sessions: number; conversions: number; revenue: number; change: number }[];
  pages: { path: string; sessions: number; conversionRate: number }[];
  insights: { title: string; detail: string; target: CenterTab }[];
};

export function ga4Overview(brand: Brand): Ga4Data {
  if (isFurniture(brand)) {
    return {
      channels: [
        { channel: "Organik arama", sessions: 9800, conversions: 31, revenue: 262000, change: 9 },
        { channel: "Ücretli arama (Google Ads)", sessions: 6100, conversions: 28, revenue: 233000, change: 6 },
        { channel: "Ücretli sosyal (Meta)", sessions: 8900, conversions: 36, revenue: 312000, change: 14 },
        { channel: "Doğrudan", sessions: 4300, conversions: 22, revenue: 198000, change: 2 },
        { channel: "Organik sosyal", sessions: 2600, conversions: 4, revenue: 31000, change: 19 },
        { channel: "E-posta", sessions: 900, conversions: 6, revenue: 52000, change: 3 },
      ],
      pages: [
        { path: "/kanepeler/kose-koltuk/", sessions: 5400, conversionRate: 0.6 },
        { path: "/yemek-odasi/", sessions: 3700, conversionRate: 0.5 },
        { path: "/urun/oslo-uclu-kanepe/", sessions: 2100, conversionRate: 1.4 },
        { path: "/kampanya/", sessions: 2800, conversionRate: 0.2 },
      ],
      insights: [
        { title: "Mobilde sepetten ödemeye geçiş düşük", detail: "Meta'dan gelen mobil ziyaretçilerin %71'i sepete ekledikten sonra teslimat ücreti adımında çıkıyor. Ücreti ürün sayfasında göstermek önerilir.", target: "meta" },
        { title: "/kampanya/ sayfası trafiği satışa dönmüyor", detail: "Ücretli trafiğin %14'ü bu sayfaya iniyor, dönüşüm oranı %0,2. Reklamları doğrudan kategori sayfalarına yönlendirmek önerilir.", target: "google" },
        { title: "Satışların yarısı 7 günden uzun sürüyor", detail: "İlk ziyaretten siparişe ortalama 9 gün geçiyor. Yeniden pazarlama penceresini 30 günden 60 güne çıkarmak önerilir.", target: "meta" },
      ],
    };
  }
  if (isLeadBrand(brand)) {
    return {
      channels: [
        { channel: "Organik arama", sessions: 6200, conversions: 58, revenue: 0, change: 18 },
        { channel: "Ücretli arama (Google Ads)", sessions: 2900, conversions: 67, revenue: 0, change: 9 },
        { channel: "Ücretli sosyal (Meta)", sessions: 3400, conversions: 60, revenue: 0, change: 12 },
        { channel: "Doğrudan", sessions: 2100, conversions: 19, revenue: 0, change: -4 },
        { channel: "Organik sosyal", sessions: 1300, conversions: 7, revenue: 0, change: 24 },
        { channel: "Yönlendirme", sessions: 640, conversions: 9, revenue: 0, change: 6 },
      ],
      pages: [
        { path: "/ucretsiz-seo-analizi/", sessions: 3100, conversionRate: 5.8 },
        { path: "/hizmetler/seo/", sessions: 2600, conversionRate: 2.4 },
        { path: "/hizmetler/performans-pazarlama/", sessions: 1700, conversionRate: 1.9 },
        { path: "/blog/seo-nedir/", sessions: 4200, conversionRate: 0.3 },
      ],
      insights: [
        { title: "Meta trafiğinin mobil form oranı düşük", detail: "Meta'dan gelen mobil oturumların form doldurma oranı %1,2, masaüstünün yarısı. Form mobilde 9 alan istiyor; 5'e indirmek önerilir.", target: "meta" },
        { title: "Blog trafiği forma dönmüyor", detail: "/blog/seo-nedir/ en çok trafik alan sayfa ama form oranı %0,3. Yazı içine ön analiz formu koymak ve bilgi amaçlı aramaları reklamdan çıkarmak önerilir.", target: "google" },
        { title: "Ön analiz sayfası en verimli açılış sayfası", detail: "/ucretsiz-seo-analizi/ form oranı %5,8, hizmet sayfalarının iki katından fazla. Arama reklamlarını bu sayfaya yönlendirmek önerilir.", target: "google" },
      ],
    };
  }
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

// ---------------------------------------------------------------------------
// Yeni kampanya sihirbazının markaya göre taslağı.

export type WizardProfile = {
  name: string;
  objective: string;
  url: string;
  budget: number;
  ages: string;
  location: string;
  audience: string;
  exclude: string;
  headline: string;
  text: string;
  /** Sohbetteki gerekçeler. */
  budgetNote: string;
  audienceNote: string;
  creativeNote: string;
};

export function wizardProfile(brand: Brand, platform: AdPlatform): WizardProfile {
  const site = brand.website.replace(/\/$/, "");
  if (isFurniture(brand)) {
    return {
      name: `${brand.name} · Yılbaşı kanepe indirimi`,
      objective: "Satış",
      url: `${site}/kanepeler/`,
      budget: 500,
      ages: "27-55",
      location: "Türkiye · teslimat yapılan 12 il",
      audience: platform === "google" ? "köşe koltuk, üçlü kanepe, kanepe modelleri, yataklı kanepe" : "Son 60 gün ürün görüntüleyenler + ev dekorasyonu ilgi alanı",
      exclude: platform === "google" ? "kanepe yıkama, koltuk döşeme, kiralık, ikinci el, tamir" : "Son 90 günde satın alanlar",
      headline: "Yılbaşına Özel Kanepelerde %15 İndirim",
      text: "Ücretsiz teslimat ve kurulum, 12 taksit. Kumaş örneklerini evinize gönderelim.",
      budgetNote: "Mobilyada sipariş sayısı az, sepet yüksek: sipariş başı ~₺950. Günlük ₺500 ile ayda ~15 sipariş bekliyorum; ilk 14 gün hedef ROAS koymadan başlayalım.",
      audienceNote: "Siparişlerin %74'ü 27-55 yaştan geliyor ve teslimat yalnızca 12 ilde. Hedeflemeyi bu illerle sınırlayıp son 90 günde satın alanları hariç tutmayı öneriyorum.",
      creativeNote: "Kreatif olarak oda içinde çekilmiş kanepe görsellerini öneririm; beyaz fonlu görsellerden %60 daha fazla tıklama alıyor.",
    };
  }
  if (isLeadBrand(brand)) {
    return {
      name: `${brand.name} · Ücretsiz SEO ön analizi`,
      objective: "Potansiyel müşteri",
      url: `${site}/ucretsiz-seo-analizi/`,
      budget: 400,
      ages: "28-55",
      location: "Türkiye · İstanbul, Ankara, İzmir +%20",
      audience: platform === "google" ? "seo ajansı, seo danışmanlığı, seo hizmeti, teknik seo" : "İşletme sahipleri, pazarlama yöneticileri + site ziyaretçilerine benzer kitle %1",
      exclude: platform === "google" ? "seo nedir, seo dersi, seo kursu, ücretsiz seo aracı, staj" : "Son 90 günde form dolduranlar, /kariyer/ ziyaretçileri",
      headline: "Sitenizin SEO Ön Analizi Ücretsiz",
      text: "Uzman ekibimiz sitenizi inceler, 48 saat içinde öncelikli 10 iyileştirmeyi raporlar.",
      budgetNote: "Hesapta form başı maliyet ₺190-250 arasında. Haftada ~15 form için günlük ₺400 öneriyorum; ilk 7 gün dönüşüm başı maliyet hedefi koymadan başlayalım.",
      audienceNote: "Nitelikli formların %68'i 28-55 yaştan ve %61'i İstanbul, Ankara, İzmir'den geliyor. Son 90 günde form dolduranları ve kariyer sayfası ziyaretçilerini hariç tutmayı öneriyorum.",
      creativeNote: "Kreatif olarak Stüdyo'daki \"SEO'da 3 hızlı kazanım\" carousel'ini öneririm; organikte en çok kaydedilen içerik.",
    };
  }
  return {
    name: `${brand.name} · Yılbaşı satış`,
    objective: "Satış",
    url: `${site}/${brand.slug === "ornek-moda" ? "kis-koleksiyonu" : "kampanya"}/`,
    budget: 600,
    ages: "25-44",
    location: "Türkiye · İstanbul, Ankara, İzmir +%20",
    audience: platform === "google" ? "kış montu, yün triko, kaban, yılbaşı hediye" : "Siteyi ziyaret edenler + benzer kitle %1",
    exclude: platform === "google" ? "ücretsiz, ikinci el, nasıl yapılır, dikiş, kalıp" : "Son 30 günde satın alanlar",
    headline: "Kışa Hazır: Yılbaşına Özel %20 İndirim",
    text: "Yeni sezon ürünler 24 saatte kargoda. Yılbaşına kadar %20 indirim.",
    budgetNote: "Öğrenme aşamasını geçmek için haftada ~50 dönüşüm gerekiyor. Dönüşüm başı ~₺290 ile günlük ₺600 öneriyorum; daha azı öğrenmeyi uzatır. İlk 7 gün hedef ROAS koymadan hacim stratejisiyle başlayalım.",
    audienceNote: "Satışların %71'i 25-44 yaştan, %58'i İstanbul, Ankara ve İzmir'den geliyor. Bu üç şehre %20 teklif artışı ve son 30 günde satın alanları hariç tutmayı öneriyorum.",
    creativeNote: "Kreatif olarak Stüdyo'daki \"kış kombin\" carousel'ini öneririm; organikte en çok kaydedilen içerik.",
  };
}
