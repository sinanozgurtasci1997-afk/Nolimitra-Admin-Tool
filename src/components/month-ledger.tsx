"use client";

import { useState } from "react";
import { BoundForm, ExpenseDialog, ExpenseEdit, RevenueRecord, type ExpenseDraft } from "@/components/forms";
import { Panel } from "@/components/panel";
import { ServicePill, Stat } from "@/components/bits";
import { openMonth } from "@/app/actions";
import { formatMoney } from "@/lib/format";
import { EXPENSE_CATEGORY_LABEL, EXPENSE_STATUS_LABEL, REVENUE_STATUS_LABEL, SERVICE_LABEL } from "@/lib/labels";

const REVENUE_ORDER = ["planned", "invoiced", "partial", "collected"];

type RevenueLine = {
  id: string;
  companyName: string;
  brandName: string;
  service: string;
  expected: number;
  invoiced: number;
  collected: number;
  currency: string;
  status: string;
  notes: string;
};

type ExpenseLine = ExpenseDraft & {
  companyName: string;
  currency: string;
};

export function MonthLedger({
  month,
  revenue,
  expenses,
  companies,
}: {
  month: string;
  revenue: RevenueLine[];
  expenses: ExpenseLine[];
  companies: { id: string; name: string }[];
}) {
  const [revenueId, setRevenueId] = useState("");
  const [expenseId, setExpenseId] = useState("");
  const book = revenue.filter((row) => row.currency === "TRY");
  const expected = book.reduce((sum, row) => sum + row.expected, 0);
  const invoiced = book.reduce((sum, row) => sum + row.invoiced, 0);
  const collected = book.reduce((sum, row) => sum + row.collected, 0);
  const ops = expenses
    .filter((row) => row.currency === "TRY" && row.category !== "reklam_aktarma")
    .reduce((sum, row) => sum + row.amount, 0);
  const passthrough = expenses
    .filter((row) => row.currency === "TRY" && row.category === "reklam_aktarma")
    .reduce((sum, row) => sum + row.amount, 0);
  const openRevenue = revenue.find((row) => row.id === revenueId);
  const openExpense = expenses.find((row) => row.id === expenseId);

  return (
    <div className="grid gap-8">
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Stat label="Kesilecek" value={formatMoney(expected)} />
        <Stat label="Faturalanan" value={formatMoney(invoiced)} />
        <Stat label="Tahsil" value={formatMoney(collected)} />
        <Stat label="Kalan" value={formatMoney(expected - collected)} />
        <Stat label="İşletme gideri" value={formatMoney(ops)} hint={`Aktarım ${formatMoney(passthrough)}`} />
      </section>
      <section className="grid gap-3">
        <h2 className="font-heading text-2xl">Gelir</h2>
        {revenue.length === 0 ? (
          <p className="text-sm text-muted-foreground">Bu ay boş. Ayı aç, yürürlükteki sözleşmeler satır olur.</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border bg-card">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr>
                  {["Firma", "Marka", "Hat", "Kesilecek", "Fatura", "Tahsil", "Kalan", "Durum"].map((label) => (
                    <th key={label} className={label === "Firma" || label === "Marka" || label === "Hat" || label === "Durum" ? "px-3 py-2 font-medium" : "px-3 py-2 text-right font-medium"}>
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {revenue.map((row) => (
                  <tr key={row.id} className="cursor-pointer border-t hover:bg-muted/60" onClick={() => setRevenueId(row.id)}>
                    <td className="px-3 py-2 font-medium">{row.companyName}</td>
                    <td className="px-3 py-2">{row.brandName || "Firma geneli"}</td>
                    <td className="px-3 py-2">
                      <ServicePill service={row.service} />
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatMoney(row.expected, row.currency)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatMoney(row.invoiced, row.currency)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatMoney(row.collected, row.currency)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatMoney(row.expected - row.collected, row.currency)}</td>
                    <td className="px-3 py-2">
                      <StepMarks status={row.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <section className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-2xl">Gider</h2>
          <ExpenseDialog companies={companies} period={month} />
        </div>
        {expenses.length === 0 ? <p className="text-sm text-muted-foreground">Bu ay gider yok.</p> : null}
        {expenses.length > 0 ? (
          <div className="overflow-x-auto rounded-2xl border bg-card">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr>
                  {["Kalem", "Kime", "Firma", "Tutar", "Durum"].map((label) => (
                    <th key={label} className={label === "Tutar" ? "px-3 py-2 text-right font-medium" : "px-3 py-2 font-medium"}>
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {expenses.map((row) => (
                  <tr key={row.id} className="cursor-pointer border-t hover:bg-muted/60" onClick={() => setExpenseId(row.id)}>
                    <td className="px-3 py-2">{EXPENSE_CATEGORY_LABEL[row.category as keyof typeof EXPENSE_CATEGORY_LABEL] ?? row.category}</td>
                    <td className="px-3 py-2 font-medium">{row.vendor || "—"}</td>
                    <td className="px-3 py-2">{row.companyName || "Ajans"}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatMoney(row.amount, row.currency)}</td>
                    <td className="px-3 py-2">{EXPENSE_STATUS_LABEL[row.status as keyof typeof EXPENSE_STATUS_LABEL] ?? row.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>
      <Panel open={Boolean(openRevenue)} title={openRevenue?.companyName || "Gelir"} onClose={() => setRevenueId("")} wide>
        {openRevenue ? (
          <div className="grid gap-3">
            <p className="text-sm text-muted-foreground">
              {openRevenue.brandName || "Firma geneli"}
              {openRevenue.service ? ` · ${SERVICE_LABEL[openRevenue.service as keyof typeof SERVICE_LABEL] ?? openRevenue.service}` : ""}
            </p>
            <RevenueRecord
              key={openRevenue.id}
              id={openRevenue.id}
              expected={openRevenue.expected}
              invoiced={openRevenue.invoiced}
              collected={openRevenue.collected}
              status={openRevenue.status}
              notes={openRevenue.notes}
            />
          </div>
        ) : null}
      </Panel>
      <Panel open={Boolean(openExpense)} title={openExpense?.vendor || "Gider"} onClose={() => setExpenseId("")}>
        {openExpense ? (
          <ExpenseEdit
            key={openExpense.id}
            period={month}
            companies={companies}
            expense={openExpense}
          />
        ) : null}
      </Panel>
    </div>
  );
}

export function OpenMonth({ month }: { month: string }) {
  return (
    <BoundForm action={openMonth} submitLabel="Ayı aç">
      <input type="hidden" name="period" value={month} />
    </BoundForm>
  );
}

function StepMarks({ status }: { status: string }) {
  const at = REVENUE_ORDER.indexOf(status);
  return (
    <span className="inline-flex items-center gap-1">
      {REVENUE_ORDER.map((id, index) => (
        <span key={id} className={index <= at ? "size-1.5 rounded-full bg-foreground" : "size-1.5 rounded-full bg-border"} />
      ))}
      <span className="ml-1 text-xs">{REVENUE_STATUS_LABEL[status as keyof typeof REVENUE_STATUS_LABEL] ?? status}</span>
    </span>
  );
}
