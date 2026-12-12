"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, Search } from "lucide-react";
import { cn } from "@/lib/utils";

export type PickerBrand = { slug: string; name: string; sub?: string; badge?: number; href: string };

/** Yüzlerce markada da çalışan aranabilir marka seçici. Seçim URL'ye yazılır. */
export function BrandPicker({ brands, current, all, label = "Marka" }: { brands: PickerBrand[]; current: string | null; all?: { label: string; href: string }; label?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const selected = brands.find((b) => b.slug === current);

  const options = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("tr");
    const list = q ? brands.filter((b) => `${b.name} ${b.sub ?? ""}`.toLocaleLowerCase("tr").includes(q)) : brands;
    const head = all && !q ? [{ slug: "", name: all.label, href: all.href } as PickerBrand] : [];
    return [...head, ...list];
  }, [brands, query, all]);

  useEffect(() => {
    if (!open) return;
    input.current?.focus();
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const go = (b: PickerBrand) => {
    setOpen(false);
    setQuery("");
    router.push(b.href);
  };

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          setOpen((v) => !v);
          setCursor(0);
        }}
        className="inline-flex h-10 min-w-64 items-center gap-2.5 rounded-xl border bg-card px-3 text-sm hover:border-primary/40"
      >
        <span className="grid size-6 shrink-0 place-items-center rounded-md bg-primary/10 text-xs font-bold text-primary">{(selected?.name ?? "•").slice(0, 1)}</span>
        <span className="min-w-0 flex-1 text-left">
          <span className="block text-[10px] leading-none text-muted-foreground">{label}</span>
          <span className="block truncate font-semibold">{selected?.name ?? all?.label ?? "Seç"}</span>
        </span>
        <ChevronDown className="size-4 text-muted-foreground" />
      </button>
      {open ? (
        <div className="absolute top-full left-0 z-40 mt-1.5 w-80 overflow-hidden rounded-xl border bg-card shadow-xl">
          <div className="flex items-center gap-2 border-b px-3">
            <Search className="size-4 text-muted-foreground" />
            <input
              ref={input}
              value={query}
              placeholder={`${brands.length} marka içinde ara`}
              onChange={(e) => {
                setQuery(e.target.value);
                setCursor(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setCursor((c) => Math.min(c + 1, options.length - 1));
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setCursor((c) => Math.max(c - 1, 0));
                } else if (e.key === "Enter" && options[cursor]) {
                  go(options[cursor]);
                } else if (e.key === "Escape") setOpen(false);
              }}
              className="h-10 flex-1 bg-transparent text-sm outline-none"
            />
          </div>
          <ul role="listbox" className="max-h-80 overflow-y-auto p-1">
            {options.map((b, i) => {
              const on = b.slug ? b.slug === current : !current;
              return (
                <li key={b.slug || "_all"} role="option" aria-selected={on}>
                  <button
                    type="button"
                    onMouseEnter={() => setCursor(i)}
                    onClick={() => go(b)}
                    className={cn("flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm", i === cursor && "bg-muted")}
                  >
                    <span className="grid size-6 shrink-0 place-items-center rounded-md bg-primary/10 text-xs font-bold text-primary">{b.slug ? b.name.slice(0, 1) : "•"}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{b.name}</span>
                      {b.sub ? <span className="block truncate text-xs text-muted-foreground">{b.sub}</span> : null}
                    </span>
                    {b.badge ? <span className="rounded-full bg-primary/10 px-1.5 text-xs font-semibold text-primary tabular-nums">{b.badge}</span> : null}
                    {on ? <Check className="size-4 text-primary" /> : null}
                  </button>
                </li>
              );
            })}
            {!options.length ? <li className="px-3 py-6 text-center text-sm text-muted-foreground">Eşleşen marka yok.</li> : null}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
