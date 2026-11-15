"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

export function Panel({
  open,
  title,
  onClose,
  wide = false,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  wide?: boolean;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <button type="button" className="absolute inset-0 bg-pine/40" aria-label="Kapat" onClick={onClose} />
      <aside className={`relative flex h-full w-full flex-col overflow-y-auto border-l bg-card shadow-2xl ${wide ? "max-w-xl" : "max-w-md"}`}>
        <header className="sticky top-0 flex items-center justify-between gap-3 border-b bg-card px-4 py-3">
          <h2 className="font-heading text-2xl tracking-tight">{title}</h2>
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Kapat
          </Button>
        </header>
        <div className="grid gap-5 px-4 py-4">{children}</div>
      </aside>
    </div>
  );
}
