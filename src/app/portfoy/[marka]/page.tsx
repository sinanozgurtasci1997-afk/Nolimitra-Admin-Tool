import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { Eye } from "lucide-react";
import { Gate, PageFallback } from "@/components/bits";
import { BudgetCapEditor } from "@/components/admin/budget-cap";
import { capFor } from "@/lib/portal/ops";
import { ModuleSwitches } from "@/components/admin/module-switches";
import { ConnectButton } from "@/components/portal/connect";
import { ConnectionPill } from "@/components/portal/connections";
import { KpiCard, Pill } from "@/components/portal/ui";
import { withDesk } from "@/lib/gate";
import { AdsCenterView, parseTab } from "@/components/admin/ads-center-view";
import { AdsSection, SeoSection, SocialSection } from "@/components/admin/brand-sections";
import { BrandBoard } from "@/components/board/brand-board";
import { brandBoard } from "@/lib/portal/board";
import { cn } from "@/lib/utils";
import { adsKpis, BRANDS, brandBySlug, PLATFORM_LABEL, seoKpis, socialKpis } from "@/lib/portal/sample";

export const instant = false;

export function generateStaticParams() {
  return BRANDS.map((brand) => ({ marka: brand.slug }));
}

type Search = Promise<{ bolum?: string; platform?: string }>;

const SECTIONS = [
  { key: "genel", label: "Genel" },
  { key: "pano", label: "Pano" },
  { key: "seo", label: "SEO", module: "seo" },
  { key: "sosyal", label: "Sosyal medya", module: "social" },
  { key: "reklam", label: "Reklam yönetimi", module: "performance" },
] as const;

export default function Page({ params, searchParams }: { params: Promise<{ marka: string }>; searchParams: Search }) {
  return (
    <Suspense fallback={<PageFallback title="Marka" />}>
      <BrandPage params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function BrandPage({ params, searchParams }: { params: Promise<{ marka: string }>; searchParams: Search }) {
  await connection();
  const { marka } = await params;
  const { bolum = "genel", platform } = await searchParams;
  const brand = brandBySlug(marka);
  if (!brand) notFound();
  const result = await withDesk(async () => true);
  const cap = capFor(brand.slug);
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
          <Link href="/portfoy" className="text-xs uppercase tracking-[0.16em] text-muted-foreground hover:underline">
            Portföy
          </Link>
          <h1 className="font-heading text-4xl tracking-tight">{brand.name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {brand.company} · {PLATFORM_LABEL[brand.platform]} · {brand.website.replace("https://", "")} · {brand.instagram}
          </p>
        </div>
        <Link href={`/portal/${brand.slug}`} className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90">
          <Eye className="size-4" aria-hidden="true" /> Müşteri gözüyle aç
        </Link>
      </div>

      <nav className="flex gap-1 overflow-x-auto rounded-xl border bg-card p-1" aria-label="Bölümler">
        {SECTIONS.map((sec) => {
          const off = "module" in sec && !brand.modules[sec.module];
          return (
            <Link
              key={sec.key}
              href={`/portfoy/${brand.slug}${sec.key === "genel" ? "" : `?bolum=${sec.key}`}`}
              aria-current={bolum === sec.key ? "page" : undefined}
              className={cn(
                "shrink-0 rounded-lg px-3 py-1.5 text-sm",
                bolum === sec.key ? "bg-primary/10 font-semibold text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                off && "opacity-50",
              )}
            >
              {sec.label}
              {off ? " · kapalı" : ""}
            </Link>
          );
        })}
      </nav>

      {bolum === "pano" ? <BrandBoard initial={brandBoard(brand)} mode="admin" brandName={brand.name} /> : null}
      {bolum === "seo" ? <SeoSection brand={brand} /> : null}
      {bolum === "sosyal" ? <SocialSection brand={brand} /> : null}
      {bolum === "reklam" ? (
        brand.modules.performance ? (
          <AdsCenterView brand={brand} tab={parseTab(platform)} hrefFor={(t) => `/portfoy/${brand.slug}?bolum=reklam&platform=${t}`} />
        ) : (
          <AdsSection brand={brand} />
        )
      ) : null}
      {bolum !== "genel" ? null : (
      <>
      <div className="grid gap-4 sm:grid-cols-3">
        {kpis.map((k) => (
          <KpiCard key={k.label} kpi={k} />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.6fr]">
        <div className="grid content-start gap-4">
        <section className="rounded-2xl border bg-card p-5">
          <h2 className="mb-4 text-sm font-semibold">Modüller</h2>
          <ModuleSwitches initial={brand.modules} />
        </section>
        {cap ? <BudgetCapEditor cap={cap.cap} spent={cap.spent} projected={cap.projected} /> : null}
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
        <section className="rounded-2xl border bg-card p-5">
          <div className="mb-4 flex items-baseline justify-between gap-2"><h2 className="text-sm font-semibold">Bağlantılar</h2><span className="text-xs text-muted-foreground">Müşteri de kendi panelinden bağlayabilir</span></div>
          <ul className="divide-y">
            {brand.connections.map((c) => (
              <li key={c.key} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                <div>
                  <p className="text-sm">{c.label}</p>
                  <p className="text-xs text-muted-foreground">{c.detail}</p>
                </div>
                <div className="flex items-center gap-2">
                  <ConnectionPill state={c.state} />
                  <ConnectButton provider={c.key} label={c.label} initial={c.state} admin />
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <p className="text-xs text-muted-foreground">Örnek ekran · Kimlik bilgileri, temsilciler ve sosyal hesaplar mevcut Firmalar kaydına bağlanacak.</p>
      </>
      )}
    </div>
  );
}
