import Link from "next/link";
import { formatShort } from "@/components/portal/charts";
import { Card, PageHead, Pill, SampleNote } from "@/components/portal/ui";
import { loadBrand, type BrandParams } from "@/lib/portal/route";
import { seoWork } from "@/lib/portal/sample";

export const instant = false;

const status = { done: { tone: "good", label: "Tamam" }, doing: { tone: "info", label: "Sürüyor" }, next: { tone: "muted", label: "Planlandı" } } as const;

export default async function SeoLog({ params }: { params: BrandParams }) {
  const brand = await loadBrand(params);
  const work = [...seoWork()].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div className="grid gap-6">
      <PageHead
        title="İş günlüğü"
        lead="Ekibimizin sizin için yaptığı her iş. Panomuzda tamamlanan kart buraya kendiliğinden düşer."
        right={<SampleNote />}
      />
      <Card action={<Link href={`/portal/${brand.slug}/raporlar`} className="text-xs text-primary hover:underline">Aylık raporlar</Link>} title="Kayıtlar">
        <ul className="divide-y">
          {work.map((w) => (
            <li key={w.title} className="grid gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[110px_1fr_auto] sm:items-baseline sm:gap-4">
              <span className="text-xs text-muted-foreground tabular-nums">{formatShort(w.date)}</span>
              <div>
                <p className="text-sm font-medium">{w.title}</p>
                <p className="text-xs text-muted-foreground">{w.note}</p>
              </div>
              <Pill tone={status[w.status].tone}>{status[w.status].label}</Pill>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
