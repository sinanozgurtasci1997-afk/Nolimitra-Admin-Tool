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
    { href: base, label: "Ana sayfa" },
    ...TILES.slice(0, 5).map((tile) => ({
      href: `${base}/${tile.href}`,
      label: tile.label,
      locked: tile.module ? !brand.modules[tile.module] : false,
    })),
  ];
  return (
    <div className="min-h-screen">
      <div className="bg-foreground text-background">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs md:px-8">
          <span className="inline-flex items-center gap-2">
            <Eye className="size-3.5" aria-hidden="true" />
            Admin önizlemesi: <strong className="font-semibold">{brand.name}</strong> markasını müşteri gözüyle görüyorsun. Veriler örnek.
          </span>
          <Link href="/firmalar" className="underline-offset-2 hover:underline">
            Masaya dön
          </Link>
        </div>
      </div>
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-4 px-4 pt-4 md:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Link href={base} className="flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-lg bg-foreground text-sm font-semibold text-background">N</span>
              <span className="hidden text-sm font-semibold sm:inline">Nolimitra</span>
            </Link>
            <span className="text-border">/</span>
            <details className="group relative">
              <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-lg px-2 py-1 text-sm hover:bg-muted [&::-webkit-details-marker]:hidden">
                <span className="font-medium">{brand.name}</span>
                <span className="hidden text-muted-foreground sm:inline">· {PLATFORM_LABEL[brand.platform]}</span>
                <ChevronDown className="size-4 text-muted-foreground transition group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="absolute left-0 z-20 mt-1 w-64 rounded-xl border bg-card p-1 shadow-lg">
                <p className="px-3 pt-2 pb-1 text-[11px] text-muted-foreground">Markalar</p>
                {BRANDS.map((b) => (
                  <Link
                    key={b.slug}
                    href={`/portal/${b.slug}`}
                    className="flex items-center justify-between rounded-lg px-3 py-2 text-sm hover:bg-muted"
                    aria-current={b.slug === brand.slug ? "true" : undefined}
                  >
                    <span className={b.slug === brand.slug ? "font-medium" : ""}>{b.name}</span>
                    <span className="text-xs text-muted-foreground">{PLATFORM_LABEL[b.platform]}</span>
                  </Link>
                ))}
              </div>
            </details>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium">Müşteri kullanıcısı</p>
              <p className="text-xs text-muted-foreground">{brand.company}</p>
            </div>
            <span className="grid size-8 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary">MK</span>
          </div>
        </div>
        <div className="mx-auto max-w-[1240px] px-2 md:px-6">
          <PortalNav items={items} />
        </div>
      </header>
      <main id="icerik" className="mx-auto w-full max-w-[1240px] px-4 py-6 md:px-8 md:py-8">
        {children}
      </main>
    </div>
  );
}
