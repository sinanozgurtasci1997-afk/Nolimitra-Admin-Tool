import Link from "next/link";
import { DualTrend, nf } from "@/components/portal/charts";
import { CAMPAIGN_HEAD, CampaignRow, money } from "@/components/portal/ads";
import { MediaTile } from "@/components/portal/media";
import { Card, KpiCard, PageHead, SampleNote, Table } from "@/components/portal/ui";
import { loadBrand, type BrandParams } from "@/lib/portal/route";
import { adsKpis, adsSeries, attribution, campaigns, creatives, funnel } from "@/lib/portal/sample";

export const instant = false;

export default async function PerformanceOverview({ params }: { params: BrandParams }) {
  const brand = await loadBrand(params);
  const base = `/portal/${brand.slug}/performans`;
  const kpis = adsKpis(brand);
  const series = adsSeries(brand);
  const steps = funnel();
  const attr = attribution();
  const ranked = [...creatives()].sort((a, b) => b.roas - a.roas);
  const roas = kpis[2].value.toLocaleString("tr-TR", { maximumFractionDigits: 1 });
  return (
    <div className="grid gap-6">
      <PageHead
        eyebrow={`Performans · ${brand.name}`}
        title={`Reklama harcanan her 1 TL, son 28 günde ${roas} TL gelir getirdi`}
        lead="Meta Ads ve GA4 verisi. Değişimler önceki 28 güne ve 3 ay öncesine göre."
        right={<SampleNote />}
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <KpiCard key={kpi.label} kpi={kpi} sinceLabel="3 ay öncesine göre" />
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
        <Card title="Harcama ve gelir, günlük">
          <DualTrend a={series.spend} b={series.revenue} labels={["Harcama", "Gelir"]} label="Günlük reklam harcaması ve geliri, son 90 gün" />
        </Card>
        <Card title="Satın alma hunisi" action={<span className="text-xs text-muted-foreground">GA4, 28 gün</span>}>
          <ol className="grid gap-3">
            {steps.map((s, i) => (
              <li key={s.label} className="grid gap-1">
                <div className="flex items-baseline justify-between text-sm">
                  <span>{s.label}</span>
                  <span className="font-medium tabular-nums">{nf.format(s.value)}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max((s.value / steps[0].value) * 100, 1.5)}%` }} />
                </div>
                {i > 0 ? (
                  <p className="text-xs text-muted-foreground tabular-nums">önceki adımın %{Math.round((s.value / steps[i - 1].value) * 100)}&apos;i</p>
                ) : null}
              </li>
            ))}
          </ol>
        </Card>
      </div>
      <Card title="Son kampanyalar" action={<Link href={`${base}/kampanyalar`} className="text-xs text-primary hover:underline">Tümü</Link>}>
        <Table head={CAMPAIGN_HEAD}>
          {campaigns().slice(0, 4).map((c) => (
            <CampaignRow key={c.name} c={c} />
          ))}
        </Table>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="En iyi ve en zayıf reklamlar" action={<Link href={`${base}/kreatifler`} className="text-xs text-primary hover:underline">Kreatifler</Link>}>
          <div className="grid grid-cols-3 gap-3">
            {[ranked[0], ranked[1], ranked.at(-1)!].map((c, i) => (
              <figure key={c.name} className="grid gap-1.5">
                <MediaTile hue={c.hue} type={c.type === "video" ? "reels" : c.type} />
                <figcaption className="text-xs">
                  <p className="line-clamp-1 font-medium">{c.name}</p>
                  <p className={i < 2 ? "text-good" : "text-bad"}>ROAS {c.roas.toLocaleString("tr-TR")}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </Card>
        <Card title="Meta ne diyor, sitenize ne geldi?">
          <p className="mb-4 text-sm leading-6 text-muted-foreground">
            Meta, reklamı gören ve sonra satın alan herkesi sayar; GA4 son tıklamaya bakar. Bu yüzden iki rakam hiçbir zaman eşit olmaz.
          </p>
          <ul className="grid gap-3">
            {attr.map((a) => (
              <li key={a.source} className="flex items-baseline justify-between gap-3 border-b pb-3 last:border-0 last:pb-0">
                <span className="text-sm">{a.source}</span>
                <span className="text-right text-sm tabular-nums">
                  <span className="font-medium">{nf.format(a.purchases)}</span> satış · {money(a.revenue)}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
