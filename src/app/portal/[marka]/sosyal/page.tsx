import Link from "next/link";
import { compact, formatShort, TrendChart } from "@/components/portal/charts";
import { MediaTile, TYPE_LABEL } from "@/components/portal/media";
import { Card, KpiCard, PageHead, Pill, SampleNote } from "@/components/portal/ui";
import { loadBrand, type BrandParams } from "@/lib/portal/route";
import { plannedPosts, posts, socialKpis, socialSeries, type PostType } from "@/lib/portal/sample";

export const instant = false;

export default async function SocialOverview({ params }: { params: BrandParams }) {
  const brand = await loadBrand(params);
  const base = `/portal/${brand.slug}/sosyal`;
  const kpis = socialKpis(brand);
  const series = socialSeries(brand);
  const all = posts();
  const best = [...all].sort((a, b) => b.views - a.views).slice(0, 3);
  const byType = (["reels", "carousel", "image"] as PostType[]).map((type) => {
    const list = all.filter((p) => p.type === type);
    return { type, avg: Math.round(list.reduce((t, p) => t + p.views, 0) / list.length), count: list.length };
  });
  const maxAvg = Math.max(...byType.map((t) => t.avg));
  const week = plannedPosts().filter((p) => p.status !== "published");
  const gained = kpis[0].value - kpis[0].previous;

  return (
    <div className="grid gap-6">
      <PageHead
        eyebrow={`Instagram · ${brand.instagram}`}
        title={`Son 28 günde ${gained.toLocaleString("tr-TR")} yeni takipçi`}
        lead="Profesyonel hesap verisi; her gece güncellenir. Değişimler önceki 28 güne ve 6 ay öncesine göre."
        right={<SampleNote />}
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <KpiCard key={kpi.label} kpi={kpi} sinceLabel="6 ay öncesine göre" />
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <Card title="Takipçi, günlük">
          <TrendChart points={series.followers} label="Günlük takipçi sayısı, son 6 ay" invert={false} />
        </Card>
        <Card title="Format karşılaştırması" action={<span className="text-xs text-muted-foreground">post başı ort. görüntülenme</span>}>
          <ul className="grid gap-4">
            {byType.map((t) => (
              <li key={t.type} className="grid gap-1.5">
                <div className="flex items-baseline justify-between text-sm">
                  <span className="font-medium">{TYPE_LABEL[t.type]}</span>
                  <span className="tabular-nums">{compact(t.avg)}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${(t.avg / maxAvg) * 100}%` }} />
                </div>
                <p className="text-xs text-muted-foreground">{t.count} post</p>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
        <Card title="En iyi 3 post, son 6 hafta" action={<Link href={`${base}/postlar`} className="text-xs text-primary hover:underline">Tüm postlar</Link>}>
          <div className="grid gap-4 sm:grid-cols-3">
            {best.map((p) => (
              <figure key={p.id} className="grid gap-2">
                <MediaTile hue={p.hue} type={p.type} caption={p.caption} ai={p.ai} />
                <figcaption className="flex justify-between text-xs text-muted-foreground tabular-nums">
                  <span>{compact(p.views)} görüntülenme</span>
                  <span>{formatShort(p.date)}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </Card>
        <Card title="Bu hafta" action={<Link href={`${base}/planlayici`} className="text-xs text-primary hover:underline">Planlayıcı</Link>}>
          <ul className="divide-y">
            {week.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="truncate text-sm">{p.caption}</p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {formatShort(p.date)} · {p.time} · {TYPE_LABEL[p.type]}
                  </p>
                </div>
                <Pill tone={p.status === "review" ? "warn" : p.status === "scheduled" ? "info" : "muted"}>
                  {p.status === "review" ? "Onayınızda" : p.status === "scheduled" ? "Zamanlandı" : "Taslak"}
                </Pill>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
