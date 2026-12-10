import type { Brand } from "@/lib/portal/sample";

// Marka panosu (Trello benzeri). Faz 1'de mevcut proje panolarına bağlanır: her kartın "müşteri görsün" bayrağı olur,
// müşteri portalında yalnızca bu kartlar ve ona sorulan sorular görünür.

export type BoardColumn = "yapilacak" | "yapiliyor" | "musteride" | "tamam";
export const BOARD_COLUMNS: { key: BoardColumn; label: string; client: string }[] = [
  { key: "yapilacak", label: "Yapılacak", client: "Sırada" },
  { key: "yapiliyor", label: "Yapılıyor", client: "Üzerinde çalışıyoruz" },
  { key: "musteride", label: "Müşteride", client: "Sizden bekleniyor" },
  { key: "tamam", label: "Tamamlandı", client: "Tamamlandı" },
];

export type BoardCard = {
  id: string;
  title: string;
  service: "SEO" | "Sosyal" | "Reklam" | "Genel";
  column: BoardColumn;
  assignee: string;
  due?: string;
  clientVisible: boolean;
  checklist?: [number, number];
  question?: { text: string; from: string; at: string };
  updates: { who: string; at: string; text: string }[];
};

export function brandBoard(brand: Brand): BoardCard[] {
  const site = brand.website.replace("https://", "");
  const all: BoardCard[] = [
    {
      id: "k1", title: "Yılbaşı kampanyası görselleri", service: "Sosyal", column: "musteride", assignee: "Ece Yılmaz", due: "12 Ara", clientVisible: true, checklist: [4, 5],
      question: { text: "Yılbaşı gönderilerinde %20 indirim mi yoksa ücretsiz kargo mu öne çıksın?", from: "Ece Yılmaz", at: "dün 16:20" },
      updates: [
        { who: "Ece Yılmaz", at: "dün 16:20", text: "5 görselin 4'ü hazır. Kampanya mesajı için sizin tercihinizi bekliyoruz." },
        { who: "Ece Yılmaz", at: "7 Ara", text: "Moodboard hazırlandı, renk paleti kırmızı-krem." },
      ],
    },
    {
      id: "k2", title: "Ürün sayfalarına SSS bölümü", service: "SEO", column: "musteride", assignee: "Emre Kaya", due: "13 Ara", clientVisible: true,
      question: { text: "Kargo ve iade süreleri için güncel bilgileri paylaşabilir misiniz? SSS'te kullanacağız.", from: "Emre Kaya", at: "bugün 10:05" },
      updates: [{ who: "Emre Kaya", at: "bugün 10:05", text: "12 sorudan 9'u yazıldı; 3'ü için sizden bilgi gerekiyor." }],
    },
    {
      id: "k3", title: `${site} hız iyileştirmesi`, service: "SEO", column: "yapiliyor", assignee: "Emre Kaya", due: "16 Ara", clientVisible: true, checklist: [2, 4],
      updates: [
        { who: "Emre Kaya", at: "9 Ara", text: "Görseller WebP'ye çevrildi; mobil hız skoru 54'ten 71'e çıktı." },
        { who: "Emre Kaya", at: "6 Ara", text: "Ölçüm alındı, en büyük sorun büyük görseller ve kullanılmayan CSS." },
      ],
    },
    {
      id: "k4", title: "Meta Ads yeniden pazarlama testi", service: "Reklam", column: "yapiliyor", assignee: "Kerem Aydın", due: "18 Ara", clientVisible: true,
      updates: [{ who: "Kerem Aydın", at: "8 Ara", text: "3 carousel varyasyonu ile 7 günlük A/B testi başladı." }],
    },
    {
      id: "k5", title: "Rakip fiyat analizi", service: "Genel", column: "yapiliyor", assignee: "Selin Karaca", clientVisible: false,
      updates: [{ who: "Selin Karaca", at: "9 Ara", text: "İç çalışma, müşteriyle paylaşılmayacak." }],
    },
    {
      id: "k6", title: "Ocak içerik takvimi", service: "Sosyal", column: "yapilacak", assignee: "Ece Yılmaz", due: "20 Ara", clientVisible: true,
      updates: [],
    },
    {
      id: "k7", title: "Blog: kış bakım rehberi", service: "SEO", column: "yapilacak", assignee: "Emre Kaya", due: "22 Ara", clientVisible: true,
      updates: [],
    },
    {
      id: "k8", title: "Reklam hesabı faturalama kontrolü", service: "Reklam", column: "yapilacak", assignee: "Kerem Aydın", clientVisible: false,
      updates: [],
    },
    {
      id: "k9", title: "Kasım raporu", service: "Genel", column: "tamam", assignee: "Selin Karaca", clientVisible: true,
      updates: [{ who: "Selin Karaca", at: "3 Ara", text: "Rapor Raporlar bölümüne eklendi." }],
    },
    {
      id: "k10", title: "Eksik meta başlıkları", service: "SEO", column: "tamam", assignee: "Emre Kaya", clientVisible: true, checklist: [14, 14],
      updates: [{ who: "Emre Kaya", at: "5 Ara", text: "14 sayfanın başlığı güncellendi." }],
    },
  ];
  return all.filter((c) => brand.slug.length > 0 && (c.service !== "Reklam" || brand.modules.performance));
}
