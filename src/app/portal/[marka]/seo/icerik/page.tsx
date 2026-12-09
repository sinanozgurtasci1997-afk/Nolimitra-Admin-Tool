import { Card, PageHead, Pill, SampleNote } from "@/components/portal/ui";
import { loadBrand, type BrandParams } from "@/lib/portal/route";
import { metaRows } from "@/lib/portal/sample";

export const instant = false;

const issue = { missing: "Eksik", long: "Uzun", duplicate: "Kopya" } as const;
const status = {
  pending: { tone: "warn", label: "Uzman onayında" },
  approved: { tone: "info", label: "Onaylandı, sırada" },
  applied: { tone: "good", label: "Sitede" },
} as const;

export default async function SeoContent({ params }: { params: BrandParams }) {
  await loadBrand(params);
  const rows = metaRows();
  return (
    <div className="grid gap-6">
      <PageHead
        title="İçerik ve meta"
        lead="Eksik, kopya ya da uzun meta başlıklar ve önerilerimiz. Öneriler Nolimitra uzmanı onayladıktan sonra sitenize yazılır."
        right={<SampleNote />}
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <Card><p className="text-sm text-muted-foreground">Eksik</p><p className="mt-1 text-2xl font-semibold">9</p></Card>
        <Card><p className="text-sm text-muted-foreground">Uzun</p><p className="mt-1 text-2xl font-semibold">8</p></Card>
        <Card><p className="text-sm text-muted-foreground">Kopya</p><p className="mt-1 text-2xl font-semibold">5</p></Card>
      </div>
      <Card title="Meta başlık önerileri">
        <ul className="divide-y">
          {rows.map((r) => (
            <li key={r.id} className="grid gap-3 py-4 first:pt-0 last:pb-0 md:grid-cols-[220px_1fr_auto] md:items-start">
              <div>
                <p className="font-mono text-xs">{r.path}</p>
                <div className="mt-1.5">
                  <Pill>{issue[r.issue]}</Pill>
                </div>
              </div>
              <div className="grid gap-2 text-sm">
                <p className="text-muted-foreground">
                  <span className="mr-1.5 text-xs">Şimdi</span>
                  {r.current ? <span className="line-through decoration-muted-foreground/50">{r.current}</span> : <em>boş</em>}
                </p>
                <p>
                  <span className="mr-1.5 text-xs text-muted-foreground">Öneri</span>
                  {r.suggestion}
                  <span className="ml-2 text-xs text-muted-foreground tabular-nums">{r.suggestion.length} karakter</span>
                </p>
              </div>
              <Pill tone={status[r.status].tone}>{status[r.status].label}</Pill>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
