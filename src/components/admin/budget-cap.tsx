"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const money = (v: number) => `₺${Math.round(v).toLocaleString("tr-TR")}`;

/** Marka başına aylık reklam bütçe tavanı. Tavanı aşacak bütçe artışları uyarı verir; değiştirme yetkisi rolle sınırlıdır. */
export function BudgetCapEditor({ cap, spent, projected }: { cap: number; spent: number; projected: number }) {
  const [value, setValue] = useState(cap);
  const [saved, setSaved] = useState(cap);
  const [alertAt, setAlertAt] = useState(90);
  const ratio = projected / saved;
  return (
    <section className="rounded-2xl border bg-card p-5">
      <h2 className="text-sm font-semibold">Aylık reklam bütçe tavanı</h2>
      <p className="mt-0.5 text-xs text-muted-foreground">Google Ads + Meta Ads toplamı. Aşacak bütçe artışları engellenir ve uyarı gider.</p>
      <div className="mt-4 grid gap-1.5">
        <div className="flex justify-between text-xs">
          <span>
            Harcanan <span className="font-semibold tabular-nums">{money(spent)}</span>
          </span>
          <span className={cn("tabular-nums", ratio > 1 ? "font-semibold text-bad" : ratio > alertAt / 100 ? "font-semibold text-warn-ink" : "text-muted-foreground")}>
            Ay sonu tahmini {money(projected)}
          </span>
        </div>
        <div className="relative h-2.5 overflow-hidden rounded-full bg-muted">
          <div className="absolute inset-y-0 left-0 bg-primary" style={{ width: `${Math.min((spent / saved) * 100, 100)}%` }} />
          <div className={cn("absolute inset-y-0 opacity-40", ratio > 1 ? "bg-bad" : "bg-primary")} style={{ left: `${Math.min((spent / saved) * 100, 100)}%`, width: `${Math.max(Math.min(((projected - spent) / saved) * 100, 100 - (spent / saved) * 100), 0)}%` }} />
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <label className="grid gap-1 text-xs text-muted-foreground">
          Tavan (₺ / ay)
          <input type="number" step={5000} value={value} onChange={(e) => setValue(Number(e.target.value) || 0)} className="h-9 rounded-lg border bg-background px-2 text-sm text-foreground tabular-nums" />
        </label>
        <label className="grid gap-1 text-xs text-muted-foreground">
          Uyarı eşiği
          <select value={alertAt} onChange={(e) => setAlertAt(Number(e.target.value))} className="h-9 rounded-lg border bg-background px-2 text-sm text-foreground">
            {[75, 80, 90, 95].map((v) => (
              <option key={v} value={v}>
                %{v}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <button type="button" disabled={value === saved} onClick={() => setSaved(value)} className="h-8 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground disabled:opacity-40">
          Kaydet
        </button>
        {saved !== cap ? (
          <span className="inline-flex items-center gap-1 text-xs text-good">
            <Check className="size-3.5" /> Kaydedildi, geçmişe yazıldı (örnek)
          </span>
        ) : (
          <span className="text-[11px] text-muted-foreground">Yalnızca &quot;Bütçe tavanını değiştirir&quot; yetkisi olanlar</span>
        )}
      </div>
    </section>
  );
}
