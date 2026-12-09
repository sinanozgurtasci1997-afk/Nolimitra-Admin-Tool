"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  CalendarDays,
  CheckCheck,
  Eye,
  FileSignature,
  Gauge,
  KanbanSquare,
  LayoutDashboard,
  Link2,
  ListChecks,
  Users,
  Wallet,
} from "lucide-react";
import { warmHref } from "@/components/warm";
import { cn } from "@/lib/utils";

const groups = [
  {
    title: "Ajans",
    items: [
      { href: "/", label: "Özet", icon: LayoutDashboard },
      { href: "/projeler", label: "Projeler", icon: KanbanSquare },
      { href: "/takvim", label: "Takvim", icon: CalendarDays },
      { href: "/plan", label: "Plan", icon: ListChecks },
      { href: "/firmalar", label: "Firmalar", icon: Building2 },
      { href: "/sozlesmeler", label: "Sözleşmeler", icon: FileSignature },
      { href: "/aylik", label: "Aylık", icon: Wallet },
      { href: "/ekip", label: "Ekip", icon: Users },
      { href: "/baglantilar", label: "Bağlantılar", icon: Link2 },
    ],
  },
  {
    title: "Müşteri markaları",
    items: [
      { href: "/portfoy", label: "Portföy", icon: Gauge },
      { href: "/onaylar", label: "Onaylar", icon: CheckCheck },
      { href: "/portal", label: "Müşteri portalı", icon: Eye },
    ],
  },
];

function active(path: string, href: string) {
  if (href === "/") return path === "/";
  return path === href || path.startsWith(`${href}/`);
}

export function SideNav() {
  const path = usePathname();
  return (
    <aside className="border-b bg-card md:sticky md:top-0 md:h-screen md:overflow-y-auto md:border-r md:border-b-0">
      <div className="flex h-14 items-center gap-3 px-4 md:h-16 md:px-5">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-primary text-sm font-bold text-primary-foreground">N</span>
          <span className="leading-tight">
            <span className="block text-base font-bold tracking-tight">nolimitra</span>
            <span className="block text-[11px] text-muted-foreground">Atölye · ajans paneli</span>
          </span>
        </Link>
      </div>
      <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:block md:overflow-visible md:pb-6">
        {groups.map((group) => (
          <div key={group.title} className="contents md:mt-3 md:block">
            <p className="hidden px-3 pt-2 pb-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground/80 uppercase md:block">{group.title}</p>
            {group.items.map((item) => {
              const Icon = item.icon;
              const on = active(path, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onMouseEnter={() => warmHref(item.href, true)}
                  onFocus={() => warmHref(item.href, true)}
                  aria-current={on ? "page" : undefined}
                  className={cn(
                    "flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm",
                    on ? "bg-primary/10 font-semibold text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <Icon className="hidden size-4 md:block" strokeWidth={1.8} aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
    </aside>
  );
}
