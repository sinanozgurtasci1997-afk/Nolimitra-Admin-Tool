import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { AdsCenterView, parseTab } from "@/components/admin/ads-center-view";
import { Gate, PageFallback } from "@/components/bits";
import { withDesk } from "@/lib/gate";
import { BRANDS, PLATFORM_LABEL } from "@/lib/portal/sample";
import { cn } from "@/lib/utils";

export const instant = false;
export const metadata = { title: "Reklam merkezi" };

type Search = Promise<{ marka?: string; platform?: string; oneri?: string }>;

export default function Page({ searchParams }: { searchParams: Search }) {
  return (
    <div className="grid gap-6">
      <div>
        <p className="text-[11px] tracking-[0.16em] text-muted-foreground uppercase">Müşteri markaları</p>
        <h1 className="font-heading text-4xl tracking-tight">Reklam merkezi</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Bütün markaların Google Ads ve Meta Ads hesapları tek yerde: kampanyaları izleyin, bütçe ve durumu değiştirin, AI önerilerini inceleyin, yeni kampanya kurun.
        </p>
      </div>
      <Suspense fallback={<PageFallback title="Reklam merkezi" head={false} />}>
        <Center searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Center({ searchParams }: { searchParams: Search }) {
  await connection();
  const result = await withDesk(async () => true);
  if (!result.viewer) return <Gate />;
  const { marka, platform, oneri } = await searchParams;
  const brands = BRANDS.filter((b) => b.modules.performance);
  const brand = brands.find((b) => b.slug === marka) ?? brands[0];
  const tab = parseTab(platform);
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-2" role="navigation" aria-label="Marka">
        {brands.map((b) => (
          <Link
            key={b.slug}
            href={`/reklam?marka=${b.slug}&platform=${tab}`}
            aria-current={b.slug === brand.slug ? "page" : undefined}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm",
              b.slug === brand.slug ? "border-foreground bg-foreground text-background" : "bg-card hover:bg-muted",
            )}
          >
            <span className={cn("grid size-5 place-items-center rounded-full text-[10px] font-bold", b.slug === brand.slug ? "bg-background text-foreground" : "bg-primary/10 text-primary")}>{b.name.slice(0, 1)}</span>
            {b.name}
            <span className={cn("text-xs", b.slug === brand.slug ? "text-background/70" : "text-muted-foreground")}>{PLATFORM_LABEL[b.platform]}</span>
          </Link>
        ))}
        <Link href={`/portfoy/${brand.slug}`} className="ml-auto text-sm text-primary hover:underline">
          {brand.name} marka sayfası →
        </Link>
      </div>
      <AdsCenterView brand={brand} tab={tab} proposal={oneri ?? null} hrefFor={(t) => `/reklam?marka=${brand.slug}&platform=${t}`} />
    </div>
  );
}
