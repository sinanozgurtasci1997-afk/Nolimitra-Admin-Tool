import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronDown, Eye } from "lucide-react";
import { PortalNav } from "@/components/portal/nav";
import { TILES } from "@/lib/portal/modules";
import { BRANDS, brandBySlug, PLATFORM_LABEL } from "@/lib/portal/sample";

// Örnek veriyle statik üretilir; parametre zaten generateStaticParams ile biliniyor.
export const instant = false;

export function generateStaticParams() {
  return BRANDS.map((brand) => ({ marka: brand.slug }));
}

export default async function BrandLayout({ children, params }: { children: React.ReactNode; params: Promise<{ marka: string }> }) {
  const { marka } = await params;
  const brand = brandBySlug(marka);
  if (!brand) notFound();
  const base = `/portal/${brand.slug}`;
  const items = [
    ...TILES.slice(0, 6).map((tile) => ({
      href: `${base}/${tile.href}`,
      label: tile.label,
      locked: tile.module ? !brand.modules[tile.module] : false,
    })),
  ];
  return (
    <div className="min-h-screen">
      <div className="bg-foreground text-background">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-xs md:px-8">
          <span className="inline-flex items-center gap-2">
            <Eye className="size-3.5" aria-hidden="true" />
            Admin önizlemesi · veriler örnek
          </span>
          <div className="flex items-center gap-4">
            <details className="group relative">
              <summary className="flex cursor-pointer list-none items-center gap-1 rounded px-1.5 py-0.5 hover:bg-white/10 [&::-webkit-details-marker]:hidden">
                Marka: <strong className="font-semibold">{brand.name}</strong>
                <ChevronDown className="size-3.5 transition group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="absolute right-0 z-30 mt-1 w-64 rounded-xl border bg-card p-1 text-foreground shadow-lg">
                {BRANDS.map((b) => (
                  <Link
                    key={b.slug}
                    href={`/portal/${b.slug}`}
                    className="flex items-center justify-between rounded-lg px-3 py-2 text-sm hover:bg-muted"
                    aria-current={b.slug === brand.slug ? "true" : undefined}
                  >
                    <span className={b.slug === brand.slug ? "font-semibold" : ""}>{b.name}</span>
                    <span className="text-xs text-muted-foreground">{PLATFORM_LABEL[b.platform]}</span>
                  </Link>
                ))}
              </div>
            </details>
            <Link href={`/portfoy/${brand.slug}`} className="underline-offset-2 hover:underline">
              Admin paneline dön
            </Link>
          </div>
        </div>
      </div>
      <header className="sticky top-0 z-20 border-b bg-card/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-4 px-4 md:px-8">
          <Link href={base} className="flex min-w-0 items-center gap-3" aria-label={`${brand.name} ana sayfa`}>
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-sm font-bold text-primary-foreground">
              {brand.name.slice(0, 1)}
            </span>
            <span className="truncate text-base font-bold tracking-tight">{brand.name}</span>
          </Link>
          <div className="flex-1 overflow-hidden">
            <PortalNav items={items} home={base} />
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <span className="hidden text-xs text-muted-foreground lg:inline">
              by <span className="font-semibold text-foreground">nolimitra</span>
            </span>
            <span className="grid size-9 place-items-center rounded-full bg-muted text-xs font-semibold" title="Müşteri kullanıcısı">
              MK
            </span>
          </div>
        </div>
      </header>
      <main id="icerik" className="mx-auto w-full max-w-[1240px] px-4 py-6 md:px-8 md:py-8">
        {children}
      </main>
    </div>
  );
}
