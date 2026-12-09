"use client";

import { useState } from "react";
import { Check, Pencil, X } from "lucide-react";

export type QueueItem = { id: string; brand: string; path: string; kind: string; current: string; suggestion: string };

export function ApprovalQueue({ items }: { items: QueueItem[] }) {
  const [decided, setDecided] = useState<Record<string, "ok" | "no">>({});
  const [text, setText] = useState<Record<string, string>>(Object.fromEntries(items.map((i) => [i.id, i.suggestion])));
  const open = items.filter((i) => !decided[i.id]);
  return (
    <div className="grid gap-4">
      <p className="text-sm text-muted-foreground">
        {open.length} öneri bekliyor · {Object.values(decided).filter((d) => d === "ok").length} onaylandı · {Object.values(decided).filter((d) => d === "no").length} reddedildi
      </p>
      <ul className="grid gap-3">
        {items.map((item) => {
          const state = decided[item.id];
          return (
            <li key={item.id} className={`grid gap-3 rounded-2xl border bg-card p-4 ${state ? "opacity-60" : ""}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm">
                  <span className="font-medium">{item.brand}</span>
                  <span className="mx-2 text-muted-foreground">·</span>
                  <span className="font-mono text-xs">{item.path}</span>
                </p>
                <span className="text-xs text-muted-foreground">{item.kind}</span>
              </div>
              <p className="text-sm text-muted-foreground">
                <span className="mr-2 text-xs">Şimdi</span>
                {item.current || <em>boş</em>}
              </p>
              <label className="grid gap-1 text-sm">
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Pencil className="size-3" aria-hidden="true" /> Öneri (düzenlenebilir) · {text[item.id].length} karakter
                </span>
                <input
                  value={text[item.id]}
                  disabled={Boolean(state)}
                  onChange={(e) => setText({ ...text, [item.id]: e.target.value })}
                  className="h-9 rounded-lg border bg-background px-3 text-sm"
                />
              </label>
              <div className="flex items-center gap-2">
                {state ? (
                  <span className="text-sm">{state === "ok" ? "Onaylandı, siteye yazma sırasında" : "Reddedildi"}</span>
                ) : (
                  <>
                    <button type="button" onClick={() => setDecided({ ...decided, [item.id]: "ok" })} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-seo px-3 text-sm font-medium text-white">
                      <Check className="size-4" aria-hidden="true" /> Onayla
                    </button>
                    <button type="button" onClick={() => setDecided({ ...decided, [item.id]: "no" })} className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-sm">
                      <X className="size-4" aria-hidden="true" /> Reddet
                    </button>
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-muted-foreground">Örnek ekran · Onaylanan öneriler Faz 3&apos;te WordPress / Shopify&apos;a yazılacak, eski değer saklanacak.</p>
    </div>
  );
}
