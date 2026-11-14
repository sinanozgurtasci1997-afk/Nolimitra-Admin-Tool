"use client";

import { useActionState, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  addCheck,
  addComment,
  addList,
  addMember,
  addProjectMember,
  archiveCard,
  createLabel,
  moveCard,
  quickAddCard,
  renameList,
  restoreCard,
  saveWorkRecord,
  setDue,
  toggleCheck,
  toggleLabel,
} from "@/app/actions";
import { BoundForm } from "@/components/forms";
import { Field, Select } from "@/components/fields";
import { Panel } from "@/components/panel";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { idleState } from "@/lib/action-state";
import { dueLabel } from "@/lib/dates";
import { LABEL_COLOR_CLASS, LABEL_COLORS, PLATFORMS, PLATFORM_LABEL, SERVICES, SERVICE_LABEL, type LabelColor } from "@/lib/labels";
import { cn } from "@/lib/utils";

type Person = { id: string; name: string };
type List = { id: string; name: string };
type Label = { id: string; name: string; color: string };
type Check = { id: string; taskId: string; body: string; done: boolean };
type Comment = { id: string; taskId: string; author: string; mentioned: string; body: string; at: string };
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
export type BoardCard = {
  id: string;
  title: string;
  description: string;
  listId: string;
  companyId: string;
  companyName: string;
  brandName: string;
  service: string;
  due: string;
  overdue: boolean;
  archived: boolean;
  campaignId: string;
  labels: Label[];
  members: Person[];
};

