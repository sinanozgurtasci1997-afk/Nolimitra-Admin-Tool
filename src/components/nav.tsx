"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { warmHref } from "@/components/warm";
import { cn } from "@/lib/utils";

const main = [
  { href: "/", label: "Özet" },
  { href: "/projeler", label: "Projeler" },
  { href: "/takvim", label: "Takvim" },
  { href: "/plan", label: "Plan" },
  { href: "/firmalar", label: "Firmalar" },
  { href: "/sozlesmeler", label: "Sözleşmeler" },
  { href: "/aylik", label: "Aylık" },
  { href: "/ekip", label: "Ekip" },
  { href: "/baglantilar", label: "Bağlantılar" },
  { href: "/portfoy", label: "Portföy" },
  { href: "/onaylar", label: "Onaylar" },
  { href: "/portal", label: "Müşteri portalı" },
];

function active(path: string, href: string) {
  if (href === "/") return path === "/";
  return path === href || path.startsWith(`${href}/`);
}

export function SideNav() {
  const path = usePathname();
  return (
    <aside className="bg-pine text-paper md:min-h-screen">
      <div className="flex items-baseline justify-between gap-3 px-4 py-4 md:px-5">
        <Link href="/" className="font-heading text-3xl tracking-tight text-paper">
          Atölye
        </Link>
        <span className="text-[10px] uppercase tracking-[0.18em] text-paper/60">ajans masası</span>
      </div>
      <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:overflow-visible md:px-3 md:pb-6">
        {main.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            onMouseEnter={() => warmHref(item.href, true)}
            onFocus={() => warmHref(item.href, true)}
            className={cn(
              "shrink-0 rounded-lg px-3 py-2 text-sm",
              active(path, item.href) ? "bg-white/15 text-white" : "text-paper/75 hover:bg-white/10 hover:text-paper",
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
