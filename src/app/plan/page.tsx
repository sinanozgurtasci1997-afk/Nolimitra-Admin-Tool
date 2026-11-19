import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Gate, PageFallback } from "@/components/bits";
import { Field, Select } from "@/components/fields";
import { BoundForm } from "@/components/forms";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { addPlanComment, savePlanItem } from "@/app/actions";
import { resolveActor } from "@/lib/access";
import { withDesk } from "@/lib/gate";
import { first } from "@/lib/format";
import { addDays, formatDay, isDay, istanbulToday, weekStart } from "@/lib/dates";
import { listPeople, listPlan } from "@/lib/queries";
import { WarmHrefs } from "@/components/warm";

export const instant = false;
export const metadata = { title: "Plan" };

type Search = Promise<Record<string, string | string[] | undefined>>;

export default function Page({ searchParams }: { searchParams: Search }) {
  return (
    <div className="grid gap-6">
      <h1 className="font-heading text-4xl tracking-tight">Haftalık plan</h1>
      <Suspense fallback={<PageFallback title="Plan" head={false} />}>
        <PlanPage searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function PlanPage({ searchParams }: { searchParams: Search }) {
  await connection();
  const params = await searchParams;
  const today = istanbulToday();
  const requested = first(params.hafta);
  const week = isDay(requested) ? weekStart(requested) : weekStart(today);
  const days = Array.from({ length: 7 }, (_, index) => addDays(week, index));
  const result = await withDesk(async (viewer) => {
    const actor = await resolveActor(viewer);
    const [plan, people] = await Promise.all([listPlan(week), listPeople(today)]);
    return { plan, people, actor };
  });
  if (!result.viewer) return <Gate />;
  const { plan, people } = result.data;
  return (
    <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="rounded-2xl border bg-card p-4">
        <p className="text-sm text-muted-foreground">{formatDay(week)} haftası</p>
        <WarmHrefs hrefs={[`/plan?hafta=${addDays(week, -7)}`, `/plan?hafta=${addDays(week, 7)}`]} />
        <div className="mt-3 flex gap-2 text-sm">
          <Link className="underline" href={`/plan?hafta=${addDays(week, -7)}`}>
            Önceki
          </Link>
          <Link className="underline" href={`/plan?hafta=${addDays(week, 7)}`}>
            Sonraki
          </Link>
        </div>
        <div className="mt-4">
          <BoundForm action={savePlanItem} submitLabel="Madde ekle">
            <input type="hidden" name="week_start" value={week} />
            <Field label="Ne yapılacak">
              <Input name="title" required />
            </Field>
            <Field label="Gün">
              <Select name="day" defaultValue={today >= week && today <= days[6] ? today : week}>
                {days.map((day) => (
                  <option key={day} value={day}>
                    {formatDay(day)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Kim">
              <Select name="assignee_id" defaultValue="">
                <option value="">Kimse</option>
                {people.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Not">
              <Textarea name="body" />
            </Field>
          </BoundForm>
        </div>
      </aside>
      <div className="grid gap-3">
        {plan.items.filter((item) => !days.includes(item.day)).length > 0 ? (
          <section className="rounded-2xl border bg-card p-4">
            <h2 className="font-medium">Haftaya bağlanmayan</h2>
            <ul className="mt-2 grid gap-2">
              {plan.items
                .filter((item) => !days.includes(item.day))
                .map((item) => (
                  <li key={item.id} className="text-sm">
                    {item.title}
                  </li>
                ))}
            </ul>
          </section>
        ) : null}
        {days.map((day) => {
          const items = plan.items.filter((item) => item.day === day);
          return (
            <section key={day} className="rounded-2xl border bg-card p-4">
              <h2 className="font-medium">{formatDay(day)}</h2>
              {items.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Boş</p> : null}
              <ul className="mt-2 grid gap-3">
                {items.map((item) => (
                  <li key={item.id} className="rounded-xl bg-muted/50 p-3">
                    <p className="font-medium">{item.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {item.owner || "Ekip"} → {item.assignee || "atanmadı"}
                    </p>
                    {item.body ? <p className="mt-1 text-sm">{item.body}</p> : null}
                    <ul className="mt-2 grid gap-1">
                      {plan.notes
                        .filter((note) => note.itemId === item.id)
                        .map((note) => (
                          <li key={note.id} className="text-sm">
                            {note.author}: {note.body}
                          </li>
                        ))}
                    </ul>
                    <div className="mt-2">
                      <BoundForm action={addPlanComment} submitLabel="Yanıtla">
                        <input type="hidden" name="plan_item_id" value={item.id} />
                        <Input name="body" placeholder="Kısa yanıt" />
                      </BoundForm>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
