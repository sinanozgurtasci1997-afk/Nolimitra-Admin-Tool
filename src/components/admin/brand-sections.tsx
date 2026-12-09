import Link from "next/link";
import { Lock, Plus } from "lucide-react";
import { AdSuggestions } from "@/components/admin/ad-suggestions";
import { CAMPAIGN_HEAD, CampaignRow } from "@/components/portal/ads";
import { compact, DualTrend, formatShort, TrendChart, weekly } from "@/components/portal/charts";
import { MediaTile, TYPE_LABEL } from "@/components/portal/media";
import { Card, KpiCard, Pill, scoreTone, Table } from "@/components/portal/ui";
import { WorkRow } from "@/components/portal/work";
import { adSuggestions } from "@/lib/portal/optimizations";
import {
  adsKpis,
  adsSeries,
  aiCredits,
  campaigns,
  competitors,
  metaRows,
  plannedPosts,
  posts,
  seoAlerts,
  seoHealth,
  seoKpis,
  seoMilestones,
  seoSeries,
  seoWork,
  socialKpis,
  socialSeries,
  type Brand,
} from "@/lib/portal/sample";
import { cn } from "@/lib/utils";

// Admin panelinde marka sayfasının modül bölümleri. Müşterinin gördüğü veriye ek olarak
// bekleyen onaylar, ekip işleri ve AI önerileri burada toplanır.

function Off({ name }: { name: string }) {
  return (
    <div className="grid place-items-center gap-2 rounded-2xl border border-dashed bg-card p-10 text-center">
      <Lock className="size-5 text-muted-foreground" aria-hidden="true" />
      <p className="text-sm font-medium">{name} bu markada kapalı</p>
      <p className="text-xs text-muted-foreground">Genel sekmesindeki modül anahtarından açabilirsiniz.</p>
    </div>
  );
}

function Portal({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="text-xs text-primary hover:underline">
      {label}
    </Link>
  );
}

