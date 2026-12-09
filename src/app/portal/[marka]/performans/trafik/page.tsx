import { nf } from "@/components/portal/charts";
import { money, ratio } from "@/components/portal/ads";
import { Card, PageHead, SampleNote, Table, Td } from "@/components/portal/ui";
import { loadBrand, type BrandParams } from "@/lib/portal/route";
import { channels } from "@/lib/portal/sample";

export const instant = false;

export default async function Traffic({ params }: { params: BrandParams }) {
  await loadBrand(params);
  const rows = channels();
  const total = rows.reduce((t, r) => t + r.sessions, 0);
  return (
    <div className="grid gap-6">
      <PageHead title="Site trafiği" lead="GA4 kanal dağılımı, son 28 gün." right={<SampleNote />} />
      <Card>
        <Table head={["Kanal", "Oturum", "Pay", "Dönüşüm", "Dönüşüm oranı", "Gelir"]}>
          {rows.map((r) => (
            <tr key={r.channel}>
              <Td first className="font-medium">{r.channel}</Td>
              <Td>{nf.format(r.sessions)}</Td>
              <Td>
                <span className="inline-flex items-center gap-2">
                  <span className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-muted sm:inline-block">
                    <span className="block h-full bg-primary" style={{ width: `${(r.sessions / total) * 100}%` }} />
                  </span>
                  %{Math.round((r.sessions / total) * 100)}
                </span>
              </Td>
              <Td>{nf.format(r.conversions)}</Td>
              <Td>%{ratio((r.conversions / r.sessions) * 100)}</Td>
              <Td>{money(r.revenue)}</Td>
            </tr>
          ))}
        </Table>
      </Card>
    </div>
  );
}
