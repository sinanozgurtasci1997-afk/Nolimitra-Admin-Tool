import type { DayPoint, Milestone } from "@/lib/portal/sample";

const MONTHS = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];

export const nf = new Intl.NumberFormat("tr-TR");

export function compact(value: number): string {
  if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toLocaleString("tr-TR", { maximumFractionDigits: 1 })} Mn`;
  if (Math.abs(value) >= 10_000) return `${Math.round(value / 1000).toLocaleString("tr-TR")} B`;
  return nf.format(Math.round(value));
}

export function weekly(points: DayPoint[], mode: "sum" | "avg" = "sum"): DayPoint[] {
  const out: DayPoint[] = [];
  for (let i = points.length % 7; i < points.length; i += 7) {
    const slice = points.slice(i, i + 7);
    const total = slice.reduce((t, p) => t + p.value, 0);
    out.push({ date: slice[0].date, value: mode === "sum" ? total : total / slice.length });
  }
  return out;
}

function niceMax(value: number): number {
  if (value <= 0) return 1;
  const exp = Math.pow(10, Math.floor(Math.log10(value)));
  const steps = [1, 2, 2.5, 5, 10];
  for (const s of steps) if (value <= s * exp) return s * exp;
  return 10 * exp;
}

/** Zamana göre tek bir ölçü; üzerinde yaptığımız işlerin numaralı işaretleri. */
export function TrendChart({
  points,
  milestones = [],
  label,
  invert = false,
  width = 760,
  height,
  compare,
  compareLabel = "Önceki dönem",
  seriesLabel = "Seçili dönem",
}: {
  points: DayPoint[];
  milestones?: Milestone[];
  label: string;
  invert?: boolean;
  width?: number;
  height?: number;
  /** Önceki eşit dönem; sıraya göre eşlenir, kesik çizgiyle çizilir. */
  compare?: DayPoint[];
  compareLabel?: string;
  seriesLabel?: string;
}) {
  const W = width;
  const H = height ?? (width < 600 ? 220 : 240);
  const left = 48;
  const right = 16;
  const topPad = 16;
  const bottom = 28;
  const cmp = compare?.slice(0, points.length) ?? [];
  const values = [...points.map((p) => p.value), ...cmp.map((p) => p.value)];
  const lo = invert ? Math.max(0, Math.floor(Math.min(...values) - 2)) : 0;
  const hi = invert ? Math.ceil(Math.max(...values) + 2) : niceMax(Math.max(...values));
  const x = (i: number) => left + (i / Math.max(points.length - 1, 1)) * (W - left - right);
  const y = (v: number) => {
    const t = (v - lo) / (hi - lo || 1);
    return invert ? topPad + t * (H - topPad - bottom) : H - bottom - t * (H - topPad - bottom);
  };
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join("");
  const cmpLine = cmp.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join("");
  const area = invert ? "" : `${line}L${x(points.length - 1)} ${H - bottom}L${x(0)} ${H - bottom}Z`;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => lo + t * (hi - lo));
  const monthTicks: { i: number; label: string }[] = [];
  let lastMonth = "";
  const spanDays = points.length > 1 ? (Date.parse(points[points.length - 1].date) - Date.parse(points[0].date)) / 864e5 : 0;
  if (spanDays <= 120) {
    const every = Math.max(1, Math.ceil(points.length / 8));
    points.forEach((p, i) => {
      if (i % every === 0) monthTicks.push({ i, label: `${Number(p.date.slice(8, 10))} ${MONTHS.at(Number(p.date.slice(5, 7)) - 1)}` });
    });
  } else points.forEach((p, i) => {
    const m = p.date.slice(0, 7);
    if (m !== lastMonth) {
      lastMonth = m;
      const month = Number(p.date.slice(5, 7));
      if (i > 0 && (spanDays < 300 || (month - 1) % 2 === 0)) monthTicks.push({ i, label: `${MONTHS.at(month - 1)}${month === 1 ? ` ${p.date.slice(2, 4)}` : ""}` });
    }
  });
  const placed = milestones
    .map((m, n) => {
      const idx = points.findIndex((p) => p.date >= m.date);
      return idx < 0 ? null : { n: n + 1, idx, m };
    })
    .filter((m): m is { n: number; idx: number; m: Milestone } => m !== null);

  return (
    <figure className="grid gap-3">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={label}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={left} x2={W - right} y1={y(t)} y2={y(t)} className="stroke-border" strokeWidth="1" />
            <text x={left - 8} y={y(t) + 4} textAnchor="end" className="fill-muted-foreground text-[11px] tabular-nums">
              {invert ? t.toFixed(0) : compact(t)}
            </text>
          </g>
        ))}
        {monthTicks.map((t) => (
          <text key={t.i} x={x(t.i)} y={H - 8} textAnchor="middle" className="fill-muted-foreground text-[11px]">
            {t.label}
          </text>
        ))}
        {area ? <path d={area} className="fill-primary/10" /> : null}
        {cmpLine ? <path d={cmpLine} fill="none" className="stroke-muted-foreground/60" strokeWidth="1.5" strokeDasharray="4 4" /> : null}
        <path d={line} fill="none" className="stroke-primary" strokeWidth="2" strokeLinejoin="round" />
        {points.length <= 40
          ? points.map((p, i) => (
              <circle key={p.date} cx={x(i)} cy={y(p.value)} r="3" className="fill-card stroke-primary" strokeWidth="1.5">
                <title>{`${formatShort(p.date)}: ${invert ? p.value.toLocaleString("tr-TR") : nf.format(Math.round(p.value))}`}</title>
              </circle>
            ))
          : null}
        {placed.map((p) => (
          <g key={p.n}>
            <title>{`${p.m.date}: ${p.m.label}`}</title>
            <line x1={x(p.idx)} x2={x(p.idx)} y1={topPad} y2={H - bottom} className="stroke-foreground/30" strokeDasharray="3 4" />
            <circle cx={x(p.idx)} cy={topPad + 2} r="9" className="fill-card stroke-foreground/50" />
            <text x={x(p.idx)} y={topPad + 6} textAnchor="middle" className="fill-foreground text-[11px] font-semibold">
              {p.n}
            </text>
          </g>
        ))}
      </svg>
      {cmp.length ? (
        <div className="flex gap-4 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 bg-primary" />{seriesLabel}</span>
          <span className="inline-flex items-center gap-1.5"><span className="w-4 border-t border-dashed border-muted-foreground" />{compareLabel}</span>
        </div>
      ) : null}
      {placed.length ? (
        <figcaption>
          <ol className="grid gap-x-6 gap-y-1 text-xs text-muted-foreground sm:grid-cols-2">
            {placed.map((p) => (
              <li key={p.n} className="flex gap-2">
                <span className="inline-flex size-4 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold text-foreground">
                  {p.n}
                </span>
                <span>
                  <span className="tabular-nums">{formatShort(p.m.date)}</span> · {p.m.label}
                </span>
              </li>
            ))}
          </ol>
        </figcaption>
      ) : null}
    </figure>
  );
}

export function formatShort(iso: string): string {
  const month = Number(iso.slice(5, 7));
  return `${Number(iso.slice(8, 10))} ${MONTHS.at(month - 1)} ${iso.slice(0, 4)}`;
}

export function Sparkline({ points, invert = false }: { points: DayPoint[]; invert?: boolean }) {
  const W = 120;
  const H = 32;
  const values = points.map((p) => p.value);
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const y = (v: number) => {
    const t = (v - lo) / (hi - lo || 1);
    return invert ? 2 + t * (H - 4) : H - 2 - t * (H - 4);
  };
  const d = points.map((p, i) => `${i ? "L" : "M"}${((i / (points.length - 1)) * W).toFixed(1)} ${y(p.value).toFixed(1)}`).join("");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-8 w-full max-w-[120px]" preserveAspectRatio="none" aria-hidden="true">
      <path d={d} fill="none" className="stroke-primary" strokeWidth="1.5" />
    </svg>
  );
}

/** Ay ay üç kova: ilk 3, ilk 10, ilk 20. Yığılmaz, yan yana. */
export function GroupedBars({
  rows,
  series,
  label,
}: {
  rows: { label: string; values: number[] }[];
  series: string[];
  label: string;
}) {
  const W = 360;
  const H = 180;
  const left = 32;
  const bottom = 22;
  const max = niceMax(Math.max(...rows.flatMap((r) => r.values)));
  const group = (W - left) / rows.length;
  const bw = Math.min(14, (group - 12) / series.length);
  const tones = ["fill-primary", "fill-primary/60", "fill-primary/30"];
  return (
    <figure className="grid gap-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={label}>
        {[0, 0.5, 1].map((t) => (
          <g key={t}>
            <line x1={left} x2={W} y1={H - bottom - t * (H - bottom - 8)} y2={H - bottom - t * (H - bottom - 8)} className="stroke-border" />
            <text x={left - 6} y={H - bottom - t * (H - bottom - 8) + 4} textAnchor="end" className="fill-muted-foreground text-[10px] tabular-nums">
              {Math.round(t * max)}
            </text>
          </g>
        ))}
        {rows.map((r, i) => (
          <g key={r.label}>
            {r.values.map((v, j) => {
              const h = (v / max) * (H - bottom - 8);
              const gx = left + i * group + (group - bw * series.length) / 2 + j * bw;
              return (
                <rect key={j} x={gx} y={H - bottom - h} width={bw - 2} height={h} rx="2" className={tones.at(j)}>
                  <title>{`${r.label} · ${series.at(j)}: ${v}`}</title>
                </rect>
              );
            })}
            <text x={left + i * group + group / 2} y={H - 6} textAnchor="middle" className="fill-muted-foreground text-[10px]">
              {r.label}
            </text>
          </g>
        ))}
      </svg>
      <figcaption className="flex flex-wrap gap-4 text-xs text-muted-foreground">
        {series.map((s, j) => (
          <span key={s} className="inline-flex items-center gap-1.5">
            <span className={`size-2.5 rounded-sm ${["bg-primary", "bg-primary/60", "bg-primary/30"].at(j)}`} />
            {s}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}

/** Aynı ölçekte iki seri: harcama ve gelir gibi. İkinci seri vurgulu, ilki sakin. */
export function DualTrend({ a, b, labels, label }: { a: DayPoint[]; b: DayPoint[]; labels: [string, string]; label: string }) {
  const W = 760;
  const H = 240;
  const left = 56;
  const right = 16;
  const topPad = 16;
  const bottom = 28;
  const hi = niceMax(Math.max(...a.map((p) => p.value), ...b.map((p) => p.value)));
  const x = (i: number) => left + (i / Math.max(a.length - 1, 1)) * (W - left - right);
  const y = (v: number) => H - bottom - (v / hi) * (H - topPad - bottom);
  const path = (s: DayPoint[]) => s.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join("");
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * hi);
  const months: { i: number; label: string }[] = [];
  let last = "";
  a.forEach((p, i) => {
    const m = p.date.slice(0, 7);
    if (m !== last) {
      last = m;
      if (i > 0) months.push({ i, label: MONTHS.at(Number(p.date.slice(5, 7)) - 1) ?? "" });
    }
  });
  return (
    <figure className="grid gap-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={label}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={left} x2={W - right} y1={y(t)} y2={y(t)} className="stroke-border" />
            <text x={left - 8} y={y(t) + 4} textAnchor="end" className="fill-muted-foreground text-[11px] tabular-nums">
              {compact(t)}
            </text>
          </g>
        ))}
        {months.map((m) => (
          <text key={m.i} x={x(m.i)} y={H - 8} textAnchor="middle" className="fill-muted-foreground text-[11px]">
            {m.label}
          </text>
        ))}
        <path d={path(a)} fill="none" className="stroke-muted-foreground/60" strokeWidth="1.5" />
        <path d={path(b)} fill="none" className="stroke-primary" strokeWidth="2" />
      </svg>
      <figcaption className="flex gap-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 bg-muted-foreground/60" />{labels[0]}</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 bg-primary" />{labels[1]}</span>
      </figcaption>
    </figure>
  );
}

/** Birden çok seri, aynı eksende: rakip görünürlüğü gibi. Sizin seriniz kalın ve vurgulu. */
export function MultiTrend({
  series,
  label,
  unit = "",
  height = 220,
}: {
  series: { name: string; points: DayPoint[]; hue: number; strong?: boolean }[];
  label: string;
  unit?: string;
  height?: number;
}) {
  const W = 760;
  const H = height;
  const left = 44;
  const right = 16;
  const topPad = 12;
  const bottom = 28;
  const n = Math.max(...series.map((s) => s.points.length));
  const hi = niceMax(Math.max(...series.flatMap((s) => s.points.map((p) => p.value))));
  const x = (i: number) => left + (i / Math.max(n - 1, 1)) * (W - left - right);
  const y = (v: number) => H - bottom - (v / hi) * (H - topPad - bottom);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * hi);
  const first = series[0]?.points ?? [];
  const every = Math.max(1, Math.ceil(first.length / 7));
  return (
    <figure className="grid gap-3">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={label}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={left} x2={W - right} y1={y(t)} y2={y(t)} className="stroke-border" />
            <text x={left - 8} y={y(t) + 4} textAnchor="end" className="fill-muted-foreground text-[11px] tabular-nums">
              {t.toLocaleString("tr-TR", { maximumFractionDigits: 1 })}
              {unit}
            </text>
          </g>
        ))}
        {first.map((p, i) =>
          i % every === 0 ? (
            <text key={p.date} x={x(i)} y={H - 8} textAnchor="middle" className="fill-muted-foreground text-[11px]">
              {`${Number(p.date.slice(8, 10))} ${MONTHS.at(Number(p.date.slice(5, 7)) - 1)}`}
            </text>
          ) : null,
        )}
        {[...series].sort((a, b) => Number(a.strong ?? false) - Number(b.strong ?? false)).map((s) => (
          <path
            key={s.name}
            d={s.points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join("")}
            fill="none"
            stroke={`oklch(${s.strong ? 0.52 : 0.68} ${s.strong ? 0.16 : 0.12} ${s.hue})`}
            strokeWidth={s.strong ? 2.5 : 1.5}
            strokeLinejoin="round"
          >
            <title>{s.name}</title>
          </path>
        ))}
      </svg>
      <figcaption className="flex flex-wrap gap-4 text-xs text-muted-foreground">
        {series.map((s) => (
          <span key={s.name} className={s.strong ? "inline-flex items-center gap-1.5 font-semibold text-foreground" : "inline-flex items-center gap-1.5"}>
            <span className="h-0.5 w-4" style={{ background: `oklch(${s.strong ? 0.52 : 0.68} ${s.strong ? 0.16 : 0.12} ${s.hue})` }} />
            {s.name}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}

/** Aralığa göre uygun gruplama: kısa aralık günlük, uzun aralık haftalık. */
export function bucket(points: DayPoint[], mode: "sum" | "avg" = "sum"): DayPoint[] {
  return points.length <= 45 ? points : weekly(points, mode);
}
