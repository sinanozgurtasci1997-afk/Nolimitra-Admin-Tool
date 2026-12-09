import { nf } from "@/components/portal/charts";
import { Card, PageHead, SampleNote, Table, Td } from "@/components/portal/ui";
import { loadBrand, type BrandParams } from "@/lib/portal/route";
import { contentGaps, internalLinks, opportunities } from "@/lib/portal/sample";

export const instant = false;

export default async function SeoOpportunities({ params }: { params: BrandParams }) {
  await loadBrand(params);
  return (
    <div className="grid gap-6">
      <PageHead title="Fırsatlar" lead="İlk sayfaya en yakın sorgular, rakiplerin yazıp sizin yazmadığınız konular ve iç link önerileri." right={<SampleNote />} />
      <Card title="Az kaldı: 11-20. sıradaki sorgular">
        <Table head={["Sorgu", "Pozisyon", "Gösterim", "Sayfa", "Plan"]}>
          {opportunities().map((o) => (
            <tr key={o.query}>
              <Td first className="font-medium">{o.query}</Td>
              <Td>{o.position.toLocaleString("tr-TR")}</Td>
              <Td>{nf.format(o.impressions)}</Td>
              <Td className="font-mono text-xs">{o.page}</Td>
              <Td className="text-left">{o.action}</Td>
            </tr>
          ))}
        </Table>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="İçerik boşlukları">
          <ul className="divide-y">
            {contentGaps().map((g) => (
              <li key={g.topic} className="py-3 first:pt-0 last:pb-0">
                <p className="text-sm font-medium">{g.topic}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Arama hacmi: {g.volume} · {g.competitors} rakip yazmış · {g.plan}
                </p>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="İç link önerileri">
          <ul className="divide-y">
            {internalLinks().map((l) => (
              <li key={l.from + l.to} className="py-3 text-sm first:pt-0 last:pb-0">
                <span className="font-mono text-xs">{l.from}</span>
                <span className="mx-2 text-muted-foreground">→</span>
                <span className="font-mono text-xs">{l.to}</span>
                <p className="mt-0.5 text-xs text-muted-foreground">Bağlantı metni: “{l.anchor}”</p>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
