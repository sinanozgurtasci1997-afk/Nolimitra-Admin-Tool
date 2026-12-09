import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { Eye } from "lucide-react";
import { Gate, PageFallback } from "@/components/bits";
import { ModuleSwitches } from "@/components/admin/module-switches";
import { ConnectionPill } from "@/components/portal/connections";
import { KpiCard, Pill } from "@/components/portal/ui";
import { withDesk } from "@/lib/gate";
import { adsKpis, BRANDS, brandBySlug, PLATFORM_LABEL, seoKpis, socialKpis } from "@/lib/portal/sample";

export const instant = false;

export function generateStaticParams() {
  return BRANDS.map((brand) => ({ marka: brand.slug }));
}

export default function Page({ params }: { params: Promise<{ marka: string }> }) {
  return (
    <Suspense fallback={<PageFallback title="Marka" />}>
      <BrandPage params={params} />
    </Suspense>
  );
}

async function BrandPage({ params }: { params: Promise<{ marka: string }> }) {
  await connection();
  const { marka } = await params;
  const brand = brandBySlug(marka);
  if (!brand) notFound();
  const result = await withDesk(async () => true);
  if (!result.viewer) return <Gate />;
  const kpis = [
    ...(brand.modules.seo ? [seoKpis(brand)[0]] : []),
    ...(brand.modules.social ? [socialKpis(brand)[0]] : []),
    ...(brand.modules.performance ? [adsKpis(brand)[2]] : []),
  ];
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href="/portfoy" className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground hover:underline">
            Portföy
          </Link>
          <h1 className="font-heading text-4xl tracking-tight">{brand.name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {brand.company} · {PLATFORM_LABEL[brand.platform]} · {brand.website.replace("https://", "")} · {brand.instagram}
          </p>
        </div>
        <Link href={`/portal/${brand.slug}`} className="inline-flex h-10 items-center gap-2 rounded-xl bg-pine px-4 text-sm font-medium text-paper hover:bg-pine/90">
          <Eye className="size-4" aria-hidden="true" /> Müşteri gözüyle aç
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {kpis.map((k) => (
          <KpiCard key={k.label} kpi={k} />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="rounded-2xl border bg-card p-5">
          <h2 className="mb-4 text-sm font-semibold">Modüller</h2>
          <ModuleSwitches initial={brand.modules} />
        </section>
        <section className="rounded-2xl border bg-card p-5">
          <h2 className="mb-4 text-sm font-semibold">Bağlantılar</h2>
          <ul className="divide-y">
            {brand.connections.map((c) => (
              <li key={c.key} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                <div>
                  <p className="text-sm">{c.label}</p>
                  <p className="text-xs text-muted-foreground">{c.detail}</p>
                </div>
                <ConnectionPill state={c.state} />
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-2xl border bg-card p-5">
          <h2 className="mb-4 text-sm font-semibold">Portal kullanıcıları</h2>
          <ul className="divide-y">
            <li className="flex items-center justify-between gap-3 py-2.5 first:pt-0">
              <div>
                <p className="text-sm">Müşteri kullanıcısı</p>
                <p className="text-xs text-muted-foreground">Sahip · davet Faz 1&apos;de</p>
              </div>
              <Pill>Örnek</Pill>
            </li>
          </ul>
          <button type="button" disabled title="Davetler Faz 1'de, Google Workspace e-postasıyla" className="mt-4 h-9 rounded-lg border px-3 text-sm disabled:opacity-60">
            Kullanıcı davet et
          </button>
        </section>
      </div>
      <p className="text-xs text-muted-foreground">Örnek ekran · Kimlik bilgileri, temsilciler ve sosyal hesaplar mevcut Firmalar kaydına bağlanacak.</p>
    </div>
  );
}
