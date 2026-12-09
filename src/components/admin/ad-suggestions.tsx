"use client";

import { useState } from "react";
import { Check, Sparkles, X } from "lucide-react";
import { Pill } from "@/components/portal/ui";
import type { AdSuggestion } from "@/lib/portal/optimizations";

type State = "pending" | "approved" | "rejected";

/** AI önerileri: uzman onaylar ya da reddeder. Faz 4'te onay, değişikliği reklam API'sine yazar. */
export function AdSuggestions({ items }: { items: AdSuggestion[] }) {
  const [state, setState] = useState<Record<string, State>>({});
  return (
    <ul className="grid gap-3">
      {items.map((s) => {
        const st = state[s.id] ?? "pending";
        return (
          <li key={s.id} className="grid gap-2 rounded-xl border p-4">
            <div className="flex flex-wrap items-center gap-2">
              <Sparkles className="size-4 text-primary" aria-hidden="true" />
              <Pill tone="info">{s.platform}</Pill>
              <Pill>{s.kind}</Pill>
              <Pill tone={s.risk === "orta" ? "warn" : "good"}>risk {s.risk}</Pill>
              {st !== "pending" ? <Pill tone={st === "approved" ? "good" : "muted"}>{st === "approved" ? "Onaylandı · uygulanacak" : "Reddedildi"}</Pill> : null}
            </div>
            <p className="text-sm font-semibold">{s.title}</p>
            <p className="text-xs leading-5 text-muted-foreground">
              <span className="font-medium text-foreground">Neden:</span> {s.why}
              <br />
              <span className="font-medium text-foreground">Beklenen:</span> {s.impact}
            </p>
            {st === "pending" ? (
              <div className="flex gap-2">
                <button type="button" onClick={() => setState({ ...state, [s.id]: "approved" })} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90">
                  <Check className="size-3.5" aria-hidden="true" /> Onayla
                </button>
                <button type="button" onClick={() => setState({ ...state, [s.id]: "rejected" })} className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium hover:bg-muted">
                  <X className="size-3.5" aria-hidden="true" /> Reddet
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => setState({ ...state, [s.id]: "pending" })} className="w-fit text-xs text-muted-foreground underline-offset-2 hover:underline">
                Geri al
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
