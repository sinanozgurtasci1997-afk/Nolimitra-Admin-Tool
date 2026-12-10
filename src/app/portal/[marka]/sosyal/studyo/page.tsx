import { Studio } from "@/components/portal/studio";
import { PageHead } from "@/components/portal/ui";
import { loadBrand, type BrandParams } from "@/lib/portal/route";
import { aiCredits } from "@/lib/portal/sample";

export const instant = false;

export default async function SocialStudio({ params }: { params: BrandParams }) {
  const brand = await loadBrand(params);
  const credits = aiCredits();
  return (
    <div className="grid gap-6">
      <PageHead
        title="Stüdyo"
        lead="Sohbet eder gibi görsel ve kısa video üretin, revize edin, açıklamayı düzenleyin, onaylayıp Instagram ve Facebook'a gönderin. Onay sizde."
        right={
          <div className="flex gap-4">
            {credits.map((c) => (
              <div key={c.label} className="min-w-36">
                <p className="text-xs text-muted-foreground">{c.label}</p>
                <p className="text-sm font-medium tabular-nums">
                  {c.used} / {c.limit} {c.unit}
                </p>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${(c.used / c.limit) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        }
      />
      <Studio brandName={brand.instagram.replace("@", "") || brand.name} />
      <p className="text-xs text-muted-foreground">Örnek ekran · Üretim ve yayın Faz 3&apos;te açılacak. Bu ay kalan krediler paketinize göre gösteriliyor.</p>
    </div>
  );
}
