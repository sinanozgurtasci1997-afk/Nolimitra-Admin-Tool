import Link from "next/link";
import { Bookmark, Eye, Heart, MessageCircle, Send } from "lucide-react";
import { bucket, compact, formatShort, nf, TrendChart } from "@/components/portal/charts";
import { Detail, ExpandHint } from "@/components/portal/detail";
import { MediaTile, PlatformMark, TYPE_LABEL } from "@/components/portal/media";
import { parsePlatform, PlatformFilter } from "@/components/portal/platform-filter";
import { PeriodBar } from "@/components/portal/period-bar";
import { Card, KpiCard, PageHead, Pill, SampleNote, Table, Td } from "@/components/portal/ui";
import { addDays, presets, resolvePeriod, type PeriodSearch } from "@/lib/portal/period";
import { loadBrand, type BrandParams } from "@/lib/portal/route";
import {
  audience,
  bestTimes,
  contentPillars,
  DATA_AS_OF,
  plannedPosts,
  posts,
  sliceRange,
  socialKpisRange,
  socialRivals,
  socialSeries,
  type Post,
  type PostType,
} from "@/lib/portal/sample";
import { cn } from "@/lib/utils";

export const instant = false;

function PostDetail({ p }: { p: Post }) {
  const reach = Math.round(p.views * 0.62);
  const engagement = p.likes + p.comments + p.saves + p.shares;
  const stats = [
    { icon: Eye, label: "Görüntülenme", value: p.views },
    { icon: Heart, label: "Beğeni", value: p.likes },
    { icon: MessageCircle, label: "Yorum", value: p.comments },
    { icon: Bookmark, label: "Kaydetme", value: p.saves },
    { icon: Send, label: "Paylaşım", value: p.shares },
  ];
  return (
    <div className="grid gap-6">
      <MediaTile hue={p.hue} type={p.type} caption={p.caption} ai={p.ai} className="mx-auto w-64" />
      <dl className="grid grid-cols-3 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl bg-muted p-3">
            <dt className="flex items-center gap-1 text-[11px] text-muted-foreground">
              <s.icon className="size-3.5" aria-hidden="true" /> {s.label}
            </dt>
            <dd className="mt-1 text-lg font-bold tabular-nums">{nf.format(s.value)}</dd>
          </div>
        ))}
        <div className="rounded-xl bg-primary/10 p-3">
          <dt className="text-[11px] text-primary">Etkileşim oranı</dt>
          <dd className="mt-1 text-lg font-bold text-primary tabular-nums">%{((engagement / reach) * 100).toLocaleString("tr-TR", { maximumFractionDigits: 1 })}</dd>
        </div>
      </dl>
      <p className="text-sm leading-6 text-muted-foreground">
        Erişim {nf.format(reach)} hesap. {p.type === "carousel" ? "Carousel'lerde kaydetme oranı hesap ortalamasının üstünde." : p.type === "reels" ? "Reels görüntülenmelerinin %71'i takipçi olmayan hesaplardan." : "Görsel gönderiler çoğunlukla takipçilere ulaşıyor."}
      </p>
    </div>
  );
}