export function SeoSection({ brand }: { brand: Brand }) {
  if (!brand.modules.seo) return <Off name="SEO" />;
  const pending = metaRows().filter((m) => m.status === "pending").length;
  const rivals = competitors(brand);
  const total = rivals.reduce((t, c) => t + c.visibility, 0);
  return (
    <div className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {seoKpis(brand).map((k) => (
          <KpiCard key={k.label} kpi={k} />
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <Card title="Organik tıklama, haftalık" action={<Portal href={`/portal/${brand.slug}/seo`} label="Müşteri panosunda aç" />}>
          <TrendChart points={weekly(seoSeries(brand).clicks)} milestones={seoMilestones(brand)} label="Haftalık organik tıklama" />
        </Card>
        <div className="grid content-start gap-4">
          <Card title="Bekleyen uzman onayı">
            <p className="text-3xl font-bold tabular-nums">{pending}</p>
            <p className="mt-1 text-xs text-muted-foreground">meta başlık / açıklama önerisi siteye yazılmayı bekliyor</p>
            <Link href="/onaylar" className="mt-3 inline-flex h-8 items-center rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90">
              Onay kuyruğuna git
            </Link>
          </Card>
          <Card title="Site sağlığı">
            <ul className="grid gap-2">
              {seoHealth().map((h) => (
                <li key={h.key} className="flex items-center justify-between text-sm">
                  <span>{h.label}</span>
                  <Pill tone={scoreTone(h.score)}>{h.score}</Pill>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Ekip işleri" action={<Portal href={`/portal/${brand.slug}/seo/gunluk`} label="İş günlüğü" />}>
          <ul>
            {seoWork().map((w) => (
              <li key={w.id}>
                <WorkRow w={w} compact />
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Dikkat">
          <ul className="grid gap-3">
            {seoAlerts().map((a) => (
              <li key={a.title}>
                <p className="text-sm font-medium">{a.title}</p>
                <p className="text-xs leading-5 text-muted-foreground">{a.detail}</p>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Rakiplere göre pay" action={<Portal href={`/portal/${brand.slug}/seo/rakipler`} label="Karşılaştır" />}>
          <ul className="grid gap-2.5">
            {[...rivals].sort((a, b) => b.visibility - a.visibility).map((c) => (
              <li key={c.domain} className="grid gap-1">
                <div className="flex justify-between text-sm">
                  <span className={c.you ? "font-semibold" : ""}>{c.domain}</span>
                  <span className="tabular-nums">%{Math.round((c.visibility / total) * 100)}</span>
                </div>
                <div className="h-1.5 rounded-full bg-muted">
                  <div className={cn("h-full rounded-full", c.you ? "bg-primary" : "bg-muted-foreground/40")} style={{ width: `${(c.visibility / total) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

export function SocialSection({ brand }: { brand: Brand }) {
  if (!brand.modules.social) return <Off name="Sosyal medya" />;
  const waiting = plannedPosts().filter((p) => p.status === "review");
  const best = [...posts()].sort((a, b) => b.views - a.views).slice(0, 4);
  return (
    <div className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {socialKpis(brand).map((k) => (
          <KpiCard key={k.label} kpi={k} sinceLabel="6 ay öncesine göre" />
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <Card title="Erişim, haftalık" action={<Portal href={`/portal/${brand.slug}/sosyal`} label="Müşteri panosunda aç" />}>
          <TrendChart points={weekly(socialSeries(brand).reach)} label="Haftalık erişim" />
        </Card>
        <div className="grid content-start gap-4">
          <Card title="Müşteri onayında">
            <ul className="divide-y">
              {waiting.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="truncate text-sm">{p.caption}</p>
                    <p className="text-xs text-muted-foreground">{formatShort(p.date)} · {TYPE_LABEL[p.type]}</p>
                  </div>
                  <Pill tone="warn">Bekliyor</Pill>
                </li>
              ))}
            </ul>
          </Card>
          <Card title="AI kredisi, bu ay">
            <ul className="grid gap-3">
              {aiCredits().map((c) => (
                <li key={c.label} className="grid gap-1">
                  <div className="flex justify-between text-sm">
                    <span>{c.label}</span>
                    <span className="tabular-nums">{c.used} / {c.limit} {c.unit}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-muted">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${(c.used / c.limit) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
      <Card title="En iyi gönderiler">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {best.map((p) => (
            <figure key={p.id} className="grid gap-1.5">
              <MediaTile hue={p.hue} type={p.type} caption={p.caption} ai={p.ai} />
              <figcaption className="text-xs text-muted-foreground tabular-nums">{compact(p.views)} görüntülenme</figcaption>
            </figure>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function AdsSection({ brand }: { brand: Brand }) {
  if (!brand.modules.performance) return <Off name="Reklam yönetimi" />;
  const s = adsSeries(brand);
  return (
    <div className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {adsKpis(brand).map((k) => (
          <KpiCard key={k.label} kpi={k} sinceLabel="ilk aya göre" />
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-[1fr_420px]">
        <Card title="Harcama ve gelir, haftalık" action={<Portal href={`/portal/${brand.slug}/performans`} label="Müşteri panosunda aç" />}>
          <DualTrend a={weekly(s.spend)} b={weekly(s.revenue)} labels={["Harcama", "Gelir"]} label="Haftalık harcama ve gelir" />
        </Card>
        <Card
          title="AI optimizasyon önerileri"
          action={<span className="text-xs text-muted-foreground">uzman onayı olmadan uygulanmaz</span>}
        >
          <AdSuggestions items={adSuggestions()} />
        </Card>
      </div>
      <Card
        title="Kampanyalar"
        action={
          <button type="button" disabled title="Faz 4: AI kampanya taslağı hazırlar, uzman onaylayınca Meta / Google Ads'te duraklatılmış olarak açılır" className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium disabled:opacity-60">
            <Plus className="size-3.5" aria-hidden="true" /> AI ile kampanya taslağı
          </button>
        }
      >
        <Table head={CAMPAIGN_HEAD}>
          {campaigns().map((c) => (
            <CampaignRow key={c.name} c={c} />
          ))}
        </Table>
      </Card>
    </div>
  );
}
