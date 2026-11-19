import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { EmptyState, Gate, MoneyLock, PageFallback, PhasePill, ServicePill } from "@/components/bits";
import { ContractDialog } from "@/components/forms";
import { resolveActor } from "@/lib/access";
import { withDesk } from "@/lib/gate";
import { first, formatDay, formatMoney, hrefWith } from "@/lib/format";
import { istanbulToday } from "@/lib/dates";
import { isOneOf, SERVICES, SERVICE_LABEL } from "@/lib/labels";
import { listBrands, listCompanies, listContracts } from "@/lib/queries";

export const instant = false;
export const metadata = { title: "Sözleşmeler" };

type Search = Promise<Record<string, string | string[] | undefined>>;

export default function Page({ searchParams }: { searchParams: Search }) {
  return (
    <div className="grid gap-6">
      <div>
        <h1 className="font-heading text-4xl tracking-tight">Sözleşmeler</h1>
        <p className="mt-1 text-sm text-muted-foreground">Yürürlükteki aylıklar ve bitiş sırası.</p>
      </div>
      <Suspense fallback={<PageFallback title="Sözleşmeler" head={false} />}>
        <ContractsPage searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ContractsPage({ searchParams }: { searchParams: Search }) {
  await connection();
  const params = await searchParams;
  const service = first(params.hizmet);
  const today = istanbulToday();
  const result = await withDesk(async (viewer) => {
    const actor = await resolveActor(viewer);
    if (!actor.money) return null;
    const [contracts, companies, brands] = await Promise.all([
      listContracts(today, isOneOf(service, SERVICES) ? service : ""),
      listCompanies(today),
      listBrands(),
    ]);
    return { contracts, companies, brands };
  });
  if (!result.viewer) return <Gate />;
  if (!result.data) return <MoneyLock />;
  const { contracts, companies, brands } = result.data;
  const activeTry = contracts
    .filter((item) => item.status === "active" && item.currency === "TRY")
    .reduce((sum, item) => sum + item.monthlyFee, 0);
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">
            Yürürlükteki TRY toplamı {formatMoney(activeTry)}. Bitişler yakından uzağa.
          </p>
        </div>
        <ContractDialog
          companies={companies.map((item) => ({ id: item.id, name: item.name }))}
          brands={brands.map((item) => ({ id: item.id, name: item.name, companyId: item.companyId }))}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href="/sozlesmeler" className={!service ? "rounded-full bg-foreground px-3 py-1 text-sm text-background" : "rounded-full border bg-card px-3 py-1 text-sm"}>
          Tümü
        </Link>
        {SERVICES.map((item) => (
          <Link
            key={item}
            href={hrefWith("/sozlesmeler", {}, { hizmet: item })}
            className={service === item ? "rounded-full bg-foreground px-3 py-1 text-sm text-background" : "rounded-full border bg-card px-3 py-1 text-sm"}
          >
            {SERVICE_LABEL[item]}
          </Link>
        ))}
      </div>
      {contracts.length === 0 ? <EmptyState title="Sözleşme yok" body="Bir firma için aylık ücret ve bitiş tarihi girin." /> : null}
      <div className="overflow-x-auto rounded-2xl border bg-card">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="text-left text-muted-foreground">
            <tr className="border-b">
              <th className="px-4 py-3 font-medium">Firma</th>
              <th className="px-4 py-3 font-medium">Hizmet</th>
              <th className="px-4 py-3 font-medium">Aylık</th>
              <th className="px-4 py-3 font-medium">Bitiş</th>
              <th className="px-4 py-3 font-medium">Durum</th>
            </tr>
          </thead>
          <tbody>
            {contracts.map((item) => (
              <tr key={item.id} className="border-b last:border-0">
                <td className="px-4 py-3">
                  <Link href={`/firmalar/${item.companyId}`} className="font-medium underline">
                    {item.companyName}
                  </Link>
                  <Link href={`/sozlesmeler/${item.id}`} className="text-muted-foreground underline">
                    {item.title}
                  </Link>
                </td>
                <td className="px-4 py-3">
                  <ServicePill service={item.service} />
                </td>
                <td className="px-4 py-3 tabular-nums">{formatMoney(item.monthlyFee, item.currency)}</td>
                <td className="px-4 py-3">
                  {formatDay(item.endDate)}
                  <p className="text-muted-foreground">{item.daysLeft < 0 ? `${Math.abs(item.daysLeft)} gün geçti` : `${item.daysLeft} gün`}</p>
                </td>
                <td className="px-4 py-3">
                  <PhasePill status={item.status} endDate={item.endDate} today={today} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
