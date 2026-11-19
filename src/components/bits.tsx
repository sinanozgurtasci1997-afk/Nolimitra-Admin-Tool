import type { ReactNode } from "react";
import Link from "next/link";
import { WarmHrefs } from "@/components/warm";
import { contractPhase, formatDay, formatMonth, shiftMonth } from "@/lib/dates";
import { formatMoney, hrefWith, safeHttpUrl } from "@/lib/format";
import { PHASE_LABEL, SERVICE_LABEL, type Service } from "@/lib/labels";

export function PageFallback({ title, head = true }: { title: string; head?: boolean }) {
  return (
    <div className="grid gap-4" aria-busy="true">
      {head ? <div className="h-8 w-40 rounded-lg bg-muted" /> : null}
      <p className="text-sm text-muted-foreground">{title} hazırlanıyor…</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-24 rounded-2xl bg-muted" />
        ))}
      </div>
    </div>
  );
}

export function MoneyLock() {
  return (
    <section className="rounded-3xl border bg-card px-6 py-8">
      <h1 className="font-heading text-3xl tracking-tight">Para masası kapalı</h1>
      <p className="mt-2 max-w-lg text-sm leading-6 text-muted-foreground">
        Tahsilat, gider ve kasayı yürütme ile finans görür. Özetten oturumunuzu o role bağlayın.
      </p>
    </section>
  );
}

export function Gate() {
  return (
    <section className="mx-auto max-w-lg rounded-3xl border bg-card px-6 py-10">
      <p className="font-heading text-4xl tracking-tight">Masa kilitli</p>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">
        Atölye ekip oturumu ister. Uygulamayı özel ya da takım görünürlüğünde açın. Giriş, Cursor hesabıyla yapılır.
      </p>
    </section>
  );
}

export function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <article className="rounded-2xl border bg-card px-4 py-3">
      <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">{label}</p>
      <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight sm:text-3xl">{value}</p>
      {hint ? <p className="mt-1 text-sm text-muted-foreground">{hint}</p> : null}
    </article>
  );
}

const serviceTone: Record<Service, string> = {
  seo: "bg-seo text-white",
  software: "bg-software text-white",
  performance: "bg-performance text-white",
};

export function ServicePill({ service }: { service: string }) {
  if (service !== "seo" && service !== "software" && service !== "performance") return null;
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${serviceTone[service]}`}>
      {SERVICE_LABEL[service]}
    </span>
  );
}

export function PhasePill({ status, endDate, today }: { status: string; endDate: string; today: string }) {
  const phase = contractPhase(status, endDate, today);
  const tone =
    phase === "ending"
      ? "bg-performance/15 text-performance"
      : phase === "expired" || phase === "cancelled"
        ? "bg-destructive/10 text-destructive"
        : "bg-muted text-muted-foreground";
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${tone}`}>{PHASE_LABEL[phase]}</span>;
}

export function MonthSwitch({
  path,
  month,
  keep,
}: {
  path: string;
  month: string;
  keep?: Record<string, string>;
}) {
  const current = { ay: month, ...(keep ?? {}) };
  const previous = hrefWith(path, current, { ay: shiftMonth(month, -1) });
  const next = hrefWith(path, current, { ay: shiftMonth(month, 1) });
  return (
    <div className="flex items-center gap-2">
      <WarmHrefs hrefs={[previous, next]} />
      <Link
        href={previous}
        className="rounded-lg border bg-card px-3 py-1.5 text-sm hover:bg-muted"
      >
        Önceki
      </Link>
      <p className="min-w-32 text-center font-heading text-2xl tracking-tight">{formatMonth(month)}</p>
      <Link
        href={next}
        className="rounded-lg border bg-card px-3 py-1.5 text-sm hover:bg-muted"
      >
        Sonraki
      </Link>
    </div>
  );
}

export function SectionTitle({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <h2 className="font-heading text-2xl tracking-tight">{title}</h2>
      {action}
    </div>
  );
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-2xl border border-dashed bg-card/70 px-4 py-8 text-center">
      <p className="font-medium">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">{body}</p>
    </div>
  );
}

export function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  const safe = safeHttpUrl(href);
  if (!safe) return <span>{children}</span>;
  return (
    <a href={safe} target="_blank" rel="noreferrer" className="underline decoration-copper/50 underline-offset-4">
      {children}
    </a>
  );
}

export function QuarterStrip({
  months,
}: {
  months: { period: string; total: number; lines: { service: string; amount: number }[] }[];
}) {
  return (
    <section className="grid gap-3 sm:grid-cols-3">
      {months.map((month) => (
        <article key={month.period} className="rounded-2xl border bg-card px-4 py-3">
          <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">{formatMonth(month.period)}</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">{formatMoney(month.total)}</p>
          <ul className="mt-2 grid gap-1">
            {month.lines.map((line) => (
              <li key={line.service} className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>{line.service === "seo" || line.service === "software" || line.service === "performance" ? SERVICE_LABEL[line.service] : line.service}</span>
                <span className="tabular-nums">{formatMoney(line.amount)}</span>
              </li>
            ))}
          </ul>
        </article>
      ))}
    </section>
  );
}

export function formatShort(iso: string) {
  return iso ? formatDay(iso) : "—";
}
