import { LockedModule } from "@/components/portal/locked";
import { SubNav } from "@/components/portal/nav";
import { loadBrand, type BrandParams } from "@/lib/portal/route";

export const instant = false;

export default async function SeoLayout({ children, params }: { children: React.ReactNode; params: BrandParams }) {
  const brand = await loadBrand(params);
  if (!brand.modules.seo) return <LockedModule name="SEO" />;
  const base = `/portal/${brand.slug}/seo`;
  return (
    <div className="grid gap-6">
      <SubNav
        items={[
          { href: base, label: "Özet" },
          { href: `${base}/performans`, label: "Performans" },
          { href: `${base}/rakipler`, label: "Rakipler" },
          { href: `${base}/saglik`, label: "Sağlık" },
          { href: `${base}/icerik`, label: "İçerik ve Meta" },
          { href: `${base}/firsatlar`, label: "Fırsatlar" },
          { href: `${base}/takvim`, label: "İçerik takvimi" },
          { href: `${base}/gunluk`, label: "İş günlüğü" },
        ]}
      />
      {children}
    </div>
  );
}
