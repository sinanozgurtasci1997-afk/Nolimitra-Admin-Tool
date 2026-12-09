import { compact, MultiTrend, nf } from "@/components/portal/charts";
import { PeriodBar } from "@/components/portal/period-bar";
import { Card, PageHead, Pill, SampleNote, Table, Td } from "@/components/portal/ui";
import { presets, resolvePeriod, type PeriodSearch } from "@/lib/portal/period";
import { loadBrand, type BrandParams } from "@/lib/portal/route";
import { competitors, competitorSeries, contentGaps, DATA_AS_OF, keywordBattles, seoSeries } from "@/lib/portal/sample";
import { cn } from "@/lib/utils";

export const instant = false;

function posTone(p: number | null): string {
  if (p === null) return "text-muted-foreground";
  if (p <= 3) return "bg-good/15 text-good font-semibold";
  if (p <= 10) return "bg-primary/10 text-primary font-medium";
  return "text-muted-foreground";
}

const moves = [
  { domain: "rakip-ajans-a.com", date: "2026-12-05", what: "Yeni sayfa: \"Yerel SEO hizmeti\"", note: "\"yerel seo\" sorgusunda 5. sıraya girdi." },
  { domain: "rakip-ajans-b.com", date: "2026-12-01", what: "Fiyat sayfasını yeniledi", note: "\"seo fiyatları 2026\" sorgusunda 3. sıraya çıktı; bizim düşüşümüzle aynı hafta." },
  { domain: "rakip-ajans-a.com", date: "2026-11-22", what: "14 yeni backlink (sektör haber siteleri)", note: "Otorite puanı 42'den 44'e." },
  { domain: "rakip-ajans-c.com", date: "2026-11-18", what: "WordPress SEO rehberi yayınladı", note: "\"wordpress seo hizmeti\" sorgusunda bizi geçti (6 > 9)." },
];

export default async function SeoCompetitors({ params, searchParams }: { params: BrandParams; searchParams: Promise<PeriodSearch> }) {
  const brand = await loadBrand(params);
  const earliest = seoSeries(brand).clicks[0].date;
  const period = resolvePeriod(await searchParams, earliest);
  const rivals = competitors(brand);
  const series = competitorSeries(brand, period.from, period.to);
  const battles = keywordBattles();
  const head = ["Sorgu", "Aylık arama", ...rivals.map((c) => (c.you ? "Siz" : c.domain.replace(".com", "")))];
  const maxAuth = Math.max(...rivals.map((c) => c.authority));
  const maxLinks = Math.max(...rivals.map((c) => c.backlinks));
  const wins = battles.filter((b) => b.positions[0] !== null && b.positions.slice(1).every((p) => p === null || (b.positions[0] as number) < p)).length;

  return (
    <div className="grid gap-6">
      <PageHead
        title="Rakip karşılaştırması"
        lead={`Aynı sorgularda yarıştığımız 3 site. ${battles.length} ortak sorgunun ${wins} tanesinde en üstteyiz.`}
        right={<SampleNote />}
      />
      <PeriodBar current={period.key} from={period.from} to={period.to} min={earliest} max={DATA_AS_OF} presets={presets(brand.startedOn, earliest)} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {rivals.map((c) => (
          <article key={c.domain} className={cn("rounded-2xl border bg-card p-4", c.you && "border-primary/40 ring-1 ring-primary/20")}>
            <p className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className="truncate">{c.domain}</span>
              {c.you ? <Pill tone="info">Siz</Pill> : null}
            </p>
            <p className="mt-1.5 text-2xl font-bold tabular-nums">{c.visibility.toLocaleString("tr-TR")}</p>
            <p className="text-xs text-muted-foreground">görünürlük skoru</p>
            <dl className="mt-3 grid grid-cols-3 gap-2 text-xs">
              <div>
                <dt className="text-muted-foreground">İlk 10</dt>
                <dd className="font-semibold tabular-nums">{c.top10}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Tıklama</dt>
                <dd className="font-semibold tabular-nums">{compact(c.traffic)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Otorite</dt>
                <dd className="font-semibold tabular-nums">{c.authority}</dd>
              </div>
            </dl>
          </article>
        ))}
      </div>

      <Card title="Görünürlük skoru, seçili dönem" action={<span className="text-xs text-muted-foreground">yüksek daha iyi</span>}>
        <MultiTrend label="Rakiplerle görünürlük skoru" series={series.map((s) => ({ name: s.you ? `${s.domain} (siz)` : s.domain, points: s.points, hue: s.hue, strong: s.you }))} />
      </Card>

      <Card title="Ortak sorgularda sıralar" action={<span className="text-xs text-muted-foreground">– : ilk 100&apos;de yok</span>}>
        <Table head={head}>
          {battles.map((b) => (
            <tr key={b.query}>
              <Td first className="font-medium">{b.query}</Td>
              <Td>{nf.format(b.volume)}</Td>
              {b.positions.map((p, i) => (
                <Td key={i}>
                  <span className={cn("inline-flex min-w-8 justify-center rounded-md px-1.5 py-0.5 tabular-nums", posTone(p))}>{p ?? "–"}</span>
                </Td>
              ))}
            </tr>
          ))}
        </Table>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Otorite ve backlink">
          <ul className="grid gap-4">
            {rivals.map((c) => (
              <li key={c.domain} className="grid gap-1.5">
                <p className={cn("text-sm", c.you && "font-semibold")}>{c.domain}</p>
                <div className="grid grid-cols-[70px_1fr_52px] items-center gap-2 text-xs">
                  <span className="text-muted-foreground">Otorite</span>
                  <div className="h-2 rounded-full bg-muted">
                    <div className={cn("h-full rounded-full", c.you ? "bg-primary" : "bg-muted-foreground/40")} style={{ width: `${(c.authority / maxAuth) * 100}%` }} />
                  </div>
                  <span className="text-right tabular-nums">{c.authority}</span>
                  <span className="text-muted-foreground">Backlink</span>
                  <div className="h-2 rounded-full bg-muted">
                    <div className={cn("h-full rounded-full", c.you ? "bg-primary" : "bg-muted-foreground/40")} style={{ width: `${(c.backlinks / maxLinks) * 100}%` }} />
                  </div>
                  <span className="text-right tabular-nums">{nf.format(c.backlinks)}</span>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[11px] text-muted-foreground">Backlink takibi ek hizmet olarak açılır; veriler bağlı kaynaktan gelir.</p>
        </Card>
        <Card title="Rakiplerin son hamleleri">
          <ul className="grid gap-4">
            {moves.map((m) => (
              <li key={m.what} className="grid gap-0.5">
                <p className="text-xs text-muted-foreground">
                  {m.domain} · {m.date.slice(8, 10)}.{m.date.slice(5, 7)}
                </p>
                <p className="text-sm font-medium">{m.what}</p>
                <p className="text-xs text-muted-foreground">{m.note}</p>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card title="Rakiplerin olup bizde olmayan konular">
        <Table head={["Konu", "Arama hacmi", "Kaç rakipte var", "Planımız"]}>
          {contentGaps().map((g) => (
            <tr key={g.topic}>
              <Td first className="font-medium">{g.topic}</Td>
              <Td>{g.volume}</Td>
              <Td>{g.competitors}</Td>
              <Td>{g.plan}</Td>
            </tr>
          ))}
        </Table>
      </Card>
    </div>
  );
}
