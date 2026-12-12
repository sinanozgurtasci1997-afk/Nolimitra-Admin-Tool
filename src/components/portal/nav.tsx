"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Lock } from "lucide-react";
import { cn } from "@/lib/utils";

export type NavItem = { href: string; label: string; locked?: boolean };

// Giriş ekranında kutucuklar zaten modülleri gösterir; üst menü yalnızca modül sayfalarında görünür.
export function PortalNav({ items, home }: { items: NavItem[]; home: string }) {
  const path = usePathname();
  if (path === home) return null;
  return (
    <nav className="flex justify-center gap-1 overflow-x-auto" aria-label="Modüller">
      {items.map((item) => {
        const active = path === item.href || path.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm",
              active ? "bg-primary/10 font-semibold text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {item.label}
            {item.locked ? <Lock className="size-3" aria-label="kapalı" /> : null}
          </Link>
        );
      })}
    </nav>
  );
}

export function SubNav({ items }: { items: NavItem[] }) {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto rounded-xl border bg-card p-1" aria-label="Bölümler">
      {items.map((item, i) => {
        const active = i === 0 ? path === item.href : path.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "shrink-0 rounded-lg px-3 py-1.5 text-sm",
              active ? "bg-primary/10 font-medium text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
