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
  BellRing,
  History,
  ShieldCheck,
  KanbanSquare,
  LayoutDashboard,
  Link2,
  ListChecks,
  Megaphone,
  PanelLeftClose,
  PanelLeftOpen,
  Users,
  Wallet,
} from "lucide-react";
import { useRail } from "@/components/desk-chrome";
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
      { href: "/reklam", label: "Reklam merkezi", icon: Megaphone },
      { href: "/onaylar", label: "Onaylar", icon: CheckCheck },
      { href: "/portal", label: "Müşteri portalı", icon: Eye },
    ],
  },
  {
    title: "Yönetim",
    items: [
      { href: "/gecmis", label: "Değişiklik geçmişi", icon: History },
      { href: "/uyarilar", label: "Uyarılar", icon: BellRing },
      { href: "/yetkiler", label: "Roller ve yetkiler", icon: ShieldCheck },
    ],
  },
];

function active(path: string, href: string) {
  if (href === "/") return path === "/";
  return path === href || path.startsWith(`${href}/`);
}

export function SideNav() {
  const path = usePathname();
  const { collapsed, toggle } = useRail();
  return (
    <aside className={cn("relative border-b bg-card md:sticky md:top-0 md:flex md:h-screen md:flex-col md:border-r md:border-b-0", collapsed ? "md:overflow-visible" : "md:overflow-y-auto")}>
      <div className={cn("flex h-14 items-center gap-3 px-4 md:h-16", collapsed ? "md:justify-center md:px-0" : "md:px-5")}>
        <Link href="/" className="flex items-center gap-2.5" aria-label="Atölye ana sayfa">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-sm font-bold text-primary-foreground">N</span>
          <span className={cn("leading-tight", collapsed && "md:hidden")}>
            <span className="block text-base font-bold tracking-tight">nolimitra</span>
            <span className="block text-[11px] text-muted-foreground">Atölye · ajans paneli</span>
          </span>
        </Link>
      </div>
      <nav className={cn("flex gap-1 overflow-x-auto px-3 pb-3 md:block md:flex-1 md:overflow-visible md:pb-4", collapsed && "md:px-2")} aria-label="Ana menü">
        {groups.map((group) => (
          <div key={group.title} className="contents md:mt-3 md:block">
            {collapsed ? (
              <span className="mx-auto my-2 hidden h-px w-8 bg-border md:block" aria-hidden="true" />
            ) : (
              <p className="hidden px-3 pt-2 pb-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground/80 uppercase md:block">{group.title}</p>
            )}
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
                  aria-label={collapsed ? item.label : undefined}
                  className={cn(
                    "group/item relative flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm",
                    collapsed && "md:mx-auto md:size-11 md:justify-center md:p-0",
                    on ? "bg-primary/10 font-semibold text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    collapsed && !on && "md:hover:bg-primary/10 md:hover:text-primary",
                  )}
                >
                  <Icon
                    className={cn("hidden size-4 shrink-0 transition-transform duration-150 md:block", collapsed && "md:size-5 md:group-hover/item:scale-125")}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  <span className={cn(collapsed && "md:hidden")}>{item.label}</span>
                  {collapsed ? (
                    <span
                      role="tooltip"
                      className="pointer-events-none absolute top-1/2 left-full z-50 ml-3 hidden -translate-y-1/2 rounded-lg bg-foreground px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-background opacity-0 shadow-lg transition-opacity group-hover/item:opacity-100 group-focus-visible/item:opacity-100 md:block"
                    >
                      {item.label}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
      <div className={cn("hidden border-t p-2 md:block", collapsed && "md:flex md:justify-center")}>
        <button
          type="button"
          onClick={toggle}
          aria-expanded={!collapsed}
          aria-label={collapsed ? "Menüyü genişlet" : "Menüyü daralt"}
          className={cn("flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground", collapsed ? "size-11 justify-center p-0" : "w-full")}
        >
          {collapsed ? <PanelLeftOpen className="size-5" aria-hidden="true" /> : <PanelLeftClose className="size-4" aria-hidden="true" />}
          {collapsed ? null : "Menüyü daralt"}
        </button>
      </div>
    </aside>
  );
}
