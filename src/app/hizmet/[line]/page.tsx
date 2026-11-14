import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { Gate, MonthSwitch, PageFallback, ServicePill, Stat } from "@/components/bits";
import { CampaignDialog, TaskDialog } from "@/components/forms";
import { withDesk } from "@/lib/gate";
import { first, formatDay, formatMoney } from "@/lib/format";
import { dueLabel, isPeriod, istanbulToday } from "@/lib/dates";
import { cardHref, isOneOf, SERVICE_LABEL, SERVICES, type Service } from "@/lib/labels";
import { resolveActor } from "@/lib/access";
import { listBrands, listCampaigns, listCompanies, listContracts, listPeople, listRevenue, listTasks } from "@/lib/queries";

export const instant = false;

type Search = Promise<Record<string, string | string[] | undefined>>;

export default function Page({
  params,
  searchParams,
}: {
  params: Promise<{ line: string }>;
  searchParams: Search;
}) {
  return (
    <Suspense fallback={<PageFallback title="Hizmet" />}>
      <LinePage params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function LinePage({
  params,
  searchParams,
}: {
  params: Promise<{ line: string }>;
  searchParams: Search;
}) {
  await connection();
  const { line } = await params;
  if (!isOneOf(line, SERVICES)) notFound();
  const service: Service = line;
  const query = await searchParams;
  const today = istanbulToday();
  const requested = first(query.ay);
  const month = isPeriod(requested) ? requested : today.slice(0, 7);
  const result = await withDesk(async (viewer) => {
    const actor = await resolveActor(viewer);
    const [contracts, tasks, campaigns, revenue, companies, brands, people] = await Promise.all([
      listContracts(today, service),
      listTasks({ service }, today),
      listCampaigns({ service, period: month }),
      listRevenue(month),
      listCompanies(today),
      listBrands(),
      listPeople(today),
    ]);
    return { contracts, tasks, campaigns, revenue, companies, brands, people, money: actor.money };
  });
  if (!result.viewer) return <Gate />;
  const data = result.data;
  const money = data.money;
  const active = data.contracts.filter((item) => item.status === "active" && item.currency === "TRY");
  const monthly = active.reduce((sum, item) => sum + item.monthlyFee, 0);
  const collected = data.revenue
    .filter((row) => row.service === service && row.currency === "TRY")
    .reduce((sum, row) => sum + row.collected, 0);
  const open = data.tasks.filter((task) => task.column !== "done");
  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <ServicePill service={service} />
          <h1 className="mt-2 font-heading text-4xl tracking-tight">{SERVICE_LABEL[service]}</h1>
          <p className="mt-1 text-sm text-muted-foreground">Bu hat kendi sözleşmesi, görevi ve iş kaydıyla durur.</p>
        </div>
        <MonthSwitch path={`/hizmet/${service}`} month={month} />
      </div>
      <section className="grid gap-3 sm:grid-cols-3">
        <Stat label="Aylık sözleşme" value={money ? formatMoney(monthly) : "—"} hint={`${active.length} yürürlükte`} />
        <Stat label="Bu ay tahsil" value={money ? formatMoney(collected) : "—"} />
        <Stat label="Açık görev" value={String(open.length)} />
      </section>
      <div className="flex flex-wrap gap-2">
        <TaskDialog
          companies={data.companies.map((item) => ({ id: item.id, name: item.name }))}
          brands={data.brands.map((item) => ({ id: item.id, name: item.name, companyId: item.companyId }))}
          people={data.people.map((item) => ({ id: item.id, name: item.name }))}
          campaigns={data.campaigns.map((item) => ({ id: item.id, name: item.name, companyId: item.companyId }))}
          service={service}
        />
        <CampaignDialog
          companies={data.companies.map((item) => ({ id: item.id, name: item.name }))}
          brands={data.brands.map((item) => ({ id: item.id, name: item.name, companyId: item.companyId }))}
          period={month}
          service={service}
        />
      </div>
      <section className="grid gap-3">
        <h2 className="font-heading text-2xl">Sözleşmeler</h2>
        <ul className="divide-y rounded-2xl border bg-card">
          {data.contracts.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <Link href={`/firmalar/${item.companyId}`} className="font-medium underline">
                {item.companyName}
              </Link>
              <span className="text-sm tabular-nums">
                {money ? `${formatMoney(item.monthlyFee, item.currency)} · ` : ""}{formatDay(item.endDate)}
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section className="grid gap-3">
        <h2 className="font-heading text-2xl">Görevler</h2>
        <ul className="divide-y rounded-2xl border bg-card">
          {open.map((task) => (
            <li key={task.id}>
              <Link href={cardHref(task.id, task.projectId)} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-muted/60">
                <span>
                  <span className="block font-medium">{task.title}</span>
                  <span className="text-sm text-muted-foreground">{task.assigneeName || "Atanmadı"}</span>
                </span>
                {task.due ? <span className="text-sm">{dueLabel(today, task.due)}</span> : null}
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="grid gap-3">
        <h2 className="font-heading text-2xl">İş kayıtları</h2>
        <ul className="grid gap-2">
          {data.campaigns.map((item) => (
            <li key={item.id} className="rounded-2xl border bg-card px-4 py-3">
              <p className="font-medium">{item.name}</p>
              <p className="text-sm text-muted-foreground">
                {item.companyName} · {item.resultLabel} {item.resultValue} · {item.taskCount} görev
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
