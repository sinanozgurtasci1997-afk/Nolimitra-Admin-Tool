import Link from "next/link";
import { ArrowRight, CircleAlert, Info, TriangleAlert } from "lucide-react";
import { bucket, compact, formatShort, GroupedBars, nf, TrendChart } from "@/components/portal/charts";
import { Detail, ExpandHint } from "@/components/portal/detail";
import { PeriodBar } from "@/components/portal/period-bar";
import { Card, KpiCard, PageHead, SampleNote, scoreTone } from "@/components/portal/ui";
import { WorkRow } from "@/components/portal/work";
import { addDays, presets, resolvePeriod, type PeriodSearch } from "@/lib/portal/period";
import { loadBrand, type BrandParams } from "@/lib/portal/route";
import {
  competitors,
  DATA_AS_OF,
  seoAlerts,
  seoHealthAt,
  seoKpisRange,
  seoMilestones,
  seoSeries,
  seoWork,
  sliceRange,
  visibilityAt,
  visibilitySeries,
  type DayPoint,
} from "@/lib/portal/sample";
import { cn } from "@/lib/utils";

export const instant = false;

const alertIcon = { bad: CircleAlert, warn: TriangleAlert, info: Info } as const;
const alertTone = { bad: "text-bad", warn: "text-warn-ink", info: "text-primary" } as const;
const barTone = { good: "bg-good", warn: "bg-warn", bad: "bg-bad", info: "bg-primary", muted: "bg-muted-foreground" } as const;

