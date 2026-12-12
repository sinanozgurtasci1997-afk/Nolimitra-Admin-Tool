import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { AdsCenterView, parseTab } from "@/components/admin/ads-center-view";
import { Gate, PageFallback } from "@/components/bits";
import { withDesk } from "@/lib/gate";
import { BRANDS, PLATFORM_LABEL } from "@/lib/portal/sample";
import { BrandPicker } from "@/components/admin/brand-picker";
import { adProposals } from "@/lib/portal/ads-center";

export const instant = false;
export const metadata = { title: "Reklam merkezi" };

type Search = Promise<{ marka?: string; platform?: string; oneri?: string }>;

export default function Page({ searchParams }: { searchParams: Search }) {
  return (
    <div className="grid gap-6">
      <div>
        <h1 className="font-heading text-4xl tracking-tight">Reklam merkezi</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Bütün markaların Google Ads ve Meta Ads hesapları tek yerde.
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
      <div className="flex flex-wrap items-center gap-3">
        <BrandPicker
          brands={brands.map((b) => ({ slug: b.slug, name: b.name, sub: PLATFORM_LABEL[b.platform], badge: adProposals(b, "meta").length + adProposals(b, "google").length || undefined, href: `/reklam?marka=${b.slug}&platform=${tab}` }))}
          current={brand.slug}
        />
        <Link href={`/portfoy/${brand.slug}`} className="ml-auto text-sm text-primary hover:underline">
          Marka sayfası →
        </Link>
      </div>
      <AdsCenterView brand={brand} tab={tab} proposal={oneri ?? null} hrefFor={(t) => `/reklam?marka=${brand.slug}&platform=${t}`} />
    </div>
  );
}
