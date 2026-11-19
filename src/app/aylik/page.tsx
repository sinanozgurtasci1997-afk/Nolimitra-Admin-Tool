import { Suspense } from "react";
import { connection } from "next/server";
import { Gate, MoneyLock, MonthSwitch, PageFallback } from "@/components/bits";
import { MonthLedger, OpenMonth } from "@/components/month-ledger";
import { resolveActor } from "@/lib/access";
import { withDesk } from "@/lib/gate";
import { first } from "@/lib/format";
import { isPeriod, istanbulToday } from "@/lib/dates";
import { listCompanies, listExpenses, listLedgerMoves, listRevenue, syncDesk } from "@/lib/queries";

export const instant = false;
export const metadata = { title: "Aylık" };

type Search = Promise<Record<string, string | string[] | undefined>>;

export default function Page({ searchParams }: { searchParams: Search }) {
  return (
    <Suspense fallback={<PageFallback title="Aylık" />}>
      <MonthPage searchParams={searchParams} />
    </Suspense>
  );
}

async function MonthPage({ searchParams }: { searchParams: Search }) {
  await connection();
  const params = await searchParams;
  const today = istanbulToday();
  const requested = first(params.ay);
  const month = isPeriod(requested) ? requested : today.slice(0, 7);
  const result = await withDesk(async (viewer) => {
    await syncDesk(today);
    const actor = await resolveActor(viewer);
    if (!actor.money) return { locked: true as const };
    const [revenue, expenses, companies, moves] = await Promise.all([
      listRevenue(month),
      listExpenses(month),
      listCompanies(today),
      listLedgerMoves(month),
    ]);
    return { locked: false as const, revenue, expenses, companies, moves };
  });
  if (!result.viewer) return <Gate />;
  if (result.data.locked) return <MoneyLock />;
  const { revenue, expenses, companies, moves } = result.data;
  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-4xl tracking-tight">Aylık defter</h1>
          <p className="mt-1 text-sm text-muted-foreground">Sözleşmeden satır, satırdan fatura ve tahsil.</p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <MonthSwitch path="/aylik" month={month} />
          <OpenMonth month={month} />
        </div>
      </div>
      <MonthLedger
        month={month}
        today={today}
        moves={moves}
        companies={companies.map((item) => ({ id: item.id, name: item.name }))}
        revenue={revenue.map((row) => ({
          id: row.id,
          companyName: row.companyName,
          brandName: row.brandName,
          service: row.service,
          expected: row.expected,
          invoiced: row.invoiced,
          collected: row.collected,
          currency: row.currency,
          status: row.status,
          notes: row.notes,
        }))}
        expenses={expenses.map((row) => ({
          id: row.id,
          category: row.category,
          vendor: row.vendor,
          amount: row.amount,
          status: row.status,
          service: row.service,
          companyId: row.companyId,
          companyName: row.companyName,
          currency: row.currency,
          notes: row.notes,
        }))}
      />
    </div>
  );
}
