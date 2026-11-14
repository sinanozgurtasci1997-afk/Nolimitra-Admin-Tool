import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { Gate, PageFallback, ServicePill } from "@/components/bits";
import { DeleteTask, TaskFields } from "@/components/forms";
import { BoundForm } from "@/components/forms";
import { withDesk } from "@/lib/gate";
import { dueLabel } from "@/lib/dates";
import { istanbulToday } from "@/lib/dates";
import { COLUMN_LABEL, PRIORITY_LABEL } from "@/lib/labels";
import { isId } from "@/lib/validators";
import { getTask, listBrands, listCampaigns, listCompanies, listPeople } from "@/lib/queries";
import { saveTask } from "@/app/actions";

export const instant = false;
export const metadata = { title: "Görev" };

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageFallback title="Görev" />}>
      <TaskPage params={params} />
    </Suspense>
  );
}

async function TaskPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  if (!isId(id)) notFound();
  const today = istanbulToday();
  const result = await withDesk(async () => {
    const task = await getTask(id, today);
    if (!task) return null;
    const [people, companies, brands, campaigns] = await Promise.all([
      listPeople(today),
      listCompanies(today),
      listBrands(),
      listCampaigns({}),
    ]);
    return { ...task, people, companies, brands, campaigns };
  });
  if (!result.viewer) return <Gate />;
  if (!result.data) notFound();
  const { task, events, people, companies, brands, campaigns } = result.data;
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
      <div className="grid gap-4">
        <Link href={task.projectId ? `/projeler/${task.projectId}` : "/projeler"} className="text-sm text-muted-foreground underline">
          {task.projectId ? "Panoya dön" : "Projelere dön"}
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <ServicePill service={task.service} />
          <span className="text-sm text-muted-foreground">{COLUMN_LABEL[task.column as keyof typeof COLUMN_LABEL] ?? task.column}</span>
          <span className="text-sm text-muted-foreground">{PRIORITY_LABEL[task.priority as keyof typeof PRIORITY_LABEL] ?? task.priority}</span>
          {task.due ? <span className={task.overdue ? "text-sm text-destructive" : "text-sm"}>{dueLabel(today, task.due)}</span> : null}
        </div>
        <BoundForm action={saveTask} submitLabel="Görevi güncelle">
          <TaskFields
            companies={companies.map((item) => ({ id: item.id, name: item.name }))}
            brands={brands.map((item) => ({ id: item.id, name: item.name, companyId: item.companyId }))}
            people={people.map((item) => ({ id: item.id, name: item.name }))}
            campaigns={campaigns.map((item) => ({ id: item.id, name: item.name, companyId: item.companyId }))}
            task={task}
          />
        </BoundForm>
      </div>
      <aside className="grid content-start gap-4">
        <section className="rounded-2xl border bg-card p-4">
          <h2 className="font-medium">Kimden kime</h2>
          <p className="mt-2 text-sm">{task.reporterName || "Atayan yok"} → {task.assigneeName || "Atanan yok"}</p>
          {task.campaignName ? <p className="mt-2 text-sm text-muted-foreground">Kampanya: {task.campaignName}</p> : null}
          {task.companyName ? (
            <Link href={`/firmalar/${task.companyId}`} className="mt-2 block text-sm underline">
              {task.companyName}
            </Link>
          ) : null}
        </section>
        <section className="grid gap-2">
          <h2 className="font-medium">İz</h2>
          {events.length === 0 ? <p className="text-sm text-muted-foreground">Henüz not yok.</p> : null}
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
        <DeleteTask id={task.id} />
      </aside>
    </div>
  );
}
