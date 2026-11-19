"use client";

import { useState } from "react";
import { BoundForm, ExpenseDialog, type ExpenseDraft } from "@/components/forms";
import { Field } from "@/components/fields";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/panel";
import { ServicePill, Stat } from "@/components/bits";
import { openMonth, postCollection, postInvoice, postPayment } from "@/app/actions";
import { formatMoney } from "@/lib/format";
import { EXPENSE_CATEGORY_LABEL, SERVICE_LABEL } from "@/lib/labels";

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

type Move = {
  id: string;
  revenueId: string;
  expenseId: string;
  kind: string;
  amount: number;
  entryDate: string;
  reference: string;
  notes: string;
};

export function MonthLedger({
  month,
  today,
  revenue,
  expenses,
  companies,
  moves,
}: {
  month: string;
  today: string;
  revenue: RevenueLine[];
  expenses: ExpenseLine[];
  companies: { id: string; name: string }[];
  moves: Move[];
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
                  {["Firma", "Marka", "Hat", "Kesilecek", "Fatura", "Tahsil", "Kalan", "Sıradaki"].map((label) => (
                    <th key={label} className={label === "Kesilecek" || label === "Fatura" || label === "Tahsil" || label === "Kalan" ? "px-3 py-2 text-right font-medium" : "px-3 py-2 font-medium"}>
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
                    <td className="px-3 py-2 text-sm">{revenueNext(row)}</td>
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
                  {["Kalem", "Kime", "Firma", "Tutar", "Sıradaki"].map((label) => (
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
                    <td className="px-3 py-2">{row.status === "paid" ? "Ödendi" : "Ödeme kaydı"}</td>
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
            <RevenueFollow key={openRevenue.id} row={openRevenue} today={today} moves={moves.filter((item) => item.revenueId === openRevenue.id)} />
          </div>
        ) : null}
      </Panel>
      <Panel open={Boolean(openExpense)} title={openExpense?.vendor || "Gider"} onClose={() => setExpenseId("")}>
        {openExpense ? (
          <ExpenseFollow key={openExpense.id} row={openExpense} today={today} move={moves.find((item) => item.expenseId === openExpense.id && item.kind === "payment")} />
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

function revenueNext(row: RevenueLine) {
  if (row.invoiced <= 0) return "Fatura kes";
  if (row.collected < row.invoiced) return "Tahsilat gir";
  return "Kapandı";
}

function RevenueFollow({ row, today, moves }: { row: RevenueLine; today: string; moves: Move[] }) {
  const remaining = Math.max(0, row.invoiced - row.collected);
  const next = revenueNext(row);
  return (
    <div className="grid gap-4">
      <p className="text-sm tabular-nums">
        Kesilecek {formatMoney(row.expected, row.currency)} · Fatura {formatMoney(row.invoiced, row.currency)} · Tahsil {formatMoney(row.collected, row.currency)}
      </p>
      <MoveList moves={moves} currency={row.currency} />
      {next === "Fatura kes" ? (
        <BoundForm action={postInvoice} submitLabel="Faturayı kaydet">
          <input type="hidden" name="revenue_id" value={row.id} />
          <Field label="Fatura tarihi">
            <Input name="entry_date" type="date" required defaultValue={today} />
          </Field>
          <Field label="Fatura no">
            <Input name="reference" maxLength={40} />
          </Field>
          <Field label="Tutar">
            <Input name="amount" inputMode="decimal" required defaultValue={String(row.expected)} />
          </Field>
        </BoundForm>
      ) : null}
      {next === "Tahsilat gir" ? (
        <BoundForm action={postCollection} submitLabel="Tahsilatı kaydet">
          <input type="hidden" name="revenue_id" value={row.id} />
          <Field label="Tahsilat tarihi">
            <Input name="entry_date" type="date" required defaultValue={today} />
          </Field>
          <Field label="Tutar">
            <Input name="amount" inputMode="decimal" required defaultValue={String(remaining)} />
          </Field>
          <Field label="Not">
            <Input name="notes" maxLength={400} />
          </Field>
        </BoundForm>
      ) : null}
      {next === "Kapandı" ? <p className="text-sm text-muted-foreground">Bu satır kapandı.</p> : null}
    </div>
  );
}

function ExpenseFollow({ row, today, move }: { row: ExpenseLine; today: string; move?: Move }) {
  return (
    <div className="grid gap-4">
      <p className="text-sm">
        {EXPENSE_CATEGORY_LABEL[row.category as keyof typeof EXPENSE_CATEGORY_LABEL] ?? row.category}
        {" · "}
        {formatMoney(row.amount, row.currency)}
      </p>
      {move ? <MoveList moves={[move]} currency={row.currency} /> : null}
      {row.status === "paid" ? (
        <p className="text-sm text-muted-foreground">Ödeme kaydı duruyor.</p>
      ) : (
        <BoundForm action={postPayment} submitLabel="Ödemeyi kaydet">
          <input type="hidden" name="expense_id" value={row.id} />
          <Field label="Ödeme tarihi">
            <Input name="entry_date" type="date" required defaultValue={today} />
          </Field>
          <Field label="Not">
            <Input name="notes" maxLength={400} />
          </Field>
        </BoundForm>
      )}
    </div>
  );
}

function MoveList({ moves, currency }: { moves: Move[]; currency: string }) {
  if (!moves.length) return <p className="text-sm text-muted-foreground">Henüz kayıt yok.</p>;
  const name = { invoice: "Fatura", collection: "Tahsilat", payment: "Ödeme" };
  return (
    <ol className="grid gap-2">
      {moves.map((move) => (
        <li key={move.id} className="flex items-baseline justify-between gap-3 text-sm">
          <span>
            {move.entryDate} · {name[move.kind as keyof typeof name] ?? move.kind}
            {move.reference ? ` · ${move.reference}` : ""}
            {move.notes ? ` · ${move.notes}` : ""}
          </span>
          <span className="tabular-nums">{formatMoney(move.amount, currency)}</span>
        </li>
      ))}
    </ol>
  );
}
