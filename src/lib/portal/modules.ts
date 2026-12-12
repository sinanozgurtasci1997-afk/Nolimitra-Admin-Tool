import { BarChart3, Camera, FileText, KanbanSquare, LifeBuoy, Plug, Search, type LucideIcon } from "lucide-react";
import type { ModuleKey } from "@/lib/portal/sample";

export type Tile = {
  key: string;
  label: string;
  href: string;
  icon: LucideIcon;
  tone: string;
  module?: ModuleKey;
};

// Kutucuk ve üst menü aynı listeden beslenir.
export const TILES: Tile[] = [
  { key: "seo", label: "SEO", href: "seo", icon: Search, tone: "text-[oklch(0.52_0.16_262)]", module: "seo" },
  { key: "sosyal", label: "Sosyal Medya", href: "sosyal", icon: Camera, tone: "text-[oklch(0.58_0.2_350)]", module: "social" },
  { key: "performans", label: "Performans", href: "performans", icon: BarChart3, tone: "text-[oklch(0.64_0.15_55)]", module: "performance" },
  { key: "isler", label: "İşlerimiz", href: "isler", icon: KanbanSquare, tone: "text-[oklch(0.5_0.17_290)]" },
  { key: "raporlar", label: "Raporlar", href: "raporlar", icon: FileText, tone: "text-[oklch(0.45_0.03_264)]" },
  { key: "baglantilar", label: "Bağlantılar", href: "baglantilar", icon: Plug, tone: "text-[oklch(0.55_0.11_190)]" },
  { key: "destek", label: "Destek", href: "destek", icon: LifeBuoy, tone: "text-[oklch(0.55_0.02_264)]" },
];
