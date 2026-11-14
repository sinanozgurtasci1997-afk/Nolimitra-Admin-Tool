import type { ReactNode } from "react";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Board } from "@/components/board";
import { Gate, PageFallback, ServicePill } from "@/components/bits";
import { TaskDialog } from "@/components/forms";
import { withDesk } from "@/lib/gate";
import { first, hrefWith } from "@/lib/format";
import { istanbulToday } from "@/lib/dates";
import { isOneOf, SERVICES, SERVICE_LABEL } from "@/lib/labels";
import { listBrands, listCampaigns, listCompanies, listPeople, listTasks } from "@/lib/queries";

export const instant = false;
export const metadata = { title: "Görevler" };

type Search = Promise<Record<string, string | string[] | undefined>>;

export default function Page({ searchParams }: { searchParams: Search }) {
  return (
    <Suspense fallback={<PageFallback title="Görevler" />}>
      <TasksPage searchParams={searchParams} />
    </Suspense>
  );
}

async function TasksPage({ searchParams }: { searchParams: Search }) {
  await connection();
  const params = await searchParams;
  const today = istanbulToday();
  const service = first(params.hizmet);
  const person = first(params.kisi);
  const company = first(params.firma);
  const result = await withDesk(async () => {
    const [tasks, people, companies, brands, campaigns] = await Promise.all([
      listTasks(
        {
          service: isOneOf(service, SERVICES) ? service : "",
          assigneeId: person,
          companyId: company,
        },
        today,
      ),
      listPeople(today),
      listCompanies(today),
      listBrands(),
      listCampaigns({}),
    ]);
    return { tasks, people, companies, brands, campaigns };
  });
  if (!result.viewer) return <Gate />;
  const { tasks, people, companies, brands, campaigns } = result.data;
  const keep = {
    hizmet: isOneOf(service, SERVICES) ? service : "",
    kisi: person,
    firma: company,
  };
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-4xl tracking-tight">Görevler</h1>
          <p className="mt-1 text-sm text-muted-foreground">Sürükleyin ya da sütunu seçin. Kişi panosu ekipte.</p>
        </div>
        <TaskDialog
          companies={companies.map((item) => ({ id: item.id, name: item.name }))}
          brands={brands.map((item) => ({ id: item.id, name: item.name, companyId: item.companyId }))}
          people={people.map((item) => ({ id: item.id, name: item.name }))}
          campaigns={campaigns.map((item) => ({ id: item.id, name: item.name, companyId: item.companyId }))}
          service={isOneOf(service, SERVICES) ? service : undefined}
          companyId={company || undefined}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Filter href={hrefWith("/gorevler", keep, { hizmet: null })} current={!keep.hizmet}>
          Tümü
        </Filter>
        {SERVICES.map((item) => (
          <Filter key={item} href={hrefWith("/gorevler", keep, { hizmet: item })} current={keep.hizmet === item}>
            <ServicePill service={item} />
            <span className="sr-only">{SERVICE_LABEL[item]}</span>
          </Filter>
        ))}
        {people.map((item) => (
          <Filter key={item.id} href={hrefWith("/gorevler", keep, { kisi: keep.kisi === item.id ? null : item.id })} current={keep.kisi === item.id}>
            {item.name}
          </Filter>
        ))}
      </div>
      <Board tasks={tasks} today={today} />
    </div>
  );
}

function Filter({ href, current, children }: { href: string; current: boolean; children: ReactNode }) {
  return (
    <Link href={href} className={current ? "rounded-full bg-foreground px-3 py-1 text-sm text-background" : "rounded-full border bg-card px-3 py-1 text-sm"}>
      {children}
    </Link>
  );
}
