"use client";

import { useState } from "react";
import { Bell, Check, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

/** Müşteriye onay hatırlatması (Faz 1'de Workspace e-postası). */
export function RemindButton() {
  const [sent, setSent] = useState(false);
  return (
    <button type="button" onClick={() => setSent(true)} disabled={sent} className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium hover:bg-muted disabled:opacity-60">
      {sent ? <Check className="size-3.5 text-good" /> : <Bell className="size-3.5" />}
      {sent ? "Hatırlatıldı" : "Müşteriye hatırlat"}
    </button>
  );
}

/** Geçmişteki bir değişikliği geri alma: ters değişiklik "bekliyor" olarak kuyruğa girer. */
export function UndoButton({ initial }: { initial: "uygulandı" | "geri alındı" | "bekliyor" }) {
  const [state, setState] = useState(initial);
  const [confirm, setConfirm] = useState(false);
  if (state !== "uygulandı") {
    return <span className={cn("text-xs font-medium", state === "geri alındı" ? "text-muted-foreground" : "text-warn-ink")}>{state === "geri alındı" ? "Geri alındı" : "Geri alma bekliyor"}</span>;
  }
  if (confirm) {
    return (
      <span className="inline-flex items-center gap-1">
        <button type="button" onClick={() => setState("bekliyor")} className="h-7 rounded-lg bg-bad px-2.5 text-xs font-semibold text-white">
          Eminim, geri al
        </button>
        <button type="button" onClick={() => setConfirm(false)} className="h-7 rounded-lg px-2 text-xs text-muted-foreground hover:bg-muted">
          Vazgeç
        </button>
      </span>
    );
  }
  return (
    <button type="button" onClick={() => setConfirm(true)} className="inline-flex h-7 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium hover:bg-muted">
      <RotateCcw className="size-3.5" aria-hidden="true" /> Geri al
    </button>
  );
}
