import { TrendChart, nf, weekly } from "@/components/portal/charts";
import { Card, Delta, PageHead, SampleNote, Table, Td } from "@/components/portal/ui";
import { loadBrand, type BrandParams } from "@/lib/portal/route";
import { seoSeries, topPages, topQueries } from "@/lib/portal/sample";

export const instant = false;

export default async function SeoPerformance({ params }: { params: BrandParams }) {
  const brand = await loadBrand(params);
  const series = seoSeries(brand);
  const queries = topQueries();
  return (
    <div className="grid gap-6">
      <PageHead title="Arama performansı" lead="Search Console'daki sorgu ve sayfalar, son 28 gün. Değişim önceki 28 güne göre." right={<SampleNote />} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Gösterim, haftalık">
          <TrendChart points={weekly(series.impressions)} label="Haftalık gösterim" width={480} />
        </Card>
        <Card title="Ortalama pozisyon, haftalık" action={<span className="text-xs text-muted-foreground">yukarı daha iyi</span>}>
          <TrendChart points={weekly(series.position, "avg")} label="Haftalık ortalama pozisyon" invert width={480} />
        </Card>
      </div>
      <Card title="Sorgular">
        <Table head={["Sorgu", "Tıklama", "Gösterim", "TO", "Pozisyon", "Pozisyon değişimi"]}>
          {queries.map((q) => (
            <tr key={q.query}>
              <Td first className="font-medium">{q.query}</Td>
              <Td>{nf.format(q.clicks)}</Td>
              <Td>{nf.format(q.impressions)}</Td>
              <Td>%{q.ctr.toLocaleString("tr-TR")}</Td>
              <Td>{q.position.toLocaleString("tr-TR")}</Td>
              <Td>
                <Delta value={q.position} previous={q.position + q.change} unit="pos" lowerIsBetter suffix="" />
              </Td>
            </tr>
          ))}
        </Table>
      </Card>
      <Card title="Sayfalar">
        <Table head={["Sayfa", "Tıklama", "Değişim"]}>
          {topPages().map((p) => (
            <tr key={p.path}>
              <Td first className="font-mono text-xs">{p.path}</Td>
              <Td>{nf.format(p.clicks)}</Td>
              <Td>
                <Delta value={100 + p.change} previous={100} suffix="" />
              </Td>
            </tr>
          ))}
        </Table>
      </Card>
    </div>
  );
}
