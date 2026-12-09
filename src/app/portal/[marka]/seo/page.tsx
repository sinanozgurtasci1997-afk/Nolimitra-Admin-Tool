import Link from "next/link";
import { CircleAlert, Info, TriangleAlert } from "lucide-react";
import { formatShort, GroupedBars, TrendChart, weekly } from "@/components/portal/charts";
import { Card, KpiCard, PageHead, Pill, SampleNote, scoreTone } from "@/components/portal/ui";
import { loadBrand, type BrandParams } from "@/lib/portal/route";
import { DATA_AS_OF, keywordVisibility, seoAlerts, seoHealth, seoKpis, seoMilestones, seoSeries, seoWork } from "@/lib/portal/sample";
import { cn } from "@/lib/utils";

export const instant = false;

const alertIcon = { bad: CircleAlert, warn: TriangleAlert, info: Info } as const;
const alertTone = { bad: "text-bad", warn: "text-warn-ink", info: "text-primary" } as const;

export default async function SeoOverview({ params }: { params: BrandParams }) {
  const brand = await loadBrand(params);
  const base = `/portal/${brand.slug}/seo`;
  const kpis = seoKpis(brand);
  const series = seoSeries(brand);
  const health = seoHealth();
  const vis = keywordVisibility();
  const work = seoWork();
  const done = work.filter((w) => w.status === "done");
  const upcoming = work.filter((w) => w.status !== "done");
  const growth = Math.round(((kpis[0].value - kpis[0].baseline) / kpis[0].baseline) * 100);

  return (
    <div className="grid gap-6">
      <PageHead
        eyebrow={`SEO · ${brand.name}`}
        title={`Başladığımızdan beri organik tıklama %${growth} arttı`}
        lead={`${formatShort(brand.startedOn)} tarihinde başladık. Rakamlar son 28 güne ait, ${formatShort(DATA_AS_OF)} itibarıyla.`}
        right={<SampleNote />}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <KpiCard key={kpi.label} kpi={kpi} />
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <Card title="Organik tıklama, haftalık" action={<span className="text-xs text-muted-foreground">Numaralar yaptığımız işler</span>}>
          <TrendChart points={weekly(series.clicks)} milestones={seoMilestones(brand)} label="Haftalık organik tıklama, son 16 ay" />
        </Card>
        <Card title="Site sağlığı" action={<Link href={`${base}/saglik`} className="text-xs text-primary hover:underline">Ayrıntı</Link>}>
          <ul className="grid gap-4">
            {health.map((h) => (
              <li key={h.key} className="grid gap-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-medium">{h.label}</span>
                  <span className="text-sm font-semibold tabular-nums">{h.score}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn("h-full rounded-full", { good: "bg-good", warn: "bg-warn", bad: "bg-bad", info: "bg-primary", muted: "bg-muted-foreground" }[scoreTone(h.score)])}
                    style={{ width: `${h.score}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">{h.note}</p>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Kelime görünürlüğü" action={<span className="text-xs text-muted-foreground">sorgu sayısı</span>}>
          <GroupedBars
            label="Ay ay ilk 3, ilk 10 ve ilk 20'deki sorgu sayısı"
            series={["İlk 3", "İlk 10", "İlk 20"]}
            rows={vis.map((v) => ({ label: v.month, values: [v.top3, v.top10, v.top20] }))}
          />
        </Card>

        <Card title="Bu ay yapılanlar" action={<Link href={`${base}/gunluk`} className="text-xs text-primary hover:underline">İş günlüğü</Link>}>
          <ul className="grid gap-3">
            {done.slice(0, 3).map((w) => (
              <li key={w.title} className="grid gap-0.5">
                <span className="text-sm">{w.title}</span>
                <span className="text-xs text-muted-foreground tabular-nums">{formatShort(w.date)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 mb-2 text-xs font-medium text-muted-foreground">Sıradakiler</p>
          <ul className="grid gap-2">
            {upcoming.map((w) => (
              <li key={w.title} className="flex items-baseline justify-between gap-2 text-sm">
                <span>{w.title}</span>
                <Pill tone={w.status === "doing" ? "info" : "muted"}>{w.status === "doing" ? "Sürüyor" : "Planlandı"}</Pill>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Dikkat">
          <ul className="grid gap-4">
            {seoAlerts().map((a) => {
              const Icon = alertIcon[a.tone];
              return (
                <li key={a.title} className="flex gap-3">
                  <Icon className={cn("mt-0.5 size-4 shrink-0", alertTone[a.tone])} aria-hidden="true" />
                  <div>
                    <p className="text-sm font-medium">{a.title}</p>
                    <p className="mt-0.5 text-xs leading-5 text-muted-foreground">{a.detail}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
    </div>
  );
}
