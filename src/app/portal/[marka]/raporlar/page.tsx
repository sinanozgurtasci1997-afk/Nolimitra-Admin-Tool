import Link from "next/link";
import { Download } from "lucide-react";
import { formatShort } from "@/components/portal/charts";
import { Card, PageHead } from "@/components/portal/ui";
import { loadBrand, type BrandParams } from "@/lib/portal/route";
import { reports } from "@/lib/portal/sample";
import { cn } from "@/lib/utils";

export const instant = false;

export default async function Reports({ params, searchParams }: { params: BrandParams; searchParams: Promise<{ ay?: string }> }) {
  const brand = await loadBrand(params);
  const { ay } = await searchParams;
  const all = reports();
  const report = all.find((r) => r.key === ay) ?? all[0];
  const metrics = report.metrics.filter((m) => brand.modules[m.area]);
  return (
    <div className="grid gap-6">
      <PageHead title="Raporlar" lead="Her ayın ilk iş günü, uzman notuyla." />
      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <Card title="Arşiv" className="h-fit">
          <ul className="grid gap-1">
            {all.map((r) => {
              const on = r.key === report.key;
              return (
                <li key={r.key}>
                  <Link
                    href={`/portal/${brand.slug}/raporlar?ay=${r.key}`}
                    scroll={false}
                    aria-current={on ? "page" : undefined}
                    className={cn("block rounded-xl px-3 py-2.5 transition", on ? "bg-primary/10 text-primary" : "hover:bg-muted")}
                  >
                    <span className={cn("block text-sm", on && "font-semibold")}>{r.month}</span>
                    <span className="block truncate text-sm text-muted-foreground">{r.summary}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
        <article className="grid content-start gap-6 rounded-2xl border bg-card p-6 shadow-sm md:p-8" aria-label={`${report.month} raporu`}>
          <header className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold">{report.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{brand.name} · {report.month}</p>
            </div>
            <button type="button" disabled title="PDF yakında" className="inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-sm disabled:opacity-60">
              <Download className="size-4" aria-hidden="true" /> PDF
            </button>
          </header>
          {metrics.length ? (
            <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {metrics.map((m) => (
                <div key={m.label} className="rounded-xl bg-muted/60 p-4">
                  <p className="text-sm text-muted-foreground">{m.label}</p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums">{m.value}</p>
                  <p className={cn("text-sm tabular-nums", m.good ? "text-good" : "text-bad")}>{m.change}</p>
                </div>
              ))}
            </section>
          ) : null}
          <section className="grid gap-2">
            <h3 className="font-semibold">Uzman notu</h3>
            <p className="leading-7">{report.note}</p>
          </section>
          <section className="grid gap-2">
            <h3 className="font-semibold">Bu ay yapılanlar</h3>
            <ul className="divide-y rounded-xl border">
              {report.done.map((w) => (
                <li key={w.title} className="flex items-center justify-between gap-3 px-4 py-3">
                  <span>{w.title}</span>
                  <span className="shrink-0 text-sm text-muted-foreground tabular-nums">{formatShort(w.date)}</span>
                </li>
              ))}
            </ul>
          </section>
        </article>
      </div>
    </div>
  );
}
