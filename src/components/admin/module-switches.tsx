"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import type { ModuleKey } from "@/lib/portal/sample";

const LABEL: Record<ModuleKey, { name: string; plan: string }> = {
  seo: { name: "SEO", plan: "Aylık SEO paketi" },
  social: { name: "Sosyal Medya", plan: "60 görsel + 60 sn video / ay" },
  performance: { name: "Performans Pazarlama", plan: "Meta Ads + GA4" },
};

export function ModuleSwitches({ initial }: { initial: Record<ModuleKey, boolean> }) {
  const [state, setState] = useState(initial);
  return (
    <ul className="divide-y">
      {(Object.keys(LABEL) as ModuleKey[]).map((key) => (
        <li key={key} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
          <div>
            <p className="text-sm font-medium">{LABEL[key].name}</p>
            <p className="text-xs text-muted-foreground">{state[key] ? LABEL[key].plan : "Portalda kilitli görünür"}</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={state[key]}
            aria-label={`${LABEL[key].name} modülü`}
            onClick={() => setState({ ...state, [key]: !state[key] })}
            className={cn("relative h-6 w-11 shrink-0 rounded-full transition", state[key] ? "bg-seo" : "bg-muted-foreground/30")}
          >
            <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-all", state[key] ? "left-[22px]" : "left-0.5")} />
          </button>
        </li>
      ))}
      <li className="pt-3 text-xs text-muted-foreground">Örnek · Anahtarlar Faz 1&apos;de kaydedilecek. Kapatılan modülün verisi silinmez.</li>
    </ul>
  );
}
