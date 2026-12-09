import Link from "next/link";
import { WorkRow } from "@/components/portal/work";
import { Card, PageHead, SampleNote } from "@/components/portal/ui";
import { loadBrand, type BrandParams } from "@/lib/portal/route";
import { seoWork } from "@/lib/portal/sample";

export const instant = false;

export default async function SeoLog({ params }: { params: BrandParams }) {
  const brand = await loadBrand(params);
  const work = [...seoWork()].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div className="grid gap-6">
      <PageHead
        title="İş günlüğü"
        lead="Ekibimizin sizin için yaptığı her iş. Ayrıntısını görmek için bir işe tıklayın."
        right={<SampleNote />}
      />
      <Card action={<Link href={`/portal/${brand.slug}/raporlar`} className="text-xs text-primary hover:underline">Aylık raporlar</Link>} title="Kayıtlar">
        <ul className="grid gap-0.5">
          {work.map((w) => (
            <li key={w.id}>
              <WorkRow w={w} />
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
