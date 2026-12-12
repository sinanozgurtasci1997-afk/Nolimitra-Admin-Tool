import { nf } from "@/components/portal/charts";
import { Pill, Td } from "@/components/portal/ui";
import type { Campaign } from "@/lib/portal/sample";

export const money = (v: number) => `₺${nf.format(Math.round(v))}`;
export const ratio = (v: number) => v.toLocaleString("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

const status = { active: { tone: "good", label: "Aktif" }, paused: { tone: "warn", label: "Durduruldu" }, ended: { tone: "muted", label: "Bitti" } } as const;

export function CampaignRow({ c }: { c: Campaign }) {
  const roas = c.revenue / c.spend;
  return (
    <tr>
      <Td first>
        <p className="font-medium">{c.name}</p>
        <p className="text-xs text-muted-foreground">{c.objective}</p>
      </Td>
      <Td>
        <Pill tone={status[c.status].tone}>{status[c.status].label}</Pill>
      </Td>
      <Td>{money(c.spend)}</Td>
      <Td>{money(c.revenue)}</Td>
      <Td className={roas >= 3 ? "text-good" : roas < 1.5 ? "text-bad" : ""}>{ratio(roas)}</Td>
      <Td>{nf.format(c.clicks)}</Td>
      <Td>%{ratio((c.clicks / c.impressions) * 100)}</Td>
      <Td>{c.purchases ? money(c.spend / c.purchases) : "–"}</Td>
    </tr>
  );
}

export const CAMPAIGN_HEAD = ["Kampanya", "Durum", "Harcama", "Gelir", "ROAS", "Tıklama", "CTR", "Sipariş başı"];
