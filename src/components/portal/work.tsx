import { ChevronRight, CircleCheck, CircleDashed, Clock } from "lucide-react";
import { formatShort } from "@/components/portal/charts";
import { Detail } from "@/components/portal/detail";
import { Pill } from "@/components/portal/ui";
import type { WorkItem } from "@/lib/portal/sample";

export const WORK_STATUS = {
  done: { tone: "good", label: "Tamamlandı", icon: CircleCheck },
  doing: { tone: "info", label: "Sürüyor", icon: Clock },
  next: { tone: "muted", label: "Planlandı", icon: CircleDashed },
} as const;

function WorkBody({ w }: { w: WorkItem }) {
  const s = WORK_STATUS[w.status];
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap gap-2">
        <Pill tone={s.tone}>{s.label}</Pill>
        <Pill tone="info">{w.area}</Pill>
      </div>
      <dl className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <dt className="text-xs text-muted-foreground">Tarih</dt>
          <dd className="mt-0.5 font-medium tabular-nums">{formatShort(w.date)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Sorumlu</dt>
          <dd className="mt-0.5 font-medium">{w.owner}</dd>
        </div>
      </dl>
      <section>
        <h3 className="text-xs font-semibold text-muted-foreground uppercase">{w.status === "done" ? "Ne yapıldı" : "Plan"}</h3>
        <p className="mt-1.5 text-sm leading-6">{w.note}</p>
        <ol className="mt-3 grid gap-2">
          {w.steps.map((step, i) => (
            <li key={step} className="flex gap-3 text-sm">
              <span className="grid size-5 shrink-0 place-items-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">{i + 1}</span>
              {step}
            </li>
          ))}
        </ol>
      </section>
      {w.pages.length ? (
        <section>
          <h3 className="text-xs font-semibold text-muted-foreground uppercase">Etkilenen sayfalar</h3>
          <ul className="mt-2 grid gap-1.5">
            {w.pages.map((p) => (
              <li key={p} className="rounded-lg bg-muted px-3 py-2 font-mono text-xs">{p}</li>
            ))}
          </ul>
        </section>
      ) : null}
      <section className="rounded-xl border border-primary/20 bg-primary/5 p-4">
        <h3 className="text-xs font-semibold text-primary uppercase">{w.status === "done" ? "Sonuç" : "Hedef"}</h3>
        <p className="mt-1 text-sm leading-6">{w.impact}</p>
      </section>
    </div>
  );
}

/** Tıklanınca sağdan ayrıntı paneli açan iş satırı. */
export function WorkRow({ w, compact = false }: { w: WorkItem; compact?: boolean }) {
  const s = WORK_STATUS[w.status];
  const Icon = s.icon;
  return (
    <Detail
      variant="drawer"
      title={w.title}
      subtitle={`${w.area} · ${formatShort(w.date)}`}
      triggerClassName="group -mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-lg px-2 py-2 hover:bg-muted"
      trigger={
        <>
          <Icon className={s.tone === "good" ? "size-4 shrink-0 text-good" : s.tone === "info" ? "size-4 shrink-0 text-primary" : "size-4 shrink-0 text-muted-foreground"} aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium">{w.title}</span>
            {compact ? null : <span className="block truncate text-xs text-muted-foreground">{w.note}</span>}
          </span>
          <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{formatShort(w.date).replace(/ \d{4}$/, "")}</span>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground group-hover:text-foreground" aria-hidden="true" />
        </>
      }
    >
      <WorkBody w={w} />
    </Detail>
  );
}
