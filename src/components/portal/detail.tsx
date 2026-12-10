"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Maximize2, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Tab = { key: string; label: string; content: ReactNode };

/**
 * Tıklanınca sayfanın üstünde açılan ayrıntı penceresi.
 * modal: ortada büyük pencere (grafikler için). drawer: sağdan açılan panel (iş ayrıntısı için).
 * İçerik sunucuda hazırlanıp buraya verilir; burada yalnızca aç/kapa ve sekme durumu tutulur.
 */
export function Detail({
  trigger,
  title,
  subtitle,
  variant = "modal",
  tabs,
  children,
  triggerClassName,
  triggerLabel,
}: {
  trigger: ReactNode;
  title: string;
  subtitle?: string;
  variant?: "modal" | "drawer";
  tabs?: Tab[];
  children?: ReactNode;
  triggerClassName?: string;
  triggerLabel?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState(tabs?.[0]?.key ?? "");
  const active = tabs?.find((t) => t.key === tab) ?? tabs?.[0];

  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} className={cn("text-left", triggerClassName)} aria-label={triggerLabel}>
        {trigger}
      </button>
      <dialog
        ref={ref}
        onClick={(e) => {
          if (e.target === ref.current) ref.current?.close();
        }}
        className={cn(
          "m-0 max-h-none max-w-none bg-transparent p-0 text-foreground backdrop:bg-foreground/40 backdrop:backdrop-blur-[2px]",
          variant === "modal" ? "fixed inset-0 m-auto h-fit w-[min(1100px,calc(100vw-2rem))]" : "fixed inset-y-0 right-0 left-auto h-full w-[min(520px,100vw)]",
        )}
      >
        <div className={cn("flex flex-col overflow-hidden border bg-card shadow-2xl", variant === "modal" ? "max-h-[calc(100vh-2rem)] rounded-2xl" : "h-full")}>
          <header className="flex items-start justify-between gap-4 border-b px-6 py-4">
            <div>
              <h2 className="text-lg font-bold tracking-tight">{title}</h2>
              {subtitle ? <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p> : null}
            </div>
            <button type="button" onClick={() => ref.current?.close()} className="grid size-9 shrink-0 place-items-center rounded-lg hover:bg-muted" aria-label="Kapat">
              <X className="size-5" />
            </button>
          </header>
          {tabs && tabs.length > 1 ? (
            <div className="flex gap-1 overflow-x-auto border-b px-4 py-2" role="tablist">
              {tabs.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  aria-selected={t.key === active?.key}
                  onClick={() => setTab(t.key)}
                  className={cn(
                    "shrink-0 rounded-lg px-3 py-1.5 text-sm",
                    t.key === active?.key ? "bg-primary/10 font-semibold text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
          ) : null}
          <div className="overflow-y-auto px-6 py-5">{active ? active.content : children}</div>
        </div>
      </dialog>
    </>
  );
}

/** Grafik kartının sağ üstündeki "büyüt" ipucu. */
export function ExpandHint() {
  return (
    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground group-hover:text-primary">
      <Maximize2 className="size-3.5" aria-hidden="true" />
      Büyüt
    </span>
  );
}

/** Dışarıdan açılıp kapanan pencere. size="wide": büyük form; dışarı tıklamak kapatmaz, yanlışlıkla iş kaybolmasın. */
export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = "wide",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: "wide" | "drawer";
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      className={cn(
        "m-0 max-h-none max-w-none bg-transparent p-0 text-foreground backdrop:bg-foreground/40 backdrop:backdrop-blur-[2px]",
        size === "wide" ? "fixed inset-0 m-auto h-[min(860px,calc(100vh-2rem))] w-[min(1180px,calc(100vw-2rem))]" : "fixed inset-y-0 right-0 left-auto h-full w-[min(640px,100vw)]",
      )}
    >
      {open ? (
        <div className={cn("flex h-full flex-col overflow-hidden border bg-card shadow-2xl", size === "wide" && "rounded-2xl")}>
          <header className="flex items-start justify-between gap-4 border-b px-6 py-4">
            <div className="min-w-0">
              <h2 className="text-lg font-bold tracking-tight">{title}</h2>
              {subtitle ? <div className="mt-0.5 text-sm text-muted-foreground">{subtitle}</div> : null}
            </div>
            <button type="button" onClick={onClose} className="grid size-9 shrink-0 place-items-center rounded-lg hover:bg-muted" aria-label="Kapat">
              <X className="size-5" />
            </button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
          {footer ? <footer className="flex flex-wrap items-center justify-end gap-2 border-t bg-muted/40 px-6 py-3">{footer}</footer> : null}
        </div>
      ) : null}
    </dialog>
  );
}
