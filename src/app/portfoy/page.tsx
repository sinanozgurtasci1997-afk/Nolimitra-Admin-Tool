import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Gate, PageFallback } from "@/components/bits";
import { ConnectionPill } from "@/components/portal/connections";
import { Pill, Table, Td } from "@/components/portal/ui";
import { withDesk } from "@/lib/gate";
import { portfolio } from "@/lib/portal/portfolio";
import { PLATFORM_LABEL } from "@/lib/portal/sample";
import { cn } from "@/lib/utils";

export const instant = false;
export const metadata = { title: "Portföy" };

export default function Page() {
  return (
    <div className="grid gap-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Müşteri portalı</p>
        <h1 className="font-heading text-4xl tracking-tight">Portföy</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Bütün markalar tek tabloda, son 28 gün. Kırmızı satır önce bakılacak marka: kopan bağlantı ya da %10&apos;dan fazla organik düşüş.
        </p>
      </div>
      <Suspense fallback={<PageFallback title="Portföy" head={false} />}>
        <PortfolioTable />
      </Suspense>
    </div>
  );
}

const signed = (v: number, suffix = "") => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toLocaleString("tr-TR")}${suffix}`;

async function PortfolioTable() {
  await connection();
  const result = await withDesk(async () => portfolio());
  if (!result.viewer) return <Gate />;
  const rows = result.data;
  return (
    <section className="rounded-2xl border bg-card p-5">
      <Table head={["Marka", "Modüller", "Organik tıklama", "Yeni takipçi", "ROAS", "Bağlantılar", "Açık iş", "Son müşteri girişi"]}>
        {rows.map((r) => (
          <tr key={r.brand.slug} className={cn(r.attention && "bg-bad/5")}>
            <Td first>
              <Link href={`/portfoy/${r.brand.slug}`} className="font-medium hover:underline">
                {r.brand.name}
              </Link>
              <p className="text-xs text-muted-foreground">
                {PLATFORM_LABEL[r.brand.platform]}
                {r.brand.sample ? " · örnek marka" : ""}
              </p>
            </Td>
            <Td>
              <span className="inline-flex flex-wrap justify-end gap-1">
                {r.brand.modules.seo ? <Pill tone="info">SEO</Pill> : null}
                {r.brand.modules.social ? <Pill tone="info">Sosyal</Pill> : null}
                {r.brand.modules.performance ? <Pill tone="info">Performans</Pill> : null}
              </span>
            </Td>
            <Td className={r.seo === null ? "text-muted-foreground" : r.seo >= 0 ? "text-good" : "text-bad"}>{r.seo === null ? "–" : signed(r.seo, "%")}</Td>
            <Td>{r.social === null ? <span className="text-muted-foreground">–</span> : signed(r.social)}</Td>
            <Td>{r.roas === null ? <span className="text-muted-foreground">–</span> : r.roas.toLocaleString("tr-TR", { maximumFractionDigits: 1 })}</Td>
            <Td>
              <ConnectionPill state={r.worst} />
            </Td>
            <Td>{r.openTasks}</Td>
            <Td className="text-muted-foreground">{r.lastLogin}</Td>
          </tr>
        ))}
      </Table>
      <p className="mt-4 text-xs text-muted-foreground">Örnek veri · Gerçek rakamlar Faz 2&apos;de gece eşitlemesinden gelecek.</p>
    </section>
  );
}