function DayTable({ points, prev, invert }: { points: DayPoint[]; prev: DayPoint[]; invert?: boolean }) {
  const fmt = (v: number) => (invert ? v.toLocaleString("tr-TR", { maximumFractionDigits: 1 }) : nf.format(Math.round(v)));
  return (
    <div className="max-h-72 overflow-y-auto rounded-xl border">
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-muted text-xs text-muted-foreground">
          <tr>
            <th className="px-4 py-2 text-left font-medium">{points.length > 45 ? "Hafta" : "Gün"}</th>
            <th className="px-4 py-2 text-right font-medium">Seçili dönem</th>
            <th className="px-4 py-2 text-right font-medium">Önceki dönem</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {[...points].reverse().map((p, i) => {
            const before = prev[points.length - 1 - i];
            return (
              <tr key={p.date}>
                <td className="px-4 py-1.5 tabular-nums">{formatShort(p.date)}</td>
                <td className="px-4 py-1.5 text-right font-medium tabular-nums">{fmt(p.value)}</td>
                <td className="px-4 py-1.5 text-right text-muted-foreground tabular-nums">{before ? fmt(before.value) : "–"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default async function SeoOverview({ params, searchParams }: { params: BrandParams; searchParams: Promise<PeriodSearch> }) {
  const brand = await loadBrand(params);
  const series = seoSeries(brand);
  const earliest = series.clicks[0].date;
  const period = resolvePeriod(await searchParams, earliest);
  const base = `/portal/${brand.slug}/seo`;
  const kpis = seoKpisRange(brand, period.from, period.to, period.prevFrom, period.prevTo);

  // Grafik en az 14 gün gösterir; tek günlük seçimde de eğilim okunabilsin.
  const windowDays = Math.max(period.days, 14);
  const windowFrom = period.days < 14 ? addDays(period.to, -13) : period.from;
  const prevWindowTo = addDays(windowFrom, -1);
  const prevWindowFrom = addDays(prevWindowTo, -(windowDays - 1));
  const metric = (pts: DayPoint[], mode: "sum" | "avg" = "sum") => ({
    now: bucket(sliceRange(pts, windowFrom, period.to), mode),
    prev: prevWindowFrom >= earliest ? bucket(sliceRange(pts, prevWindowFrom, prevWindowTo), mode) : [],
  });
  const clicks = metric(series.clicks);
  const impressions = metric(series.impressions);
  const position = metric(series.position, "avg");
  const sessions = metric(series.sessions);
  const milestones = seoMilestones(brand).filter((m) => m.date >= windowFrom && m.date <= period.to);
  const grain = windowDays > 45 ? "haftalık" : "günlük";

  const healthBefore = seoHealthAt(brand, period.from);
  const healthAfter = seoHealthAt(brand, period.to);
  const visFrom = visibilityAt(brand, period.from);
  const visTo = visibilityAt(brand, period.to);
  const vis = visibilitySeries(brand, period.from, period.to);

  const work = seoWork();
  const inPeriod = work.filter((w) => w.status === "done" && w.date >= period.from && w.date <= period.to);
  const done = (inPeriod.length ? inPeriod : work.filter((w) => w.status === "done")).slice(0, 4);
  const upcoming = work.filter((w) => w.status !== "done");

  const rivals = competitors(brand);
  const totalVis = rivals.reduce((t, c) => t + c.visibility, 0);
  const growth = kpis[0].baseline ? Math.round(((kpis[0].value - kpis[0].baseline) / kpis[0].baseline) * 100) : 0;

  const chartTabs = [
    { key: "clicks", label: "Organik tıklama", data: clicks, invert: false },
    { key: "impressions", label: "Gösterim", data: impressions, invert: false },
    { key: "position", label: "Ortalama pozisyon", data: position, invert: true },
    { key: "sessions", label: "Organik oturum", data: sessions, invert: false },
  ];

  return (
    <div className="grid gap-6">
      <PageHead
        eyebrow={`SEO · ${brand.name}`}
        title={growth > 0 ? `Organik tıklama, çalışmaya başladığımız ilk ${period.days === 1 ? "güne" : `${period.days} güne`} göre %${growth} fazla` : "Arama performansı"}
        lead={`${formatShort(brand.startedOn)} tarihinde başladık. Veriler ${formatShort(DATA_AS_OF)} itibarıyla.`}
        right={<SampleNote />}
      />

      <PeriodBar
        current={period.key}
        from={period.from}
        to={period.to}
        min={earliest}
        max={DATA_AS_OF}
        presets={presets(brand.startedOn, earliest)}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <KpiCard key={kpi.label} kpi={kpi} prevLabel={period.label} sinceLabel="ilk aya göre" />
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
        <Card title={`Organik tıklama, ${grain}`} action={<span className="text-xs text-muted-foreground">Tıklayın, büyüsün</span>}>
          <Detail
            title="Arama performansı ayrıntısı"
            subtitle={`${formatShort(windowFrom)} – ${formatShort(period.to)} · kesik çizgi önceki eşit dönem`}
            triggerClassName="group block w-full cursor-zoom-in rounded-xl"
            triggerLabel="Grafiği büyüt"
            tabs={chartTabs.map((t) => ({
              key: t.key,
              label: t.label,
              content: (
                <div className="grid gap-6">
                  <TrendChart
                    points={t.data.now}
                    compare={t.data.prev}
                    milestones={t.key === "clicks" ? milestones : []}
                    label={`${t.label}, ${grain}`}
                    invert={t.invert}
                    width={1000}
                    height={340}
                  />
                  <DayTable points={t.data.now} prev={t.data.prev} invert={t.invert} />
                </div>
              ),
            }))}
            trigger={
              <>
                <TrendChart points={clicks.now} compare={clicks.prev} milestones={milestones} label={`Organik tıklama, ${grain}`} />
                <span className="mt-2 flex justify-end">
                  <ExpandHint />
                </span>
              </>
            }
          />
        </Card>

        <Card title="Site sağlığı: dönem başı → sonu" action={<Link href={`${base}/saglik`} className="text-xs text-primary hover:underline">Ayrıntı</Link>}>
          <ul className="grid gap-4">
            {healthAfter.map((h, i) => {
              const before = healthBefore[i].score;
              const diff = h.score - before;
              return (
                <li key={h.key} className="grid gap-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-medium">{h.label}</span>
                    <span className="text-sm tabular-nums">
                      <span className="text-muted-foreground">{before}</span>
                      <span className="mx-1 text-muted-foreground">→</span>
                      <span className="font-semibold">{h.score}</span>
                      {diff ? <span className="ml-1.5 text-xs font-semibold text-good">+{diff}</span> : null}
                    </span>
                  </div>
                  <div className="relative h-2 overflow-hidden rounded-full bg-muted">
                    <div className={cn("absolute inset-y-0 left-0 rounded-full opacity-35", barTone[scoreTone(before)])} style={{ width: `${before}%` }} />
                    <div className={cn("absolute inset-y-0 rounded-r-full", barTone[scoreTone(h.score)])} style={{ left: `${before}%`, width: `${Math.max(h.score - before, 0)}%` }} />
                  </div>
                  <p className="text-xs text-muted-foreground">{h.note}</p>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-[11px] text-muted-foreground">Soluk kısım dönem başındaki puan, koyu kısım dönem içindeki artış.</p>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Kelime görünürlüğü">
          <div className="mb-4 grid grid-cols-3 gap-2">
            {([
              ["İlk 3", visFrom.top3, visTo.top3],
              ["İlk 10", visFrom.top10, visTo.top10],
              ["İlk 20", visFrom.top20, visTo.top20],
            ] as const).map(([label, a, b]) => (
              <div key={label} className="rounded-xl bg-muted px-3 py-2">
                <p className="text-[11px] text-muted-foreground">{label}</p>
                <p className="text-lg font-bold tabular-nums">{b}</p>
                <p className={cn("text-[11px] font-semibold tabular-nums", b - a > 0 ? "text-good" : "text-muted-foreground")}>
                  {b - a > 0 ? `+${b - a}` : "±0"} dönemde
                </p>
              </div>
            ))}
          </div>
          <GroupedBars
            label="İlk 3, ilk 10 ve ilk 20'deki sorgu sayısı"
            series={["İlk 3", "İlk 10", "İlk 20"]}
            rows={vis.map((v) => ({ label: v.month, values: [v.top3, v.top10, v.top20] }))}
          />
        </Card>

        <Card title={inPeriod.length ? "Bu dönemde yapılanlar" : "Son yapılanlar"} action={<Link href={`${base}/gunluk`} className="text-xs text-primary hover:underline">İş günlüğü</Link>}>
          <ul>
            {done.map((w) => (
              <li key={w.id}>
                <WorkRow w={w} compact />
              </li>
            ))}
          </ul>
          <p className="mt-4 mb-1 text-xs font-semibold text-muted-foreground">Sıradakiler</p>
          <ul>
            {upcoming.map((w) => (
              <li key={w.id}>
                <WorkRow w={w} compact />
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Rakiplere göre görünürlük" action={<Link href={`${base}/rakipler`} className="inline-flex items-center gap-1 text-xs text-primary hover:underline">Karşılaştır <ArrowRight className="size-3" /></Link>}>
          <ul className="grid gap-3">
            {[...rivals].sort((a, b) => b.visibility - a.visibility).map((c) => (
              <li key={c.domain} className="grid gap-1">
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className={c.you ? "font-semibold" : ""}>
                    {c.domain}
                    {c.you ? <span className="ml-1.5 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">Siz</span> : null}
                  </span>
                  <span className="tabular-nums">%{Math.round((c.visibility / totalVis) * 100)}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div className={cn("h-full rounded-full", c.you ? "bg-primary" : "bg-muted-foreground/40")} style={{ width: `${(c.visibility / totalVis) * 100}%` }} />
                </div>
                <p className="text-[11px] text-muted-foreground tabular-nums">
                  {c.top10} sorgu ilk 10&apos;da · ~{compact(c.traffic)} aylık tıklama
                </p>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card title="Dikkat">
        <ul className="grid gap-4 md:grid-cols-3">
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
  );
}
