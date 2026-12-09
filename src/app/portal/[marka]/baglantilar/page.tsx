import { CONNECTION, ConnectionPill } from "@/components/portal/connections";
import { PageHead, SampleNote } from "@/components/portal/ui";
import { loadBrand, type BrandParams } from "@/lib/portal/route";

export const instant = false;

const HELP: Record<string, string> = {
  gsc: "Search Console mülkünüze Nolimitra ajans hesabını kısıtlı kullanıcı olarak eklediniz.",
  ga4: "GA4 mülkünüzde Nolimitra ajans hesabı görüntüleyici.",
  wordpress: "Sitenizde bizim için açılan Editör kullanıcısının uygulama şifresi. Nolimitra Connector eklentisine geçince yenilenmesi gerekmeyecek.",
  shopify: "Nolimitra uygulaması mağazanıza kurulu; ürün, içerik ve yönlendirme izinleri.",
  instagram: "Instagram profesyonel hesabınız Meta Business üzerinden bizimle paylaşıldı.",
  meta_ads: "Reklam hesabınızı Meta Business ayarlarından Nolimitra ile paylaştığınızda bağlanır.",
  custom: "Değişiklikleri CSV ya da iş emri olarak yazılımcınıza iletiyoruz.",
};

export default async function Connections({ params }: { params: BrandParams }) {
  const brand = await loadBrand(params);
  return (
    <div className="grid gap-6">
      <PageHead
        title="Bağlantılar"
        lead="Verilerinizin hangi hesaplardan geldiği. Şifrenizi hiçbir zaman istemiyoruz; her bağlantıyı istediğiniz an kendi tarafınızdan kaldırabilirsiniz."
        right={<SampleNote />}
      />
      <ul className="grid gap-4 md:grid-cols-2">
        {brand.connections.map((c) => (
          <li key={c.key} className="grid gap-3 rounded-2xl border bg-card p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-medium">{c.label}</p>
                <p className="text-xs text-muted-foreground">{c.detail}</p>
              </div>
              <ConnectionPill state={c.state} />
            </div>
            <p className="text-sm leading-6 text-muted-foreground">{HELP[c.key]}</p>
            <div className="flex items-center justify-between gap-3 border-t pt-3">
              <span className="text-xs text-muted-foreground">{c.state === "off" ? "Henüz veri yok" : "Son eşitleme: bugün 03:00"}</span>
              <button
                type="button"
                disabled
                title="Bağlantılar Faz 2'de açılacak"
                className="h-8 rounded-lg border px-3 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-60"
              >
                {CONNECTION[c.state].action}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
