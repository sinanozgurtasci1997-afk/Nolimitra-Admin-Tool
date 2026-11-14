import { Suspense } from "react";
import { connection } from "next/server";
import { EmptyState, Gate, MoneyLock, MonthSwitch, PageFallback, ServicePill, Stat } from "@/components/bits";
import { DeleteExpense, ExpenseDialog, RevenueForm } from "@/components/forms";
import { resolveActor } from "@/lib/access";
import { withDesk } from "@/lib/gate";
import { first, formatMoney } from "@/lib/format";
import { isPeriod, istanbulToday } from "@/lib/dates";
import { EXPENSE_CATEGORY_LABEL, EXPENSE_STATUS_LABEL, REVENUE_STATUS_LABEL } from "@/lib/labels";
import { listCompanies, listExpenses, listRevenue, syncDesk } from "@/lib/queries";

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
    const [revenue, expenses, companies] = await Promise.all([
      listRevenue(month),
      listExpenses(month),
      listCompanies(today),
    ]);
    return { locked: false as const, revenue, expenses, companies };
  });
  if (!result.viewer) return <Gate />;
  if (result.data.locked) return <MoneyLock />;
  const { revenue, expenses, companies } = result.data;
  const expected = revenue.filter((row) => row.currency === "TRY").reduce((sum, row) => sum + row.expected, 0);
  const collected = revenue.filter((row) => row.currency === "TRY").reduce((sum, row) => sum + row.collected, 0);
  const ops = expenses
    .filter((row) => row.currency === "TRY" && row.category !== "reklam_aktarma")
    .reduce((sum, row) => sum + row.amount, 0);
  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-4xl tracking-tight">Aylık defter</h1>
          <p className="mt-1 text-sm text-muted-foreground">Hizmet hattına göre kesilecek tutar ve ajans gideri.</p>
        </div>
        <MonthSwitch path="/aylik" month={month} />
      </div>
      <section className="grid gap-3 sm:grid-cols-3">
        <Stat label="Kesilecek" value={formatMoney(expected)} />
        <Stat label="Tahsil" value={formatMoney(collected)} />
        <Stat label="İşletme gideri" value={formatMoney(ops)} hint="Reklam aktarımı hariç" />
      </section>
      <section className="grid gap-4">
        <h2 className="font-heading text-2xl">Gelir</h2>
        {revenue.length === 0 ? <EmptyState title="Bu ayın defteri boş" body="Yukarıdan sözleşmelerden satır üretin." /> : null}
        {revenue.map((row) => (
          <article key={row.id} className="rounded-2xl border bg-card p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-medium">{row.companyName}</p>
                <p className="text-sm text-muted-foreground">{row.brandName}</p>
              </div>
              <div className="flex items-center gap-2">
                <ServicePill service={row.service} />
                <span className="text-xs text-muted-foreground">{REVENUE_STATUS_LABEL[row.status as keyof typeof REVENUE_STATUS_LABEL] ?? row.status}</span>
              </div>
            </div>
            <RevenueForm
              id={row.id}
              expected={row.expected}
              invoiced={row.invoiced}
              collected={row.collected}
              status={row.status}
              notes={row.notes}
            />
          </article>
        ))}
      </section>
      <section className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-2xl">Gider</h2>
          <ExpenseDialog companies={companies.map((item) => ({ id: item.id, name: item.name }))} period={month} />
        </div>
        <ul className="divide-y rounded-2xl border bg-card">
          {expenses.map((row) => (
            <li key={row.id} className="grid gap-3 px-4 py-3 md:grid-cols-[1fr_auto_auto] md:items-center">
              <div>
                <p className="font-medium">{row.vendor || EXPENSE_CATEGORY_LABEL[row.category as keyof typeof EXPENSE_CATEGORY_LABEL]}</p>
                <p className="text-sm text-muted-foreground">
                  {EXPENSE_CATEGORY_LABEL[row.category as keyof typeof EXPENSE_CATEGORY_LABEL]}
                  {row.companyName ? ` · ${row.companyName}` : ""}
                  {row.category === "reklam_aktarma" ? " · aktarım" : ""}
                </p>
              </div>
              <p className="tabular-nums">
                {formatMoney(row.amount, row.currency)} · {EXPENSE_STATUS_LABEL[row.status as keyof typeof EXPENSE_STATUS_LABEL]}
              </p>
              <DeleteExpense id={row.id} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
