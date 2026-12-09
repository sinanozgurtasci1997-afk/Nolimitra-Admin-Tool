// Reklam hesapları için AI'ın önerdiği değişiklikler. Faz 4'te Meta Marketing API ve Google Ads API'den
// gelen veriye bakılarak üretilecek; uzman onaylamadan hiçbiri reklam hesabına yazılmaz.

export type AdSuggestion = {
  id: string;
  platform: "Meta" | "Google Ads";
  kind: "bütçe" | "kreatif" | "hedefleme" | "teklif" | "durdur";
  title: string;
  why: string;
  impact: string;
  risk: "düşük" | "orta";
};

export function adSuggestions(): AdSuggestion[] {
  return [
    {
      id: "a1",
      platform: "Meta",
      kind: "bütçe",
      title: "\"Yeniden pazarlama · sepet\" bütçesini günlük ₺450'den ₺600'e çıkar",
      why: "Son 14 günde ROAS 6,1; frekans 2,3 ile hâlâ düşük. Bütçe her gün öğleden önce bitiyor.",
      impact: "Haftada ~9 ek sipariş, ROAS 5 üzerinde kalması beklenir.",
      risk: "düşük",
    },
    {
      id: "a2",
      platform: "Meta",
      kind: "durdur",
      title: "\"Kış koleksiyonu · video 2\" kreatifini durdur",
      why: "7 günde ₺3.120 harcadı, 1 satış. CTR %0,4, set ortalamasının yarısı.",
      impact: "Bütçe aynı setteki 2 güçlü kreatife kayar.",
      risk: "düşük",
    },
    {
      id: "a3",
      platform: "Google Ads",
      kind: "teklif",
      title: "Marka dışı arama kampanyasında hedef ROAS'ı 400%'den 350%'ye indir",
      why: "Gösterim payı bütçe nedeniyle değil sıralama nedeniyle %38 kayıpta.",
      impact: "Tıklama +%15-20, ROAS 3,8 civarı.",
      risk: "orta",
    },
    {
      id: "a4",
      platform: "Meta",
      kind: "kreatif",
      title: "Stüdyo'da en iyi çalışan carousel'den 3 reklam varyasyonu üret",
      why: "Organikte kaydetme oranı %4,1 olan carousel reklamda hiç denenmedi.",
      impact: "A/B testi: 7 gün, ₺1.500 test bütçesi.",
      risk: "düşük",
    },
  ];
}
