import { LockedModule } from "@/components/portal/locked";
import { SubNav } from "@/components/portal/nav";
import { loadBrand, type BrandParams } from "@/lib/portal/route";

export const instant = false;

export default async function PerformanceLayout({ children, params }: { children: React.ReactNode; params: BrandParams }) {
  const brand = await loadBrand(params);
  if (!brand.modules.performance) return <LockedModule name="Performans Pazarlama" />;
  const base = `/portal/${brand.slug}/performans`;
  return (
    <div className="grid gap-6">
      <SubNav
        items={[
          { href: base, label: "Özet" },
          { href: `${base}/kampanyalar`, label: "Kampanyalar" },
          { href: `${base}/kreatifler`, label: "Kreatifler" },
          { href: `${base}/trafik`, label: "Site trafiği" },
        ]}
      />
      {children}
    </div>
  );
}
