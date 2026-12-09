import { adsKpis, BRANDS, seoKpis, socialKpis, type Brand, type ConnectionState } from "@/lib/portal/sample";

export type PortfolioRow = {
  brand: Brand;
  seo: number | null;
  social: number | null;
  roas: number | null;
  worst: ConnectionState;
  openTasks: number;
  lastLogin: string;
  attention: boolean;
};

const change = (a: number, b: number) => Math.round(((a - b) / b) * 100);
const rank: ConnectionState[] = ["error", "expiring", "off", "connected"];
const SAMPLE_META: Record<string, { tasks: number; login: string }> = {
  nolimitra: { tasks: 4, login: "bugün" },
  "ornek-moda": { tasks: 7, login: "3 gün önce" },
  "ornek-mobilya": { tasks: 2, login: "12 gün önce" },
  "ornek-kozmetik": { tasks: 3, login: "dün" },
};

export function portfolio(): PortfolioRow[] {
  return BRANDS.map((brand) => {
    const s = brand.modules.seo ? seoKpis(brand)[0] : null;
    const f = brand.modules.social ? socialKpis(brand)[0] : null;
    const r = brand.modules.performance ? adsKpis(brand)[2] : null;
    const states: ConnectionState[] = brand.connections.map((c) => c.state).filter((st) => st !== "off");
    const worst = rank.find((st) => states.includes(st)) ?? "off";
    const seo = s ? change(s.value, s.previous) : null;
    return {
      brand,
      seo,
      social: f ? f.value - f.previous : null,
      roas: r ? r.value : null,
      worst,
      openTasks: SAMPLE_META[brand.slug]?.tasks ?? 0,
      lastLogin: SAMPLE_META[brand.slug]?.login ?? "–",
      attention: worst === "error" || (seo !== null && seo < -10),
    };
  });
}
