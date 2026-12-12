import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Kpi } from "@/lib/portal/sample";
import { nf } from "@/components/portal/charts";

export function Card({ title, action, children, className }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl border bg-card p-5 shadow-[0_1px_2px_rgb(0_0_0/0.04)]", className)}>
      {title || action ? (
        <header className="mb-4 flex items-baseline justify-between gap-3">
          {title ? <h2 className="text-sm font-semibold">{title}</h2> : <span />}
          {action}
        </header>
      ) : null}
      {children}
    </section>
  );
}

export function PageHead({ eyebrow, title, lead, right }: { eyebrow?: string; title: string; lead?: string; right?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        {eyebrow ? <p className="text-xs font-medium text-muted-foreground">{eyebrow}</p> : null}
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">{title}</h1>
        {lead ? <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{lead}</p> : null}
      </div>
      {right}
    </div>
  );
}

function pct(a: number, b: number): number | null {
  if (!b) return null;
  return Math.round(((a - b) / b) * 100);
}

function show(value: number, unit: Kpi["unit"]): string {
  if (unit === "pos") return value.toLocaleString("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  if (unit === "pct") return `%${value.toLocaleString("tr-TR", { maximumFractionDigits: 1 })}`;
  if (unit === "money") return `₺${nf.format(Math.round(value))}`;
  return nf.format(value);
}

export function Delta({ value, previous, lowerIsBetter, neutral, unit, suffix }: { value: number; previous: number; lowerIsBetter?: boolean; neutral?: boolean; unit?: Kpi["unit"]; suffix: string }) {
  const diff = unit === "pos" ? Math.round((value - previous) * 10) / 10 : pct(value, previous);
  if (diff === null) return null;
  const good = lowerIsBetter ? diff < 0 : diff > 0;
  const Icon = diff === 0 ? Minus : diff > 0 ? ArrowUpRight : ArrowDownRight;
  const text = unit === "pos" ? `${diff > 0 ? "+" : ""}${diff.toLocaleString("tr-TR")} sıra` : `%${Math.abs(diff)}`;
  return (
    <span className={cn("inline-flex items-center gap-0.5 text-xs font-medium tabular-nums", diff === 0 || neutral ? "text-muted-foreground" : good ? "text-good" : "text-bad")}>
      <Icon className="size-3.5" aria-hidden="true" />
      {text}
      <span className="font-normal text-muted-foreground">&nbsp;{suffix}</span>
    </span>
  );
}

export function KpiCard({ kpi, sinceLabel = "başlangıca göre", prevLabel = "önceki 28 güne göre" }: { kpi: Kpi; sinceLabel?: string; prevLabel?: string }) {
  return (
    <article className="rounded-2xl border bg-card p-4 shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
      <p className="text-xs text-muted-foreground">{kpi.label}</p>
      <p className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums">{show(kpi.value, kpi.unit)}</p>
      <div className="mt-2 grid gap-0.5">
        <Delta value={kpi.value} previous={kpi.previous} lowerIsBetter={kpi.lowerIsBetter} neutral={kpi.neutral} unit={kpi.unit} suffix={prevLabel} />
        <Delta value={kpi.value} previous={kpi.baseline} lowerIsBetter={kpi.lowerIsBetter} neutral={kpi.neutral} unit={kpi.unit} suffix={sinceLabel} />
      </div>
    </article>
  );
}

const toneClass = {
  good: "bg-good/10 text-good",
  warn: "bg-warn/15 text-warn-ink",
  bad: "bg-bad/10 text-bad",
  info: "bg-primary/10 text-primary",
  muted: "bg-muted text-muted-foreground",
} as const;

export type Tone = keyof typeof toneClass;

export function Pill({ tone = "muted", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={cn("inline-flex h-5 items-center rounded-full px-2 text-[11px] font-medium whitespace-nowrap", toneClass[tone])}>{children}</span>;
}

export function scoreTone(score: number): Tone {
  if (score >= 85) return "good";
  if (score >= 65) return "warn";
  return "bad";
}

export function Table({ head, children, className }: { head: ReactNode[]; children: ReactNode; className?: string }) {
  return (
    <div className={cn("-mx-5 overflow-x-auto", className)}>
      <table className="w-full min-w-[560px] text-sm">
        <thead>
          <tr className="border-b text-left text-xs text-muted-foreground">
            {head.map((h, i) => (
              <th key={i} className={cn("px-5 pb-2 font-medium", i > 0 && "text-right")}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y">{children}</tbody>
      </table>
    </div>
  );
}

export function Td({ children, first, className }: { children: ReactNode; first?: boolean; className?: string }) {
  return <td className={cn("px-5 py-2.5", first ? "text-left" : "text-right tabular-nums", className)}>{children}</td>;
}

export function SampleNote() {
  return <p className="text-xs text-muted-foreground">Örnek veri · Gerçek bağlantılar Faz 2&apos;de bu ekranı dolduracak.</p>;
}
