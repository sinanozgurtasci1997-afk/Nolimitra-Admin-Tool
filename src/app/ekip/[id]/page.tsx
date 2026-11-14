import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { Gate, PageFallback, ServicePill } from "@/components/bits";
import { PersonEdit } from "@/components/forms";
import { withDesk } from "@/lib/gate";
import { dueLabel, istanbulToday } from "@/lib/dates";
import { cardHref, COLUMN_LABEL } from "@/lib/labels";
import { isId } from "@/lib/validators";
import { listPeople, listTasks } from "@/lib/queries";

export const instant = false;
export const metadata = { title: "Kişi" };

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageFallback title="Kişi" />}>
      <PersonPage params={params} />
    </Suspense>
  );
}

async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  if (!isId(id)) notFound();
  const today = istanbulToday();
  const result = await withDesk(async () => {
    const people = await listPeople(today);
    const person = people.find((item) => item.id === id);
    if (!person) return null;
    const [assigned, reported] = await Promise.all([
      listTasks({ assigneeId: id }, today),
      listTasks({ reporterId: id }, today),
    ]);
    return { person, assigned, reported: reported.filter((task) => task.assigneeId !== id && task.column !== "done") };
  });
  if (!result.viewer) return <Gate />;
  if (!result.data) notFound();
  const { person, assigned, reported } = result.data;
  const open = assigned.filter((task) => task.column !== "done");
  return (
    <div className="grid gap-8">
      <div>
        <Link href="/ekip" className="text-sm text-muted-foreground underline">
          Ekibe dön
        </Link>
        <h1 className="mt-2 font-heading text-4xl tracking-tight">{person.name}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {open.length} açık iş, {open.filter((task) => task.overdue).length} gecikme
        </p>
      </div>
      <section className="grid gap-3 sm:grid-cols-3">
        {["seo", "software", "performance"].map((service) => (
          <div key={service} className="rounded-2xl border bg-card p-4">
            <ServicePill service={service} />
            <p className="mt-2 text-2xl font-semibold tabular-nums">
              {open.filter((task) => task.service === service).length}
            </p>
          </div>
        ))}
      </section>
      <section className="grid gap-3">
        <h2 className="font-heading text-2xl">Üzerindeki işler</h2>
        <ul className="divide-y rounded-2xl border bg-card">
          {assigned.map((task) => (
            <li key={task.id}>
              <Link href={cardHref(task.id, task.projectId)} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-muted/60">
                <span>
                  <span className="block font-medium">{task.title}</span>
                  <span className="text-sm text-muted-foreground">
                    {task.companyName} · {COLUMN_LABEL[task.column as keyof typeof COLUMN_LABEL] ?? task.column}
                    {task.reporterName ? ` · ${task.reporterName} atadı` : ""}
                  </span>
                </span>
                {task.due ? (
                  <span className={task.overdue ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>
                    {dueLabel(today, task.due)}
                  </span>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="grid gap-3">
        <h2 className="font-heading text-2xl">Başkasına atadığı açık işler</h2>
        {reported.length === 0 ? <p className="text-sm text-muted-foreground">Başkasında bekleyen işi yok.</p> : null}
        <ul className="divide-y rounded-2xl border bg-card">
          {reported.map((task) => (
            <li key={task.id}>
              <Link href={cardHref(task.id, task.projectId)} className="block px-4 py-3 hover:bg-muted/60">
                <span className="font-medium">{task.title}</span>
                <span className="mt-1 block text-sm text-muted-foreground">{task.assigneeName || "Atanmadı"}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="grid max-w-xl gap-3">
        <h2 className="font-heading text-2xl">Kart</h2>
        <PersonEdit person={person} />
      </section>
    </div>
  );
}