export function ProjectBoard({
  projectId,
  lists,
  labels,
  projectMembers,
  people,
  cards,
  checks,
  comments,
  works,
  today,
  initialCardId,
}: {
  projectId: string;
  lists: List[];
  labels: Label[];
  projectMembers: Person[];
  people: Person[];
  cards: BoardCard[];
  checks: Check[];
  comments: Comment[];
  works: Work[];
  today: string;
  initialCardId: string;
}) {
  const router = useRouter();
  const [pendingMoves, setPendingMoves] = useState<Record<string, string>>({});
  const cardKey = cards.map((item) => `${item.id}:${item.listId}:${item.archived}`).join("|");
  const [seenKey, setSeenKey] = useState(cardKey);
  if (seenKey !== cardKey) {
    setSeenKey(cardKey);
    setPendingMoves({});
  }
  const rows = cards.map((item) => (pendingMoves[item.id] ? { ...item, listId: pendingMoves[item.id] } : item));
  const [openId, setOpenId] = useState<string | null>(initialCardId || null);
  const [analysis, setAnalysis] = useState(false);
  const [over, setOver] = useState("");
  const [error, setError] = useState("");
  const [, startMove] = useTransition();
  const card = rows.find((item) => item.id === openId) ?? null;

  const openCards = rows.filter((item) => !item.archived);
  const archived = rows.filter((item) => item.archived);
  const memberIds = new Set(projectMembers.map((person) => person.id));
  const outsiders = people.filter((person) => !memberIds.has(person.id));

  function move(id: string, listId: string) {
    const current = rows.find((item) => item.id === id);
    if (!current || current.listId === listId || current.archived) return;
    setPendingMoves((current) => ({ ...current, [id]: listId }));
    setError("");
    startMove(async () => {
      const result = await moveCard(id, listId);
      if (result.error) {
        setError(result.error);
        setPendingMoves((current) => {
          const next = { ...current };
          delete next[id];
          return next;
        });
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-pressed={analysis}
          onClick={() => setAnalysis((value) => !value)}
          className={cn(
            "rounded-full px-3 py-1 text-sm",
            analysis ? "bg-foreground text-background" : "border bg-card",
          )}
        >
          Analiz
        </button>
        <div className="flex items-center gap-1">
          {projectMembers.map((person) => (
            <span
              key={person.id}
              title={person.name}
              className="grid size-7 place-items-center rounded-full bg-pine text-[10px] font-medium text-paper"
            >
              {initials(person.name)}
            </span>
          ))}
        </div>
        {outsiders.length > 0 ? (
          <form action={addProjectMember} className="flex items-center gap-1">
            <input type="hidden" name="project_id" value={projectId} />
            <Select name="person_id" aria-label="Projeye personel" className="h-8 w-40" defaultValue={outsiders[0]?.id}>
              {outsiders.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name}
                </option>
              ))}
            </Select>
            <button type="submit" className="h-8 rounded-lg border bg-card px-2 text-sm">
              Ekle
            </button>
          </form>
        ) : null}
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {analysis ? <Analysis lists={lists} labels={labels} cards={openCards} today={today} onOpen={setOpenId} /> : null}
      <div className="flex gap-3 overflow-x-auto pb-2">
        {lists.map((list) => {
          const column = openCards.filter((item) => item.listId === list.id);
          return (
            <section
              key={list.id}
              className={cn(
                "flex w-72 shrink-0 flex-col rounded-2xl border bg-muted/50",
                over === list.id && "ring-2 ring-copper",
              )}
              onDragOver={(event) => {
                event.preventDefault();
                setOver(list.id);
              }}
              onDrop={(event) => {
                event.preventDefault();
                setOver("");
                const id = event.dataTransfer.getData("text/plain");
                if (id) move(id, list.id);
              }}
            >
              <header className="flex items-center gap-2 px-3 py-3">
                <ListName id={list.id} name={list.name} />
                <span className="text-xs tabular-nums text-muted-foreground">{column.length}</span>
              </header>
              <QuickCard listId={list.id} />
              <div className="grid gap-2 p-2">
                {column.map((item) => (
                  <article
                    key={item.id}
                    draggable
                    onDragStart={(event) => event.dataTransfer.setData("text/plain", item.id)}
                    onDragEnd={() => setOver("")}
                    className="grid cursor-grab gap-2 rounded-xl border bg-card p-2.5 shadow-sm active:cursor-grabbing"
                  >
                    {item.labels.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {item.labels.map((label) => (
                          <span key={label.id} title={label.name} className={cn("h-2 w-10 rounded-full", swatch(label.color))} />
                        ))}
                      </div>
                    ) : null}
                    <button type="button" className="text-left text-sm font-medium leading-5" onClick={() => setOpenId(item.id)}>
                      {item.title}
                    </button>
                    <div className="flex items-center justify-between gap-2">
                      {item.due ? (
                        <span className={item.overdue ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
                          {dueLabel(today, item.due)}
                        </span>
                      ) : (
                        <span />
                      )}
                      <div className="flex -space-x-1">
                        {item.members.slice(0, 3).map((person) => (
                          <span
                            key={person.id}
                            title={person.name}
                            className="grid size-6 place-items-center rounded-full border border-card bg-pine text-[10px] text-paper"
                          >
                            {initials(person.name)}
                          </span>
                        ))}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          );
        })}
        <AddList projectId={projectId} />
      </div>
      {archived.length > 0 ? (
        <details className="rounded-2xl border bg-card px-4 py-3">
          <summary className="cursor-pointer text-sm font-medium">Arşiv · {archived.length}</summary>
          <ul className="mt-3 grid gap-2">
            {archived.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 text-sm">
                <button type="button" className="text-left" onClick={() => setOpenId(item.id)}>
                  {item.title}
                </button>
                <form action={restoreCard}>
                  <input type="hidden" name="id" value={item.id} />
                  <button type="submit" className="text-muted-foreground underline">
                    Geri al
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
      <Panel open={Boolean(card)} title={card?.title ?? "Kart"} onClose={() => setOpenId(null)}>
        {card ? (
          <CardBody
            card={card}
            projectId={projectId}
            labels={labels}
            people={people}
            checks={checks.filter((item) => item.taskId === card.id)}
            comments={comments.filter((item) => item.taskId === card.id)}
            work={works.find((item) => item.id === card.campaignId)}
            today={today}
            listName={lists.find((list) => list.id === card.listId)?.name ?? ""}
          />
        ) : null}
      </Panel>
    </div>
  );
}

function Analysis({
  lists,
  labels,
  cards,
  today,
  onOpen,
}: {
  lists: List[];
  labels: Label[];
  cards: BoardCard[];
  today: string;
  onOpen: (id: string) => void;
}) {
  const people = useMemo(() => {
    const counts = new Map<string, { name: string; count: number }>();
    for (const card of cards) {
      const seen = new Set<string>();
      for (const person of card.members) {
        seen.add(person.id);
        const row = counts.get(person.id) ?? { name: person.name, count: 0 };
        row.count += 1;
        counts.set(person.id, row);
      }
    }
    return [...counts.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "tr"));
  }, [cards]);
  const late = cards.filter((card) => card.overdue);
  return (
    <section className="grid gap-4 rounded-2xl border bg-card p-4 md:grid-cols-4">
      <div>
        <h2 className="text-sm font-semibold">Listeler</h2>
        <ul className="mt-2 grid gap-1 text-sm">
          {lists.map((list) => (
            <li key={list.id} className="flex justify-between gap-3">
              <span>{list.name}</span>
              <span className="tabular-nums text-muted-foreground">{cards.filter((card) => card.listId === list.id).length}</span>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h2 className="text-sm font-semibold">Kişiler</h2>
        {people.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Kartta kimse yok.</p> : null}
        <ul className="mt-2 grid gap-1 text-sm">
          {people.map((person) => (
            <li key={person.name} className="flex justify-between gap-3">
              <span>{person.name}</span>
              <span className="tabular-nums text-muted-foreground">{person.count}</span>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h2 className="text-sm font-semibold">Etiketler</h2>
        {labels.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Etiket yok.</p> : null}
        <ul className="mt-2 grid gap-1 text-sm">
          {labels.map((label) => (
            <li key={label.id} className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2">
                <span className={cn("size-2.5 rounded-full", swatch(label.color))} />
                {label.name}
              </span>
              <span className="tabular-nums text-muted-foreground">
                {cards.filter((card) => card.labels.some((item) => item.id === label.id)).length}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h2 className="text-sm font-semibold">Geciken</h2>
        {late.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Geciken termin yok.</p> : null}
        <ul className="mt-2 grid gap-1 text-sm">
          {late.map((card) => (
            <li key={card.id}>
              <button type="button" className="text-left" onClick={() => onOpen(card.id)}>
                <span className="block">{card.title}</span>
                <span className="text-xs text-destructive">{dueLabel(today, card.due)}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function ListName({ id, name }: { id: string; name: string }) {
  return <ListNameField key={name} id={id} name={name} />;
}

function ListNameField({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [value, setValue] = useState(name);
  return (
    <form
      className="min-w-0 flex-1"
      onSubmit={(event) => {
        event.preventDefault();
        const next = value.trim();
        if (!next || next === name) return;
        const data = new FormData();
        data.set("id", id);
        data.set("name", next);
        void renameList(data).then(() => router.refresh());
      }}
    >
      <input
        value={value}
        aria-label="Liste adı"
        onChange={(event) => setValue(event.target.value)}
        onBlur={(event) => {
          if (value.trim() && value.trim() !== name) event.currentTarget.form?.requestSubmit();
        }}
        className="w-full truncate bg-transparent text-sm font-semibold outline-none"
      />
    </form>
  );
}

function QuickCard({ listId }: { listId: string }) {
  const router = useRouter();
  const ref = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  return (
    <form
      className="px-2"
      onSubmit={(event) => {
        event.preventDefault();
        const title = ref.current?.value.trim() ?? "";
        if (!title || pending) return;
        const data = new FormData();
        data.set("list_id", listId);
        data.set("title", title);
        if (ref.current) ref.current.value = "";
        start(async () => {
          const result = await quickAddCard(data);
          if (result.error) {
            setError(result.error);
            if (ref.current) ref.current.value = title;
            return;
          }
          setError("");
          router.refresh();
          ref.current?.focus();
        });
      }}
    >
      <input
        ref={ref}
        placeholder="Kart ekle"
        aria-label="Kart ekle"
        disabled={pending}
        className="h-8 w-full rounded-lg border bg-card px-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      />
      {error ? <p className="px-1 pt-1 text-xs text-destructive">{error}</p> : null}
    </form>
  );
}

function AddList({ projectId }: { projectId: string }) {
  const [state, action, pending] = useActionState(addList, idleState);
  const router = useRouter();
  const ref = useRef<HTMLInputElement>(null);
  const went = useRef(false);
  useEffect(() => {
    if (pending) {
      went.current = true;
      return;
    }
    if (!went.current || !state.done) return;
    went.current = false;
    if (ref.current) ref.current.value = "";
    router.refresh();
  }, [pending, router, state.done]);
  return (
    <form action={action} className="w-72 shrink-0 self-start rounded-2xl border border-dashed bg-card p-3">
      <input type="hidden" name="project_id" value={projectId} />
      <input
        ref={ref}
        name="name"
        placeholder="Liste ekle"
        aria-label="Yeni liste"
        className="h-8 w-full bg-transparent text-sm outline-none"
      />
      {state.error ? <p className="pt-1 text-xs text-destructive">{state.error}</p> : null}
      <button type="submit" className="mt-2 text-xs text-muted-foreground" disabled={pending}>
        {pending ? "Ekleniyor…" : "Enter ile ekle"}
      </button>
    </form>
  );
}

function CardBody({
  card,
  projectId,
  labels,
  people,
  checks,
  comments,
  work,
  today,
  listName,
}: {
  card: BoardCard;
  projectId: string;
  labels: Label[];
  people: Person[];
  checks: Check[];
  comments: Comment[];
  work?: Work;
  today: string;
  listName: string;
}) {
  const onCard = new Set(card.labels.map((label) => label.id));
  return (
    <>
      <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
        <span>{[listName, card.companyName, card.brandName].filter(Boolean).join(" · ")}</span>
        <form action={card.archived ? restoreCard : archiveCard}>
          <input type="hidden" name="id" value={card.id} />
          <button type="submit" className="underline">
            {card.archived ? "Arşivden çıkar" : "Arşive al"}
          </button>
        </form>
      </div>
      {card.description ? <p className="whitespace-pre-wrap text-sm">{card.description}</p> : null}
      <section className="grid gap-2">
        <h3 className="text-sm font-semibold">Termin</h3>
        <BoundForm action={setDue} submitLabel="Termini kaydet">
          <input type="hidden" name="task_id" value={card.id} />
          <Input name="due_date" type="date" aria-label="Termin" defaultValue={card.due} />
        </BoundForm>
      </section>
      <section className="grid gap-2">
        <h3 className="text-sm font-semibold">Etiketler</h3>
        <div className="flex flex-wrap gap-1">
          {labels.map((label) => (
            <form key={label.id} action={toggleLabel}>
              <input type="hidden" name="task_id" value={card.id} />
              <input type="hidden" name="label_id" value={label.id} />
              <button
                type="submit"
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-xs",
                  onCard.has(label.id) && "border-foreground",
                )}
              >
                <span className={cn("size-2.5 rounded-full", swatch(label.color))} />
                {label.name}
              </button>
            </form>
          ))}
        </div>
        <BoundForm action={createLabel} submitLabel="Etiket ekle">
          <input type="hidden" name="project_id" value={projectId} />
          <input type="hidden" name="task_id" value={card.id} />
          <Input name="name" placeholder="Yeni etiket" aria-label="Etiket adı" />
          <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="Etiket rengi">
            {LABEL_COLORS.map((color) => (
              <label key={color} className="cursor-pointer">
                <input type="radio" name="color" value={color} defaultChecked={color === "copper"} className="peer sr-only" />
                <span className={cn("block size-6 rounded-full ring-offset-2 peer-checked:ring-2 peer-checked:ring-foreground", swatch(color))} />
              </label>
            ))}
          </div>
        </BoundForm>
      </section>
      <section className="grid gap-2">
        <h3 className="text-sm font-semibold">Personel</h3>
        <div className="flex flex-wrap gap-1">
          {card.members.map((person) => (
            <span key={person.id} className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-1 text-xs">
              <span className="grid size-5 place-items-center rounded-full bg-pine text-[9px] text-paper">{initials(person.name)}</span>
              {person.name}
            </span>
          ))}
          {card.members.length === 0 ? <p className="text-sm text-muted-foreground">Kimse yok</p> : null}
        </div>
        <BoundForm action={addMember} submitLabel="Personel ekle">
          <input type="hidden" name="task_id" value={card.id} />
          <Select name="person_id" aria-label="Personel" defaultValue={people[0]?.id ?? ""}>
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
              <form action={toggleCheck}>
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
          <Input name="body" placeholder="Yapılacak" aria-label="Kontrol maddesi" />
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
          <Textarea name="body" placeholder="Kısa not" aria-label="Yorum" />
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

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toLocaleUpperCase("tr");
}

function swatch(color: string) {
  return LABEL_COLOR_CLASS[color as LabelColor] ?? "bg-muted";
}
