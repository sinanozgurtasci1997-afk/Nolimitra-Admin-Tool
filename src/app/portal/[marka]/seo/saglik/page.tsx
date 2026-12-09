import { Card, PageHead, Pill, SampleNote, scoreTone, Table, Td } from "@/components/portal/ui";
import { loadBrand, type BrandParams } from "@/lib/portal/route";
import { cwv, seoHealth, techIssues } from "@/lib/portal/sample";

export const instant = false;

const severity = { high: { tone: "bad", label: "Yüksek" }, medium: { tone: "warn", label: "Orta" }, low: { tone: "muted", label: "Düşük" } } as const;

export default async function SeoHealth({ params }: { params: BrandParams }) {
  await loadBrand(params);
  return (
    <div className="grid gap-6">
      <PageHead title="Site sağlığı" lead="Haftalık tarama ve Search Console bulguları. Her bulgunun kimde olduğu yazıyor." right={<SampleNote />} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {seoHealth().map((h) => (
          <Card key={h.key}>
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm text-muted-foreground">{h.label}</p>
              <Pill tone={scoreTone(h.score)}>{h.issues} sorun</Pill>
            </div>
            <p className="mt-2 text-3xl font-semibold tabular-nums">{h.score}</p>
            <p className="mt-1 text-xs text-muted-foreground">{h.note}</p>
          </Card>
        ))}
      </div>
      <Card title="Bulgular">
        <Table head={["Bulgu", "Alan", "Adet", "Önem", "Kimde"]}>
          {techIssues().map((i) => (
            <tr key={i.title}>
              <Td first>{i.title}</Td>
              <Td className="text-muted-foreground">{i.area}</Td>
              <Td>{i.count}</Td>
              <Td>
                <Pill tone={severity[i.severity].tone}>{severity[i.severity].label}</Pill>
              </Td>
              <Td>
                <Pill tone={i.owner === "us" ? "info" : "warn"}>{i.owner === "us" ? "Nolimitra düzeltiyor" : "Sizden bekleniyor"}</Pill>
              </Td>
            </tr>
          ))}
        </Table>
      </Card>
      <Card title="Core Web Vitals" action={<span className="text-xs text-muted-foreground">Gerçek kullanıcı verisi, 28 gün</span>}>
        <Table head={["Ölçü", "Mobil", "Masaüstü", "Hedef"]}>
          {cwv().map((r) => (
            <tr key={r.metric}>
              <Td first>{r.metric}</Td>
              <Td className={r.ok[0] ? "text-good" : "text-bad"}>{r.mobile}</Td>
              <Td className={r.ok[1] ? "text-good" : "text-bad"}>{r.desktop}</Td>
              <Td className="text-muted-foreground">{r.target}</Td>
            </tr>
          ))}
        </Table>
      </Card>
    </div>
  );
}
