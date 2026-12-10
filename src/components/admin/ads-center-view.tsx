import Link from "next/link";
import { Lightbulb } from "lucide-react";
import { AdsWorkspace } from "@/components/admin/ads-center";
import { nf } from "@/components/portal/charts";
import { ConnectButton } from "@/components/portal/connect";
import { Card, Pill, Table, Td } from "@/components/portal/ui";
import { AD_PLATFORM_LABEL, adCampaigns, adProposals, ga4Overview, isLeadBrand, wizardProfile, type CenterTab } from "@/lib/portal/ads-center";
import { capFor } from "@/lib/portal/ops";
import type { Brand } from "@/lib/portal/sample";
import { cn } from "@/lib/utils";

const money = (v: number) => `₺${nf.format(Math.round(v))}`;

const MARK: Record<CenterTab, string> = {
  google: "bg-[conic-gradient(#4285f4_0_25%,#34a853_0_50%,#fbbc05_0_75%,#ea4335_0)]",
  meta: "bg-[#0866ff]",
  ga4: "bg-[#f9ab00]",
};

export function parseTab(v: string | string[] | undefined): CenterTab {
  const one = Array.isArray(v) ? v[0] : v;
  return one === "google" || one === "ga4" ? one : "meta";
}

/** Bir markanın reklam görünümü: Google Ads, Meta Ads ve GA4 ayrı sekmelerde. hrefFor: sekme bağlantısını üretir. */
export function AdsCenterView({ brand, tab, hrefFor, proposal = null }: { brand: Brand; tab: CenterTab; hrefFor: (t: CenterTab) => string; proposal?: string | null }) {
  const tabs: CenterTab[] = ["meta", "google", "ga4"];
  const conn = brand.connections.find((c) => c.key === (tab === "google" ? "google_ads" : tab === "meta" ? "meta_ads" : "ga4"));
  return (
    <div className="grid gap-4">
      <nav className="flex flex-wrap gap-2" aria-label="Reklam platformu">
        {tabs.map((t) => {
          const off = brand.connections.find((c) => c.key === (t === "google" ? "google_ads" : t === "meta" ? "meta_ads" : "ga4"))?.state === "off";
          const count = t === "ga4" || off ? 0 : adProposals(brand, t).length;
          return (
            <Link
              key={t}
              href={hrefFor(t)}
              scroll={false}
              aria-current={tab === t ? "page" : undefined}
              className={cn(
                "inline-flex h-10 items-center gap-2 rounded-xl border px-4 text-sm font-medium transition",
                tab === t ? "border-primary bg-card font-semibold text-foreground shadow-sm ring-1 ring-primary/30" : "bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              <span className={cn("size-3 rounded-full", MARK[t])} aria-hidden="true" />
              {AD_PLATFORM_LABEL[t]}
              {count ? <span className="rounded-full bg-primary/10 px-1.5 text-xs font-semibold text-primary">{count}</span> : null}
            </Link>
          );
        })}
      </nav>

      {conn && conn.state === "off" ? (
        <div className="grid place-items-center gap-3 rounded-2xl border border-dashed bg-card p-10 text-center">
          <p className="text-base font-semibold">{brand.name} için {AD_PLATFORM_LABEL[tab]} bağlı değil</p>
          <p className="max-w-md text-sm text-muted-foreground">Bağlayınca kampanyalar, harcama ve AI önerileri burada görünür. Bağlantıyı siz yapabilir ya da müşteriden kendi panelinden yapmasını isteyebilirsiniz.</p>
          <ConnectButton provider={conn.key} label={conn.label} initial="off" admin />
        </div>
      ) : tab === "ga4" ? (
        <Ga4View brand={brand} hrefFor={hrefFor} />
      ) : (
        <PlatformView brand={brand} platform={tab} proposal={proposal} />
      )}
    </div>
  );
}

function PlatformView({ brand, platform, proposal }: { brand: Brand; platform: "google" | "meta"; proposal: string | null }) {
  const c = capFor(brand.slug);
  const list = adCampaigns(brand, platform);
  const lead = isLeadBrand(brand);
  const spend = list.reduce((t, c) => t + c.spend, 0);
  const revenue = list.reduce((t, c) => t + c.revenue, 0);
  const conv = list.reduce((t, c) => t + c.conversions, 0);
  const active = list.filter((c) => c.status === "active");
  const kpis = [
    ["Harcama (30 gün)", money(spend)],
    [lead ? "Tahmini talep değeri" : "Gelir", money(revenue)],
    ["ROAS", (revenue / spend).toLocaleString("tr-TR", { maximumFractionDigits: 2 })],
    [lead ? "Form" : "Dönüşüm", nf.format(conv)],
    [lead ? "Form başı maliyet" : "Dönüşüm başı", money(spend / conv)],
    ["Aktif kampanya", `${active.length} / ${list.length}`],
  ];
  return (
    <>
      {c ? (
        <div className={cn("flex flex-wrap items-center gap-4 rounded-2xl border bg-card p-4", c.level === "over" && "border-bad/40", c.level === "warn" && "border-warn/60")}>
          <div className="min-w-48">
            <p className="text-xs text-muted-foreground">Aralık reklam bütçesi · tüm platformlar</p>
            <p className="text-sm">
              <span className="font-bold tabular-nums">{money(c.spent)}</span> harcandı · tahmini ay sonu <span className="font-bold tabular-nums">{money(c.projected)}</span> / tavan {money(c.cap)}
            </p>
          </div>
          <div className="relative h-2.5 min-w-40 flex-1 overflow-hidden rounded-full bg-muted">
            <div className="absolute inset-y-0 left-0 rounded-full bg-primary" style={{ width: `${Math.min((c.spent / c.cap) * 100, 100)}%` }} />
            <div className={cn("absolute inset-y-0 rounded-r-full opacity-40", c.level === "ok" ? "bg-primary" : c.level === "warn" ? "bg-warn" : "bg-bad")} style={{ left: `${Math.min((c.spent / c.cap) * 100, 100)}%`, width: `${Math.max(Math.min(((c.projected - c.spent) / c.cap) * 100, 100 - (c.spent / c.cap) * 100), 0)}%` }} />
          </div>
          <Pill tone={c.level === "ok" ? "good" : c.level === "warn" ? "warn" : "bad"}>{c.level === "ok" ? `Tavanın %${Math.round(c.ratio * 100)}'i` : c.level === "warn" ? "Tavana yaklaşıyor" : "Tavanı aşacak"}</Pill>
          <Link href={`/portfoy/${brand.slug}`} className="text-xs text-primary hover:underline">Tavanı düzenle</Link>
        </div>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {kpis.map(([k, v]) => (
          <div key={k} className="rounded-2xl border bg-card p-4">
            <p className="text-xs text-muted-foreground">{k}</p>
            <p className="mt-1 text-xl font-bold tabular-nums">{v}</p>
          </div>
        ))}
      </div>
      <AdsWorkspace platform={platform} campaigns={list} proposals={adProposals(brand, platform)} brandName={brand.name} wizard={wizardProfile(brand, platform)} initialProposal={proposal} cap={c ? { cap: c.cap, projected: c.projected } : null} />
    </>
  );
}

function Ga4View({ brand, hrefFor }: { brand: Brand; hrefFor: (t: CenterTab) => string }) {
  const g = ga4Overview(brand);
  const lead = g.channels.every((c) => c.revenue === 0);
  return (
    <>
      <p className="rounded-xl border bg-card px-4 py-3 text-sm text-muted-foreground">
        GA4 reklam açmaz; sitedeki gerçek davranışı ölçer. Buradaki içgörüler ilgili reklam platformuna öneri olarak gider.
      </p>
      <div className="grid gap-4 xl:grid-cols-[1fr_380px]">
        <Card title="Kanallara göre, son 30 gün">
          <Table head={lead ? ["Kanal", "Oturum", "Form", "Değişim"] : ["Kanal", "Oturum", "Dönüşüm", "Gelir", "Değişim"]}>
            {g.channels.map((c) => (
              <tr key={c.channel}>
                <Td first className="font-medium">{c.channel}</Td>
                <Td>{nf.format(c.sessions)}</Td>
                <Td>{nf.format(c.conversions)}</Td>
                {lead ? null : <Td>{money(c.revenue)}</Td>}
                <Td className={c.change >= 0 ? "text-good" : "text-bad"}>{c.change >= 0 ? "+" : ""}%{c.change}</Td>
              </tr>
            ))}
          </Table>
        </Card>
        <Card title="AI içgörüleri">
          <ul className="grid gap-3">
            {g.insights.map((i) => (
              <li key={i.title} className="grid gap-1.5 rounded-xl border p-3.5">
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <Lightbulb className="size-4 text-warn-ink" aria-hidden="true" /> {i.title}
                </p>
                <p className="text-xs leading-5 text-muted-foreground">{i.detail}</p>
                <Link href={hrefFor(i.target)} className="w-fit text-xs font-semibold text-primary hover:underline">
                  {AD_PLATFORM_LABEL[i.target]} tarafında aksiyon al →
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <Card title="Reklam trafiğinin indiği sayfalar">
        <Table head={["Sayfa", "Oturum", lead ? "Form oranı" : "Dönüşüm oranı"]}>
          {g.pages.map((p) => (
            <tr key={p.path}>
              <Td first className="font-mono text-xs">{p.path}</Td>
              <Td>{nf.format(p.sessions)}</Td>
              <Td>
                <Pill tone={p.conversionRate >= 3 ? "good" : p.conversionRate < 1.5 ? "bad" : "warn"}>%{p.conversionRate.toLocaleString("tr-TR")}</Pill>
              </Td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
