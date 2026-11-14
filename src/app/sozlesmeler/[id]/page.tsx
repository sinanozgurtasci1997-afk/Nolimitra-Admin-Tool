import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { Gate, MoneyLock, PageFallback, PhasePill, ServicePill } from "@/components/bits";
import { ContractEditor, RenewForm } from "@/components/forms";
import { withDesk } from "@/lib/gate";
import { formatDay, formatMoney } from "@/lib/format";
import { dueLabel, istanbulToday } from "@/lib/dates";
import { isId } from "@/lib/validators";
import { resolveActor } from "@/lib/access";
import { getContract, listBrands } from "@/lib/queries";

export const instant = false;
export const metadata = { title: "Sözleşme" };

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageFallback title="Sözleşme" />}>
      <ContractPage params={params} />
    </Suspense>
  );
}

async function ContractPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  if (!isId(id)) notFound();
  const today = istanbulToday();
  const result = await withDesk(async (viewer) => {
    const actor = await resolveActor(viewer);
    if (!actor.money) return { locked: true as const };
    const found = await getContract(id, today);
    if (!found) return { locked: false as const, missing: true as const };
    const brands = (await listBrands()).filter((brand) => brand.companyId === found.contract.companyId);
    return { locked: false as const, missing: false as const, ...found, brands };
  });
  if (!result.viewer) return <Gate />;
  if (result.data.locked) return <MoneyLock />;
  if (result.data.missing) notFound();
  const { contract, events, brands } = result.data;
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="grid gap-4">
        <Link href="/sozlesmeler" className="text-sm text-muted-foreground underline">
          Sözleşmelere dön
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <ServicePill service={contract.service} />
          <PhasePill status={contract.status} endDate={contract.endDate} today={today} />
          <span className="text-sm text-muted-foreground">{dueLabel(today, contract.endDate)}</span>
        </div>
        <h1 className="font-heading text-4xl tracking-tight">{contract.title}</h1>
        <p className="text-sm text-muted-foreground">
          <Link href={`/firmalar/${contract.companyId}`} className="underline">
            {contract.companyName}
          </Link>
          {contract.brandName ? ` · ${contract.brandName}` : ""} · {formatMoney(contract.monthlyFee, contract.currency)} · bitiş {formatDay(contract.endDate)}
        </p>
        <ContractEditor
          companies={[{ id: contract.companyId, name: contract.companyName }]}
          brands={brands.map((brand) => ({ id: brand.id, name: brand.name, companyId: brand.companyId }))}
          contract={contract}
        />
      </div>
      <aside className="grid content-start gap-4">
        <section className="rounded-2xl border bg-card p-4">
          <h2 className="font-heading text-2xl">Uzat</h2>
          <div className="mt-3">
            <RenewForm contractId={contract.id} fee={contract.monthlyFee} />
          </div>
        </section>
        <section className="grid gap-2">
          <h2 className="font-medium">Değişiklikler</h2>
          {events.length === 0 ? <p className="text-sm text-muted-foreground">Henüz ücret ya da bitiş değişmedi.</p> : null}
          <ul className="grid gap-2">
            {events.map((event) => (
              <li key={event.id} className="rounded-xl border bg-card px-3 py-2 text-sm">
                <p>{event.body}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {event.actor} · {event.at}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </aside>
    </div>
  );
}