export default async function SocialOverview({ params, searchParams }: { params: BrandParams; searchParams: Promise<PeriodSearch & { platform?: string | string[] }> }) {
  const brand = await loadBrand(params);
  const base = `/portal/${brand.slug}/sosyal`;
  const search = await searchParams;
  const platform = parsePlatform(search.platform);
  const series = socialSeries(brand, platform);
  const earliest = series.followers[0].date;
  const period = resolvePeriod(search, earliest);
  const kpis = socialKpisRange(brand, period.from, period.to, period.prevFrom, period.prevTo, platform);
  const periodQuery: Record<string, string> = period.key === "ozel" ? { donem: "ozel", bas: period.from, bit: period.to } : { donem: period.key };
  const where = platform === "tumu" ? "Instagram ve Facebook" : platform === "facebook" ? "Facebook" : "Instagram";
  const windowFrom = period.days < 14 ? addDays(period.to, -13) : period.from;
  const grain = Math.max(period.days, 14) > 45 ? "haftalık" : "günlük";
  const chart = {
    followers: sliceRange(series.followers, windowFrom, period.to).filter((_, i, a) => a.length <= 45 || i % 7 === 0),
    reach: bucket(sliceRange(series.reach, windowFrom, period.to)),
    views: bucket(sliceRange(series.views, windowFrom, period.to)),
  };

  const all = posts().filter((p) => platform === "tumu" || p.platforms.includes(platform));
  const best = [...all].sort((a, b) => b.views - a.views).slice(0, 4);
  const byType = (["reels", "carousel", "image"] as PostType[]).map((type) => {
    const list = all.filter((p) => p.type === type);
    return { type, avg: Math.round(list.reduce((t, p) => t + p.views, 0) / list.length), count: list.length };
  });
  const maxAvg = Math.max(...byType.map((t) => t.avg));
  const week = plannedPosts().filter((p) => p.status !== "published" && (platform === "tumu" || (p.platforms ?? ["instagram"]).includes(platform)));
  const times = bestTimes();
  const top = times.grid.flatMap((row, d) => row.map((v, h) => ({ v, d, h }))).sort((a, b) => b.v - a.v)[0];
  const aud = audience();
  const maxAge = Math.max(...aud.ages.flatMap((a) => [a.women, a.men]));
  const pillars = contentPillars();
  const maxPillar = Math.max(...pillars.map((p) => p.engagement));

  return (
    <div className="grid gap-6">
      <PageHead
        eyebrow={`${where} · ${platform === "facebook" ? `${brand.name} sayfası` : brand.instagram}`}
        title={`${where}: bu dönemde ${kpis[0].value.toLocaleString("tr-TR")} yeni takipçi`}
        lead="Meta hesap verisi; her gece güncellenir. Tümü seçiliyken iki platform toplanır."
        right={<SampleNote />}
      />
      <PeriodBar current={period.key} from={period.from} to={period.to} min={earliest} max={DATA_AS_OF} presets={presets(brand.startedOn, earliest)} keep={{ platform }}>
        <PlatformFilter base={base} current={platform} query={periodQuery} />
      </PeriodBar>

      <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-6">
        {kpis.map((kpi) => (
          <KpiCard key={kpi.label} kpi={kpi} prevLabel="önceki dönem" sinceLabel="ilk ay" />
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <Card title={`Erişim, ${grain}`} action={<span className="text-xs text-muted-foreground">Tıklayın, büyüsün</span>}>
          <Detail
            title={`${where} ayrıntısı`}
            subtitle={`${formatShort(windowFrom)} – ${formatShort(period.to)}`}
            triggerClassName="group block w-full cursor-zoom-in"
            triggerLabel="Grafiği büyüt"
            tabs={[
              { key: "reach", label: "Erişim", content: <TrendChart points={chart.reach} label="Erişim" width={1000} height={340} /> },
              { key: "views", label: "Görüntülenme", content: <TrendChart points={chart.views} label="Görüntülenme" width={1000} height={340} /> },
              { key: "followers", label: "Takipçi", content: <TrendChart points={chart.followers} label="Takipçi" invert={false} width={1000} height={340} /> },
            ]}
            trigger={
              <>
                <TrendChart points={chart.reach} label={`Erişim, ${grain}`} />
                <span className="mt-2 flex justify-end">
                  <ExpandHint />
                </span>
              </>
            }
          />
        </Card>
        <Card title="En iyi paylaşım saatleri" action={<span className="text-xs text-muted-foreground">ort. etkileşim</span>}>
          <div className="grid grid-cols-[32px_repeat(8,1fr)] gap-1 text-[10px]">
            <span />
            {times.slots.map((s) => (
              <span key={s} className="text-center text-muted-foreground tabular-nums">{s}</span>
            ))}
            {times.days.map((d, di) => (
              <div key={d} className="contents">
                <span className="self-center text-muted-foreground">{d}</span>
                {times.grid[di].map((v, hi) => (
                  <span
                    key={hi}
                    title={`${d} ${times.slots[hi]}:00 · ${v}`}
                    className={cn("aspect-square rounded", di === top.d && hi === top.h && "ring-2 ring-foreground")}
                    style={{ background: `oklch(0.52 0.16 262 / ${0.08 + (v / 100) * 0.85})` }}
                  />
                ))}
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            En iyi saat: <span className="font-semibold text-foreground">{times.days[top.d]} {times.slots[top.h]}:00</span>. Planlayıcı önerileri buna göre yapılır.
          </p>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Format karşılaştırması" action={<span className="text-xs text-muted-foreground">gönderi başı görüntülenme</span>}>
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
                <p className="text-xs text-muted-foreground">{t.count} gönderi</p>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="İçerik temaları" action={<span className="text-xs text-muted-foreground">etkileşim oranı</span>}>
          <ul className="grid gap-4">
            {pillars.map((p) => (
              <li key={p.name} className="grid gap-1.5">
                <div className="flex items-baseline justify-between text-sm">
                  <span className="font-medium">{p.name}</span>
                  <span className="tabular-nums">%{p.engagement.toLocaleString("tr-TR")}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-[oklch(0.58_0.2_350)]" style={{ width: `${(p.engagement / maxPillar) * 100}%` }} />
                </div>
                <p className="text-xs text-muted-foreground">
                  {p.posts} gönderi · ort. {compact(p.reach)} erişim
                </p>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Kitle">
          <div className="grid gap-1.5">
            {aud.ages.map((a) => (
              <div key={a.label} className="grid grid-cols-[44px_1fr_1fr] items-center gap-1.5 text-xs">
                <span className="text-muted-foreground tabular-nums">{a.label}</span>
                <div className="flex justify-end">
                  <div className="h-3 rounded-l bg-[oklch(0.58_0.2_350/0.7)]" style={{ width: `${(a.women / maxAge) * 100}%` }} title={`Kadın %${a.women}`} />
                </div>
                <div className="h-3 rounded-r bg-primary/70" style={{ width: `${(a.men / maxAge) * 100}%` }} title={`Erkek %${a.men}`} />
              </div>
            ))}
            <div className="mt-1 flex justify-center gap-4 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1"><span className="size-2 rounded-sm bg-[oklch(0.58_0.2_350/0.7)]" />Kadın</span>
              <span className="inline-flex items-center gap-1"><span className="size-2 rounded-sm bg-primary/70" />Erkek</span>
            </div>
          </div>
          <ul className="mt-4 grid gap-1.5 border-t pt-3">
            {aud.cities.map((c) => (
              <li key={c.city} className="flex justify-between text-sm">
                <span>{c.city}</span>
                <span className="text-muted-foreground tabular-nums">%{c.share}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
        <Card title="En iyi gönderiler" action={<Link href={`${base}/postlar`} className="text-xs text-primary hover:underline">Tüm gönderiler</Link>}>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {best.map((p) => (
              <Detail
                key={p.id}
                variant="drawer"
                title={p.caption}
                subtitle={`${TYPE_LABEL[p.type]} · ${formatShort(p.date)}`}
                triggerClassName="group grid gap-2"
                trigger={
                  <>
                    <span className="relative">
                      <MediaTile hue={p.hue} type={p.type} caption={p.caption} ai={p.ai} className="transition group-hover:-translate-y-0.5 group-hover:shadow-md" />
                      <span className="absolute top-8 right-2 flex flex-col gap-1">
                        {p.platforms.map((pl) => (
                          <PlatformMark key={pl} platform={pl} className="size-4 text-[8px] ring-1 ring-white" />
                        ))}
                      </span>
                    </span>
                    <span className="flex justify-between text-xs text-muted-foreground tabular-nums">
                      <span>{compact(p.views)} görüntülenme</span>
                      <span>{formatShort(p.date).replace(/ \d{4}$/, "")}</span>
                    </span>
                  </>
                }
              >
                <PostDetail p={p} />
              </Detail>
            ))}
          </div>
        </Card>
        <Card title="Bu hafta" action={<Link href={`${base}/planlayici`} className="text-xs text-primary hover:underline">Planlayıcı</Link>}>
          <ul className="divide-y">
            {week.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 truncate text-sm">
                    {(p.platforms ?? ["instagram"]).map((pl) => (
                      <PlatformMark key={pl} platform={pl} className="size-4 text-[8px]" />
                    ))}
                    <span className="truncate">{p.caption}</span>
                  </p>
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

      <Card title="Rakip hesaplar (Instagram)">
        <Table head={["Hesap", "Takipçi", "Büyüme (30 gün)", "Haftalık gönderi", "Etkileşim oranı"]}>
          {socialRivals(brand).map((r) => (
            <tr key={r.handle} className={r.you ? "bg-primary/5" : undefined}>
              <Td first className={r.you ? "font-semibold" : "font-medium"}>
                {r.handle} {r.you ? <Pill tone="info">Siz</Pill> : null}
              </Td>
              <Td>{nf.format(r.followers)}</Td>
              <Td>%{r.growth.toLocaleString("tr-TR")}</Td>
              <Td>{r.postsPerWeek.toLocaleString("tr-TR")}</Td>
              <Td>%{r.engagement.toLocaleString("tr-TR")}</Td>
            </tr>
          ))}
        </Table>
      </Card>
    </div>
  );
}
