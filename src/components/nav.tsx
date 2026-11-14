"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";

const main = [
  { href: "/", label: "Özet" },
  { href: "/gorevler?pano=ajans", label: "Panolar" },
  { href: "/takvim", label: "Takvim" },
  { href: "/plan", label: "Plan" },
  { href: "/firmalar", label: "Firmalar" },
  { href: "/sozlesmeler", label: "Sözleşmeler" },
  { href: "/aylik", label: "Aylık" },
  { href: "/ekip", label: "Ekip" },
  { href: "/baglantilar", label: "Bağlantılar" },
];

const lines = [
  { href: "/gorevler?pano=seo", label: "SEO" },
  { href: "/gorevler?pano=software", label: "Yazılım" },
  { href: "/gorevler?pano=performance", label: "Performans" },
];

function active(path: string, href: string, pano: string) {
  const [target, query] = href.split("?");
  if (query?.startsWith("pano=")) {
    return path.startsWith("/gorevler") && query.slice(5) === pano;
  }
  if (target === "/") return path === "/";
  if (target === "/gorevler") return path === "/gorevler";
  return path === target || path.startsWith(`${target}/`);
}

export function SideNav() {
  const path = usePathname();
  const pano = useSearchParams().get("pano") ?? "ajans";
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
            className={cn(
              "shrink-0 rounded-lg px-3 py-2 text-sm",
              active(path, item.href, pano) ? "bg-white/15 text-white" : "text-paper/75 hover:bg-white/10 hover:text-paper",
            )}
          >
            {item.label}
          </Link>
        ))}
        <p className="mt-2 hidden px-3 text-[10px] uppercase tracking-[0.16em] text-paper/45 md:block">Hatlar</p>
        {lines.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "shrink-0 rounded-lg px-3 py-2 text-sm",
              active(path, item.href, pano) ? "bg-white/15 text-white" : "text-paper/75 hover:bg-white/10 hover:text-paper",
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
