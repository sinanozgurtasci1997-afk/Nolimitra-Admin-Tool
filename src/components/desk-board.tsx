"use client";

import { startTransition, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { moveTask } from "@/app/actions";
import { addCheck, addComment, addMember, quickAddTask, saveWorkRecord, toggleCheck } from "@/app/actions";
import { Panel } from "@/components/panel";
import { Field, Select } from "@/components/fields";
import { BoundForm } from "@/components/forms";
import { ServicePill } from "@/components/bits";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { COLUMN_LABEL, COLUMNS, PLATFORMS, PLATFORM_LABEL, SERVICES, SERVICE_LABEL } from "@/lib/labels";
import { dueLabel } from "@/lib/dates";

type Person = { id: string; name: string };
type Check = { id: string; taskId: string; body: string; done: boolean };
type Comment = { id: string; taskId: string; author: string; mentioned: string; body: string; at: string };
type Member = { taskId: string; personId: string; name: string };
type Work = {
  id: string;
  name: string;
  service: string;
  platform: string;
  period: string;
  budget: number;
  spend: number;
  resultLabel: string;
  resultValue: string;
};

export type DeskCard = {
  id: string;
  title: string;
  description: string;
  companyId: string;
  companyName: string;
  brandName: string;
  service: string;
  column: string;
  assigneeName: string;
  due: string;
  overdue: boolean;
  campaignId: string;
};

export function DeskBoard({
  cards,
  people,
  checks,
  comments,
  members,
  works,
  today,
  boardId,
  service,
  companyId,
}: {
  cards: DeskCard[];
  people: Person[];
  checks: Check[];
  comments: Comment[];
  members: Member[];
  works: Work[];
  today: string;
  boardId: string;
  service: string;
  companyId: string;
}) {
  const router = useRouter();
  const [openId, setOpenId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const card = cards.find((item) => item.id === openId) ?? null;
  const work = works.find((item) => item.id === card?.campaignId);

  const grouped = useMemo(() => {
    return COLUMNS.map((column) => ({
      column,
      cards: cards.filter((item) => item.column === column),
    }));
  }, [cards]);

  function move(id: string, column: string) {
    void moveTask(id, column).then((result) => {
      if (result.error) setError(result.error);
      else {
        setError("");
        startTransition(() => router.refresh());
      }
    });
  }

  return (
    <div className="grid gap-3">
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <div className="flex gap-3 overflow-x-auto pb-3">
        {grouped.map((group) => (
          <section
            key={group.column}
            className="flex w-72 shrink-0 flex-col rounded-2xl border bg-muted/40"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              const id = event.dataTransfer.getData("text/plain");
              if (id) move(id, group.column);
            }}
          >
            <header className="flex items-center justify-between px-3 py-3">
              <h2 className="text-sm font-semibold">{COLUMN_LABEL[group.column]}</h2>
              <span className="text-xs tabular-nums text-muted-foreground">{group.cards.length}</span>
            </header>
            <form action={quickAddTask} className="grid grid-cols-[1fr_auto] gap-1 px-2">
              <input type="hidden" name="column_key" value={group.column} />
              <input type="hidden" name="board_id" value={boardId} />
              <input type="hidden" name="service" value={service} />
              <input type="hidden" name="company_id" value={companyId} />
              <Input name="title" placeholder="Kart ekle" aria-label={`${COLUMN_LABEL[group.column]} kartı`} className="h-8 bg-card" />
              <button type="submit" className="rounded-lg bg-primary px-2 text-xs text-primary-foreground">
                Ekle
              </button>
            </form>
            <div className="grid gap-2 p-2">
              {group.cards.map((item) => (
                <article
                  key={item.id}
                  draggable
                  onDragStart={(event) => event.dataTransfer.setData("text/plain", item.id)}
                  className="grid gap-2 rounded-xl border bg-card p-3 shadow-sm"
                >
                  <button type="button" className="text-left font-medium leading-5" onClick={() => setOpenId(item.id)}>
                    {item.title}
                  </button>
                  <p className="text-xs text-muted-foreground">
                    {[item.companyName, item.brandName].filter(Boolean).join(" · ") || "Firmasız"}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <ServicePill service={item.service} />
                    {item.assigneeName ? <span className="text-xs">{item.assigneeName.split(" ")[0]}</span> : null}
                    {item.due ? (
                      <span className={item.overdue ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
                        {dueLabel(today, item.due)}
                      </span>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
      <Panel open={Boolean(card)} title={card?.title ?? "Kart"} onClose={() => setOpenId(null)}>
        {card ? (
          <CardBody
            card={card}
            people={people}
            checks={checks.filter((item) => item.taskId === card.id)}
            comments={comments.filter((item) => item.taskId === card.id)}
            members={members.filter((item) => item.taskId === card.id)}
            work={work}
            today={today}
          />
        ) : null}
      </Panel>
    </div>
  );
}

function CardBody({
  card,
  people,
  checks,
  comments,
  members,
  work,
  today,
}: {
  card: DeskCard;
  people: Person[];
  checks: Check[];
  comments: Comment[];
  members: Member[];
  work?: Work;
  today: string;
}) {
  return (
    <>
      <p className="text-sm text-muted-foreground">
        {[card.companyName, card.brandName].filter(Boolean).join(" · ") || "Firmaya bağlı değil"}
      </p>
      {card.description ? <p className="whitespace-pre-wrap text-sm">{card.description}</p> : null}
      <section className="grid gap-2">
        <h3 className="text-sm font-semibold">Üyeler</h3>
        <p className="text-sm">{members.map((member) => member.name).join(", ") || "Kimse yok"}</p>
        <BoundForm action={addMember} submitLabel="Üye ekle">
          <input type="hidden" name="task_id" value={card.id} />
          <Select name="person_id" defaultValue={people[0]?.id ?? ""}>
            {people.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name}
              </option>
            ))}
          </Select>
        </BoundForm>
      </section>
      <section className="grid gap-2">
        <h3 className="text-sm font-semibold">Kontrol listesi</h3>
        <ul className="grid gap-1">
          {checks.map((item) => (
            <li key={item.id}>
              <form action={async (formData) => { await toggleCheck(formData); }}>
                <input type="hidden" name="id" value={item.id} />
                <button type="submit" className={item.done ? "text-sm text-muted-foreground line-through" : "text-sm"}>
                  {item.done ? "✓" : "○"} {item.body}
                </button>
              </form>
            </li>
          ))}
        </ul>
        <BoundForm action={addCheck} submitLabel="Madde ekle">
          <input type="hidden" name="task_id" value={card.id} />
          <Input name="body" placeholder="Yapılacak" />
        </BoundForm>
      </section>
      <section className="grid gap-2">
        <h3 className="text-sm font-semibold">Yorum</h3>
        <ul className="grid gap-2">
          {comments.map((comment) => (
            <li key={comment.id} className="rounded-xl bg-muted px-3 py-2 text-sm">
              <p>{comment.body}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {comment.author}
                {comment.mentioned ? ` → ${comment.mentioned}` : ""} · {comment.at}
              </p>
            </li>
          ))}
        </ul>
        <BoundForm action={addComment} submitLabel="Yaz">
          <input type="hidden" name="task_id" value={card.id} />
          <Field label="Kime">
            <Select name="mentioned_id" defaultValue="">
              <option value="">Kimse</option>
              {people.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name}
                </option>
              ))}
            </Select>
          </Field>
          <Textarea name="body" placeholder="Kısa not" />
        </BoundForm>
      </section>
      <section className="grid gap-2">
        <h3 className="text-sm font-semibold">İş kaydı</h3>
        {work ? (
          <p className="text-sm text-muted-foreground">
            {work.name} · {work.resultLabel} {work.resultValue}
          </p>
        ) : null}
        {card.companyId ? (
          <BoundForm action={saveWorkRecord} submitLabel={work ? "İş kaydını güncelle" : "İş kaydı aç"}>
            <input type="hidden" name="task_id" value={card.id} />
            <Field label="Ad">
              <Input name="name" required defaultValue={work?.name} />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Hizmet">
                <Select name="service" defaultValue={work?.service || card.service || "seo"}>
                  {SERVICES.map((item) => (
                    <option key={item} value={item}>
                      {SERVICE_LABEL[item]}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Platform">
                <Select name="platform" defaultValue={work?.platform || "manual"}>
                  {PLATFORMS.map((item) => (
                    <option key={item} value={item}>
                      {PLATFORM_LABEL[item]}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <Field label="Dönem">
              <Input name="period" type="month" required defaultValue={work?.period || today.slice(0, 7)} />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Bütçe">
                <Input name="budget" inputMode="decimal" defaultValue={String(work?.budget ?? 0)} />
              </Field>
              <Field label="Harcama">
                <Input name="spend" inputMode="decimal" defaultValue={String(work?.spend ?? 0)} />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Sonuç">
                <Input name="result_label" defaultValue={work?.resultLabel} />
              </Field>
              <Field label="Değer">
                <Input name="result_value" defaultValue={work?.resultValue} />
              </Field>
            </div>
          </BoundForm>
        ) : (
          <p className="text-sm text-muted-foreground">Firma seçilmeden iş kaydı açılmaz.</p>
        )}
      </section>
    </>
  );
}
