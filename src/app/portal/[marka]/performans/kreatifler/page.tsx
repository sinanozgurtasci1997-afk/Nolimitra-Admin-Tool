import { money, ratio } from "@/components/portal/ads";
import { MediaTile } from "@/components/portal/media";
import { PageHead, Pill, SampleNote } from "@/components/portal/ui";
import { loadBrand, type BrandParams } from "@/lib/portal/route";
import { creatives } from "@/lib/portal/sample";

export const instant = false;

export default async function Creatives({ params }: { params: BrandParams }) {
  await loadBrand(params);
  const list = [...creatives()].sort((a, b) => b.roas - a.roas);
  return (
    <div className="grid gap-6">
      <PageHead
        title="Kreatifler"
        lead="Reklam görsel ve videoları, getirisine göre sıralı. Kazanan bir reklamın varyasyonlarını Stüdyo'da üretebilirsiniz."
        right={<SampleNote />}
      />
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((c) => (
          <li key={c.name} className="grid gap-3 rounded-2xl border bg-card p-3">
            <MediaTile hue={c.hue} type={c.type === "video" ? "reels" : c.type} caption={c.name} />
            <div className="flex items-center justify-between">
              <Pill tone={c.roas >= 3 ? "good" : c.roas < 1.5 ? "bad" : "warn"}>ROAS {ratio(c.roas)}</Pill>
              <span className="text-xs text-muted-foreground tabular-nums">
                {money(c.spend)} · CTR %{ratio(c.ctr)}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">{c.campaign}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
