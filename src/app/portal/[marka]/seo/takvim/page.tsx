import { formatShort } from "@/components/portal/charts";
import { Card, PageHead, Pill, SampleNote } from "@/components/portal/ui";
import { loadBrand, type BrandParams } from "@/lib/portal/route";
import { contentCalendar } from "@/lib/portal/sample";

export const instant = false;

const status = {
  idea: { tone: "muted", label: "Fikir" },
  draft: { tone: "info", label: "Taslak" },
  review: { tone: "warn", label: "Onayınızda" },
  published: { tone: "good", label: "Yayında" },
} as const;

export default async function SeoCalendar({ params }: { params: BrandParams }) {
  await loadBrand(params);
  return (
    <div className="grid gap-6">
      <PageHead title="İçerik takvimi" lead="Blog yazıları: konu, hedef sorgu ve durum. Taslak hazır olunca onayınıza gelir." right={<SampleNote />} />
      <Card>
        <ol className="relative grid gap-5 border-l pl-6">
          {contentCalendar().map((c) => (
            <li key={c.title} className="relative">
              <span className="absolute top-1.5 -left-[29px] size-2.5 rounded-full border-2 border-card bg-primary" aria-hidden="true" />
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm font-medium">{c.title}</p>
                <Pill tone={status[c.status].tone}>{status[c.status].label}</Pill>
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                <span className="tabular-nums">{formatShort(c.date)}</span> · hedef sorgu “{c.keyword}”
              </p>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}
