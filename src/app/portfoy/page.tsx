import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Gate, PageFallback } from "@/components/bits";
import { ConnectionPill } from "@/components/portal/connections";
import { Sparkline } from "@/components/portal/charts";
import { withDesk } from "@/lib/gate";
import { portfolio } from "@/lib/portal/portfolio";
import { PLATFORM_LABEL } from "@/lib/portal/sample";
import { capFor } from "@/lib/portal/ops";
import { cn } from "@/lib/utils";

export const instant = false;
export const metadata = { title: "Portföy" };

export default function Page() {
  return (
    <div className="grid gap-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Müşteri portalı</p>
        <h1 className="font-heading text-4xl tracking-tight">Portföy</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Çalıştığımız bütün markalar, son 28 gün. Dikkat isteyen markalar başta: kopan bağlantı ya da %10&apos;dan fazla organik düşüş.
        </p>
      </div>
      <Suspense fallback={<PageFallback title="Portföy" head={false} />}>
        <PortfolioTable />
      </Suspense>
    </div>
  );
}

const signed = (v: number, suffix = "") => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toLocaleString("tr-TR")}${suffix}`;

async function PortfolioTable() {
  await connection();
  const result = await withDesk(async () => portfolio());
  if (!result.viewer) return <Gate />;
  const rows = result.data;
  const attention = rows.filter((r) => r.attention).length;
  const approvals = rows.reduce((t, r) => t + r.approvals, 0);
  const spend = rows.reduce((t, r) => t + (r.spend ?? 0), 0);
  const tasks = rows.reduce((t, r) => t + r.openTasks, 0);
  const sorted = [...rows].sort((a, b) => Number(b.attention) - Number(a.attention));
  const summary = [
    { label: "Marka", value: String(rows.length), href: "" },
    { label: "Dikkat isteyen", value: String(attention), href: "", tone: attention ? "text-bad" : "" },
    { label: "Bekleyen onay", value: String(approvals), href: "/onaylar" },
    { label: "Açık iş", value: String(tasks), href: "/projeler" },
    { label: "Reklam harcaması (28 gün)", value: `₺${Math.round(spend).toLocaleString("tr-TR")}`, href: "/reklam" },
  ];
  return (
    <div className="grid gap-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {summary.map((s) => {
          const body = (
            <>
              <p className="text-xs text-muted-foreground">{s.label}</p>
              <p className={cn("mt-1 text-2xl font-bold tabular-nums", s.tone)}>{s.value}</p>
            </>
          );
          return s.href ? (
            <Link key={s.label} href={s.href} className="rounded-2xl border bg-card p-4 transition hover:border-primary/40 hover:shadow-sm">
              {body}
            </Link>
          ) : (
            <div key={s.label} className="rounded-2xl border bg-card p-4">
              {body}
            </div>
          );
        })}
      </div>

      <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {sorted.map((r) => {
          const metrics = [
            { key: "seo", label: "Organik tıklama", on: r.brand.modules.seo, value: r.seo === null ? "–" : signed(r.seo, "%"), tone: r.seo === null ? "" : r.seo >= 0 ? "text-good" : "text-bad", trend: r.trend.seo, href: `/portfoy/${r.brand.slug}?bolum=seo` },
            { key: "social", label: "Yeni takipçi", on: r.brand.modules.social, value: r.social === null ? "–" : signed(r.social), tone: "", trend: r.trend.social, href: `/portfoy/${r.brand.slug}?bolum=sosyal` },
            { key: "ads", label: "ROAS", on: r.brand.modules.performance, value: r.roas === null ? "–" : r.roas.toLocaleString("tr-TR", { maximumFractionDigits: 1 }), tone: "", trend: r.trend.ads, href: `/reklam?marka=${r.brand.slug}` },
          ];
          return (
            <li key={r.brand.slug} className={cn("grid gap-4 rounded-2xl border bg-card p-5 transition hover:shadow-md", r.attention && "border-bad/30")}>
              <div className="flex items-start gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-base font-bold text-primary">{r.brand.name.slice(0, 1)}</span>
                <div className="min-w-0 flex-1">
                  <Link href={`/portfoy/${r.brand.slug}`} className="block truncate text-base font-bold tracking-tight hover:underline">
                    {r.brand.name}
                  </Link>
                  <p className="truncate text-xs text-muted-foreground">
                    {PLATFORM_LABEL[r.brand.platform]} · {r.brand.website.replace("https://", "")}
                    {r.brand.sample ? " · örnek" : ""}
                  </p>
                </div>
                <ConnectionPill state={r.worst} />
              </div>

              {r.attention ? <p className="rounded-lg bg-bad/10 px-3 py-2 text-xs font-medium text-bad">{r.reason}</p> : null}

              <div className="grid grid-cols-3 gap-2">
                {metrics.map((m) =>
                  m.on ? (
                    <Link key={m.key} href={m.href} className="grid gap-1 rounded-xl bg-muted/60 p-2.5 hover:bg-muted">
                      <span className="text-[11px] text-muted-foreground">{m.label}</span>
                      <span className={cn("text-sm font-bold tabular-nums", m.tone)}>{m.value}</span>
                      {m.trend ? <Sparkline points={m.trend} /> : null}
                    </Link>
                  ) : (
                    <div key={m.key} className="grid content-center gap-1 rounded-xl border border-dashed p-2.5 text-center">
                      <span className="text-[11px] text-muted-foreground">{m.label}</span>
                      <span className="text-[11px] text-muted-foreground">kapalı</span>
                    </div>
                  ),
                )}
              </div>

              {(() => {
                const cap = capFor(r.brand.slug);
                if (!cap) return null;
                const pct = Math.min((cap.spent / cap.cap) * 100, 100);
                return (
                  <Link href={`/reklam?marka=${r.brand.slug}`} className="grid gap-1 text-xs">
                    <span className="flex justify-between text-muted-foreground">
                      <span>Bütçe tavanı ₺{cap.cap.toLocaleString("tr-TR")}</span>
                      <span className={cn("tabular-nums", cap.level === "over" ? "font-semibold text-bad" : cap.level === "warn" ? "font-semibold text-warn-ink" : "")}>
                        Ay sonu tahmini %{Math.round(cap.ratio * 100)}
                      </span>
                    </span>
                    <span className="relative h-1.5 overflow-hidden rounded-full bg-muted">
                      <span className={cn("absolute inset-y-0 left-0", cap.level === "over" ? "bg-bad" : cap.level === "warn" ? "bg-warn" : "bg-primary")} style={{ width: `${pct}%` }} />
                    </span>
                  </Link>
                );
              })()}

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t pt-3 text-xs text-muted-foreground">
                <span><span className="font-semibold text-foreground">{r.openTasks}</span> açık iş</span>
                <span><span className="font-semibold text-foreground">{r.approvals}</span> onay bekliyor</span>
                <span>Müşteri girişi: {r.lastLogin}</span>
                <span className="ml-auto flex gap-3">
                  <Link href={`/portfoy/${r.brand.slug}`} className="font-medium text-primary hover:underline">Marka</Link>
                  <Link href={`/portal/${r.brand.slug}`} className="font-medium text-primary hover:underline">Müşteri gözüyle</Link>
                </span>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-muted-foreground">Örnek veri · Gerçek rakamlar Faz 2&apos;de gece eşitlemesinden gelecek.</p>
    </div>
  );
}
