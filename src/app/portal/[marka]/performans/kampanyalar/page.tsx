import { CAMPAIGN_HEAD, CampaignRow } from "@/components/portal/ads";
import { Card, PageHead, SampleNote, Table } from "@/components/portal/ui";
import { loadBrand, type BrandParams } from "@/lib/portal/route";
import { campaigns } from "@/lib/portal/sample";

export const instant = false;

export default async function Campaigns({ params }: { params: BrandParams }) {
  await loadBrand(params);
  return (
    <div className="grid gap-6">
      <PageHead title="Kampanyalar" lead="Son 28 gün. Reklam seti ve reklam kırılımı Faz 2'de canlı veriyle açılacak." right={<SampleNote />} />
      <Card>
        <Table head={CAMPAIGN_HEAD}>
          {campaigns().map((c) => (
            <CampaignRow key={c.name} c={c} />
          ))}
        </Table>
      </Card>
    </div>
  );
}
