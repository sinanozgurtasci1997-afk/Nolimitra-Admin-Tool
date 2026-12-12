import { LockedModule } from "@/components/portal/locked";
import { SubNav } from "@/components/portal/nav";
import { loadBrand, type BrandParams } from "@/lib/portal/route";

export const instant = false;

export default async function SocialLayout({ children, params }: { children: React.ReactNode; params: BrandParams }) {
  const brand = await loadBrand(params);
  if (!brand.modules.social) return <LockedModule name="Sosyal Medya" />;
  const base = `/portal/${brand.slug}/sosyal`;
  return (
    <div className="grid gap-6">
      <SubNav
        items={[
          { href: base, label: "Özet" },
          { href: `${base}/postlar`, label: "Postlar" },
          { href: `${base}/studyo`, label: "Stüdyo" },
          { href: `${base}/planlayici`, label: "Planlayıcı" },
        ]}
      />
      {children}
    </div>
  );
}
