import { MediaTile, TYPE_LABEL } from "@/components/portal/media";
import { PageHead, Pill, SampleNote } from "@/components/portal/ui";
import { loadBrand, type BrandParams } from "@/lib/portal/route";
import { plannedPosts } from "@/lib/portal/sample";

export const instant = false;

const DAYS = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
const status = {
  draft: { tone: "muted", label: "Taslak" },
  review: { tone: "warn", label: "Onayınızda" },
  scheduled: { tone: "info", label: "Zamanlandı" },
  published: { tone: "good", label: "Yayında" },
} as const;

function weekOf(monday: string) {
  return DAYS.map((label, i) => {
    const d = new Date(`${monday}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + i);
    return { label, date: d.toISOString().slice(0, 10) };
  });
}

export default async function SocialPlanner({ params }: { params: BrandParams }) {
  await loadBrand(params);
  const planned = plannedPosts();
  const week = weekOf("2026-12-07");
  return (
    <div className="grid gap-6">
      <PageHead
        title="Planlayıcı"
        lead="Taslak → onayınız → zamanlandı → yayında. Onayladığınız post seçtiğiniz saatte Instagram'a bizim uygulamadan gider."
        right={<SampleNote />}
      />
      <div className="flex flex-wrap gap-2">
        {Object.values(status).map((s) => (
          <Pill key={s.label} tone={s.tone}>{s.label}</Pill>
        ))}
      </div>
      <div className="grid gap-3 overflow-x-auto pb-2 md:grid-cols-7">
        {week.map((day) => {
          const items = planned.filter((p) => p.date === day.date);
          return (
            <section key={day.date} className="min-h-48 rounded-2xl border bg-card p-3">
              <header className="mb-3 flex items-baseline justify-between">
                <span className="text-sm font-medium">{day.label}</span>
                <span className="text-xs text-muted-foreground tabular-nums">{Number(day.date.slice(8))} Ara</span>
              </header>
              <ul className="grid gap-3">
                {items.map((p) => (
                  <li key={p.id} className="grid gap-1.5">
                    <MediaTile hue={p.hue} type={p.type} className="rounded-lg" />
                    <p className="text-xs leading-4 font-medium">{p.caption}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {p.time} · {TYPE_LABEL[p.type]}
                    </p>
                    <Pill tone={status[p.status].tone}>{status[p.status].label}</Pill>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
