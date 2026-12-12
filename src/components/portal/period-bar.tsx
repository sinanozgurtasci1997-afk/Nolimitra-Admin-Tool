"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CalendarDays, Flame } from "lucide-react";
import { cn } from "@/lib/utils";

type Preset = { label: string; from: string; to: string };

const SEGMENTS = [
  { key: "gunluk", label: "Günlük" },
  { key: "haftalik", label: "Haftalık" },
  { key: "aylik", label: "Aylık" },
  { key: "ceyrek", label: "Çeyrek" },
  { key: "yillik", label: "Yıllık" },
];

function dots(iso: string) {
  return `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;
}

/** Pano üstündeki dönem filtresi. Seçim adres çubuğuna yazılır; sayfa sunucuda yeniden hesaplanır. */
export function PeriodBar({
  current,
  from,
  to,
  min,
  max,
  presets,
  keep = {},
  children,
}: {
  current: string;
  from: string;
  to: string;
  min: string;
  max: string;
  presets: Preset[];
  /** Dönem değişince korunacak diğer filtreler (ör. platform). */
  keep?: Record<string, string>;
  children?: React.ReactNode;
}) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState<"presets" | "range" | null>(null);
  const [draft, setDraft] = useState({ from, to });
  const extra = Object.entries(keep)
    .map(([k, v]) => `&${k}=${encodeURIComponent(v)}`)
    .join("");
  const custom = (f: string, t: string) => `${path}?donem=ozel&bas=${f}&bit=${t}${extra}`;

  return (
    <div className="relative flex flex-wrap items-center gap-2 rounded-2xl border bg-card p-2 shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
      <div className="flex overflow-x-auto rounded-xl bg-muted p-1" role="group" aria-label="Dönem">
        {SEGMENTS.map((s) => (
          <Link
            key={s.key}
            href={`${path}?donem=${s.key}${extra}`}
            scroll={false}
            aria-current={current === s.key ? "true" : undefined}
            className={cn(
              "shrink-0 rounded-lg px-3.5 py-1.5 text-sm font-medium transition",
              current === s.key ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {s.label}
          </Link>
        ))}
      </div>

      {children}

      <button
        type="button"
        onClick={() => setOpen(open === "presets" ? null : "presets")}
        aria-expanded={open === "presets"}
        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[oklch(0.7_0.17_50)] px-3 text-sm font-medium text-[oklch(0.58_0.17_50)] hover:bg-[oklch(0.7_0.17_50/0.08)]"
      >
        <Flame className="size-4" aria-hidden="true" />
        Sık talepler
      </button>

      <button
        type="button"
        onClick={() => {
          setDraft({ from, to });
          setOpen(open === "range" ? null : "range");
        }}
        aria-expanded={open === "range"}
        className={cn(
          "ml-auto inline-flex h-9 items-center gap-2 rounded-xl border px-3 text-sm tabular-nums hover:bg-muted",
          current === "ozel" && "border-primary text-primary",
        )}
      >
        <CalendarDays className="size-4 text-muted-foreground" aria-hidden="true" />
        {dots(from)} — {dots(to)}
      </button>

      {open === "presets" ? (
        <div className="absolute top-full left-2 z-30 mt-2 w-72 rounded-xl border bg-card p-1 shadow-lg">
          {presets.map((p) => (
            <Link
              key={p.label}
              href={custom(p.from, p.to)}
              scroll={false}
              onClick={() => setOpen(null)}
              className="flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm hover:bg-muted"
            >
              <span>{p.label}</span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {dots(p.from).slice(0, 5)} – {dots(p.to).slice(0, 5)}
              </span>
            </Link>
          ))}
        </div>
      ) : null}

      {open === "range" ? (
        <form
          className="absolute top-full right-2 z-30 mt-2 grid w-72 gap-3 rounded-xl border bg-card p-4 shadow-lg"
          onSubmit={(e) => {
            e.preventDefault();
            setOpen(null);
            router.push(custom(draft.from, draft.to), { scroll: false });
          }}
        >
          <label className="grid gap-1 text-xs text-muted-foreground">
            Başlangıç
            <input type="date" min={min} max={max} value={draft.from} onChange={(e) => setDraft({ ...draft, from: e.target.value })} className="h-9 rounded-lg border bg-card px-2 text-sm text-foreground" required />
          </label>
          <label className="grid gap-1 text-xs text-muted-foreground">
            Bitiş
            <input type="date" min={min} max={max} value={draft.to} onChange={(e) => setDraft({ ...draft, to: e.target.value })} className="h-9 rounded-lg border bg-card px-2 text-sm text-foreground" required />
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(null)} className="h-8 rounded-lg px-3 text-sm text-muted-foreground hover:bg-muted">
              Vazgeç
            </button>
            <button type="submit" className="h-8 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground">
              Uygula
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
