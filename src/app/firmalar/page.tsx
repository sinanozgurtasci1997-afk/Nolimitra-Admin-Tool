import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { EmptyState, Gate, PageFallback } from "@/components/bits";
import { CompanyDialog } from "@/components/forms";
import { withDesk } from "@/lib/gate";
import { first, formatDay, formatMoney } from "@/lib/format";
import { istanbulToday } from "@/lib/dates";
import { COMPANY_STATUS_LABEL } from "@/lib/labels";
import { resolveActor } from "@/lib/access";
import { listCompanies } from "@/lib/queries";

export const instant = false;
export const metadata = { title: "Firmalar" };

type Search = Promise<Record<string, string | string[] | undefined>>;

export default function Page({ searchParams }: { searchParams: Search }) {
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-4xl tracking-tight">Firmalar</h1>
          <p className="mt-1 text-sm text-muted-foreground">Her firmanın markaları, sözleşmesi ve panelleri bir yerde.</p>
        </div>
        <CompanyDialog />
      </div>
      <Suspense fallback={<PageFallback title="Firmalar" head={false} />}>
        <CompaniesPage searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function CompaniesPage({ searchParams }: { searchParams: Search }) {
  await connection();
  const params = await searchParams;
  const query = first(params.q).replace(/[%_\\]/g, "").slice(0, 60);
  const today = istanbulToday();
  const result = await withDesk(async (viewer) => ({
    companies: await listCompanies(today, query),
    money: (await resolveActor(viewer)).money,
  }));
  if (!result.viewer) return <Gate />;
  const { companies, money } = result.data;
  return (
    <div className="grid gap-6">
      <form className="flex gap-2">
        <input
          name="q"
          defaultValue={query}
          placeholder="Firma ya da sektör"
          className="h-9 w-full max-w-sm rounded-lg border bg-card px-3 text-sm"
        />
        <button className="rounded-lg border bg-card px-3 text-sm" type="submit">
          Ara
        </button>
      </form>
      {companies.length === 0 ? (
        <EmptyState title="Firma yok" body="İlk firmayı ekleyin. Örnek stüdyo silindiyse özetten geri yüklenebilir." />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {companies.map((company) => (
            <Link key={company.id} href={`/firmalar/${company.id}`} className="rounded-2xl border bg-card p-4 hover:border-copper">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">{company.sector || "Firma"}</p>
                  <h2 className="font-heading text-2xl">{company.name}</h2>
                </div>
                <span className="text-xs text-muted-foreground">{COMPANY_STATUS_LABEL[company.status as keyof typeof COMPANY_STATUS_LABEL] ?? company.status}</span>
              </div>
              <p className="mt-4 text-2xl font-semibold tabular-nums">{money ? formatMoney(company.monthlyTry) : `${company.brandCount} marka`}</p>
              <p className="text-sm text-muted-foreground">
                {company.brandCount} marka
                {company.nextEnd ? ` · sonraki bitiş ${formatDay(company.nextEnd)}` : ""}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
