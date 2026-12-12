import { adsKpis, adsSeries, BRANDS, seoKpis, seoSeries, socialKpis, socialSeries, type Brand, type ConnectionState, type DayPoint } from "@/lib/portal/sample";

export type PortfolioRow = {
  brand: Brand;
  seo: number | null;
  social: number | null;
  roas: number | null;
  worst: ConnectionState;
  openTasks: number;
  lastLogin: string;
  attention: boolean;
  /** Dikkat nedeni, kartta tek satır gösterilir. */
  reason: string;
  spend: number | null;
  approvals: number;
  trend: { seo: DayPoint[] | null; social: DayPoint[] | null; ads: DayPoint[] | null };
};

function weeklyTail(points: DayPoint[], weeks = 12): DayPoint[] {
  const out: DayPoint[] = [];
  for (let i = points.length - weeks * 7; i < points.length; i += 7) {
    const slice = points.slice(Math.max(i, 0), i + 7);
    out.push({ date: slice[0].date, value: slice.reduce((t, p) => t + p.value, 0) });
  }
  return out;
}

const change = (a: number, b: number) => Math.round(((a - b) / b) * 100);
const rank: ConnectionState[] = ["error", "expiring", "off", "connected"];
const SAMPLE_META: Record<string, { tasks: number; login: string; approvals: number }> = {
  nolimitra: { tasks: 4, login: "bugün", approvals: 6 },
  "ornek-moda": { tasks: 7, login: "3 gün önce", approvals: 3 },
  "ornek-mobilya": { tasks: 2, login: "12 gün önce", approvals: 0 },
  "ornek-kozmetik": { tasks: 3, login: "dün", approvals: 1 },
};

export function portfolio(): PortfolioRow[] {
  return BRANDS.map((brand) => {
    const s = brand.modules.seo ? seoKpis(brand)[0] : null;
    const f = brand.modules.social ? socialKpis(brand)[0] : null;
    const r = brand.modules.performance ? adsKpis(brand)[2] : null;
    const states: ConnectionState[] = brand.connections.map((c) => c.state).filter((st) => st !== "off");
    const worst = rank.find((st) => states.includes(st)) ?? "off";
    const seo = s ? change(s.value, s.previous) : null;
    const broken = brand.connections.find((c) => c.state === "error");
    const reason = broken ? `${broken.label} bağlantısı koptu` : seo !== null && seo < -10 ? `Organik tıklama %${Math.abs(seo)} düştü` : "";
    const spendKpi = brand.modules.performance ? adsKpis(brand)[0] : null;
    return {
      reason,
      spend: spendKpi ? spendKpi.value : null,
      approvals: SAMPLE_META[brand.slug]?.approvals ?? 0,
      trend: {
        seo: brand.modules.seo ? weeklyTail(seoSeries(brand).clicks) : null,
        social: brand.modules.social ? weeklyTail(socialSeries(brand).reach) : null,
        ads: brand.modules.performance ? weeklyTail(adsSeries(brand).revenue) : null,
      },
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
