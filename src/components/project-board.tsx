"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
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
  removeMember,
  renameList,
  restoreCard,
  saveCardText,
  saveWorkRecord,
  setDue,
  toggleCheck,
  toggleLabel,
} from "@/app/actions";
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
  campaignName: string;
  labels: Label[];
  members: Person[];
};

type Snapshot = {
  lists: List[];
  labels: Label[];
  members: Person[];
  cards: BoardCard[];
  checks: Check[];
  comments: Comment[];
  works: Work[];
};

const MONTHS = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];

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
  self,
  company,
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
  self: Person;
  company: { id: string; name: string; brand: string };
}) {
  const [board, setBoard] = useState<Snapshot>({
    lists,
    labels,
    members: projectMembers,
    cards,
    checks,
    comments,
    works,
  });
  const [openId, setOpenId] = useState<string | null>(initialCardId || null);
  const [analysis, setAnalysis] = useState(false);
  const [labelId, setLabelId] = useState("");
  const [personId, setPersonId] = useState("");
  const [over, setOver] = useState("");
  const [error, setError] = useState("");
  const card = board.cards.find((item) => item.id === openId) ?? null;
  const openCards = board.cards.filter((item) => !item.archived);
  const visible = openCards.filter((item) => {
    if (labelId && !item.labels.some((label) => label.id === labelId)) return false;
    if (personId && !item.members.some((person) => person.id === personId)) return false;
    return true;
  });
  const archived = board.cards.filter((item) => item.archived);

  function fail(message: string, previous: Snapshot) {
    setError(message);
    setBoard(previous);
  }

  function addCard(listId: string, title: string) {
    const id = crypto.randomUUID();
    const previous = board;
    const next: BoardCard = {
      id,
      title,
      description: "",
      listId,
      companyId: company.id,
      companyName: company.name,
      brandName: company.brand,
      service: "",
      due: "",
      overdue: false,
      archived: false,
      campaignId: "",
      campaignName: "",
      labels: [],
      members: self.id ? [self] : [],
    };
    setBoard((current) => ({
      ...current,
      cards: [...current.cards, next],
      members: self.id && !current.members.some((person) => person.id === self.id) ? [...current.members, self] : current.members,
    }));
    setError("");
    const data = quiet({ id, list_id: listId, title });
    void quickAddCard(data).then((result) => {
      if (result.error) fail(result.error, previous);
    });
  }

  function move(id: string, listId: string) {
    const current = board.cards.find((item) => item.id === id);
    if (!current || current.listId === listId || current.archived) return;
    const previous = board;
    setBoard((snapshot) => ({
      ...snapshot,
      cards: snapshot.cards.map((item) => (item.id === id ? { ...item, listId } : item)),
    }));
    setError("");
    void moveCard(id, listId).then((result) => {
      if (result.error) fail(result.error, previous);
    });
  }

  function rename(id: string, name: string) {
    const previous = board;
    setBoard((snapshot) => ({
      ...snapshot,
      lists: snapshot.lists.map((list) => (list.id === id ? { ...list, name } : list)),
    }));
    void renameList(quiet({ id, name })).then((result) => {
      if (result.error) fail(result.error, previous);
    });
  }

  function createList(name: string) {
    const id = crypto.randomUUID();
    const previous = board;
    setBoard((snapshot) => ({ ...snapshot, lists: [...snapshot.lists, { id, name }] }));
    void addList(idleState, quiet({ id, project_id: projectId, name })).then((result) => {
      if (result.error) fail(result.error, previous);
    });
  }

  function patchCard(id: string, map: (card: BoardCard) => BoardCard) {
    setBoard((snapshot) => ({
      ...snapshot,
      cards: snapshot.cards.map((item) => (item.id === id ? map(item) : item)),
    }));
  }

  return (
    <div className="grid gap-3">
      <div className="flex gap-2 overflow-x-auto pb-1">
        <FilterChip pressed={!labelId && !personId} onClick={() => { setLabelId(""); setPersonId(""); }}>
          Tümü · {openCards.length}
        </FilterChip>
        {board.labels.map((label) => (
          <FilterChip key={label.id} pressed={labelId === label.id} onClick={() => setLabelId((current) => (current === label.id ? "" : label.id))}>
            <span className={cn("size-2.5 rounded-sm", swatch(label.color))} />
            {label.name}
          </FilterChip>
        ))}
        {board.members.map((person) => (
          <FilterChip key={person.id} pressed={personId === person.id} onClick={() => setPersonId((current) => (current === person.id ? "" : person.id))}>
            <Avatar name={person.name} />
            {person.name.split(" ")[0]}
          </FilterChip>
        ))}
        <button
          type="button"
          aria-pressed={analysis}
          onClick={() => setAnalysis((value) => !value)}
          className={cn("shrink-0 rounded-full px-3 py-1 text-sm", analysis ? "bg-foreground text-background" : "border bg-card")}
        >
          Analiz
        </button>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {analysis ? (
        <Analysis lists={board.lists} labels={board.labels} cards={openCards} today={today} onOpen={setOpenId} />
      ) : null}
      <div className="flex items-start gap-3 overflow-x-auto pb-3">
        {board.lists.map((list) => {
          const column = visible.filter((item) => item.listId === list.id);
          return (
            <section
              key={list.id}
              className={cn("flex w-72 shrink-0 flex-col rounded-2xl bg-muted/70", over === list.id && "ring-2 ring-copper")}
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
              <header className="flex items-center gap-2 px-3 pt-3">
                <ListName id={list.id} name={list.name} onRename={rename} />
                <span className="text-xs tabular-nums text-muted-foreground">{column.length}</span>
              </header>
              <div className="grid gap-2 p-2">
                {column.map((item) => (
                  <CardFace
                    key={item.id}
                    card={item}
                    checks={board.checks}
                    comments={board.comments}
                    work={board.works.find((work) => work.id === item.campaignId)}
                    today={today}
                    onOpen={() => setOpenId(item.id)}
                  />
                ))}
              </div>
              <Composer onAdd={(title) => addCard(list.id, title)} />
            </section>
          );
        })}
        <ListComposer onAdd={createList} />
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
                <button
                  type="button"
                  className="text-muted-foreground underline"
                  onClick={() => {
                    const previous = board;
                    patchCard(item.id, (card) => ({ ...card, archived: false, overdue: Boolean(card.due) && card.due < today }));
                    void restoreCard(quiet({ id: item.id })).then((result) => {
                      if (result.error) fail(result.error, previous);
                    });
                  }}
                >
                  Geri al
                </button>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
      <Panel open={Boolean(card)} title={board.lists.find((list) => list.id === card?.listId)?.name || "Kart"} wide onClose={() => setOpenId(null)}>
        {card ? (
          <CardBody
            key={card.id}
            card={card}
            labels={board.labels}
            people={people}
            checks={board.checks.filter((item) => item.taskId === card.id)}
            comments={board.comments.filter((item) => item.taskId === card.id)}
            work={board.works.find((item) => item.id === card.campaignId)}
            today={today}
            onText={(title, description) => {
              const previous = board;
              patchCard(card.id, (item) => ({ ...item, title, description }));
              void saveCardText(quiet({ task_id: card.id, title, description })).then((result) => {
                if (result.error) fail(result.error, previous);
              });
            }}
            onDue={(due) => {
              const previous = board;
              patchCard(card.id, (item) => ({ ...item, due, overdue: Boolean(due) && due < today && !item.archived }));
              void setDue(idleState, quiet({ task_id: card.id, due_date: due })).then((result) => {
                if (result.error) fail(result.error, previous);
              });
            }}
            onToggleLabel={(label) => {
              const previous = board;
              const on = card.labels.some((item) => item.id === label.id);
              patchCard(card.id, (item) => ({
                ...item,
                labels: on ? item.labels.filter((entry) => entry.id !== label.id) : [...item.labels, label],
              }));
              void toggleLabel(quiet({ task_id: card.id, label_id: label.id })).then((result) => {
                if (result.error) fail(result.error, previous);
              });
            }}
            onCreateLabel={(name, color) => {
              const id = crypto.randomUUID();
              const label = { id, name, color };
              const previous = board;
              setBoard((snapshot) => ({
                ...snapshot,
                labels: [...snapshot.labels, label],
                cards: snapshot.cards.map((item) => (item.id === card.id ? { ...item, labels: [...item.labels, label] } : item)),
              }));
              void createLabel(idleState, quiet({ id, project_id: projectId, task_id: card.id, name, color })).then((result) => {
                if (result.error) fail(result.error, previous);
              });
            }}
            onToggleMember={(person) => {
              const previous = board;
              const on = card.members.some((item) => item.id === person.id);
              if (on) {
                patchCard(card.id, (item) => ({ ...item, members: item.members.filter((entry) => entry.id !== person.id) }));
                void removeMember(quiet({ task_id: card.id, person_id: person.id })).then((result) => {
                  if (result.error) fail(result.error, previous);
                });
                return;
              }
              setBoard((snapshot) => ({
                ...snapshot,
                members: snapshot.members.some((item) => item.id === person.id) ? snapshot.members : [...snapshot.members, person],
                cards: snapshot.cards.map((item) => (item.id === card.id ? { ...item, members: [...item.members, person] } : item)),
              }));
              void addMember(idleState, quiet({ task_id: card.id, person_id: person.id })).then((result) => {
                if (result.error) fail(result.error, previous);
              });
            }}
            onToggleCheck={(id) => {
              const previous = board;
              setBoard((snapshot) => ({
                ...snapshot,
                checks: snapshot.checks.map((item) => (item.id === id ? { ...item, done: !item.done } : item)),
              }));
              void toggleCheck(quiet({ id })).then((result) => {
                if (result.error) fail(result.error, previous);
              });
            }}
            onAddCheck={(body) => {
              const id = crypto.randomUUID();
              const previous = board;
              setBoard((snapshot) => ({ ...snapshot, checks: [...snapshot.checks, { id, taskId: card.id, body, done: false }] }));
              void addCheck(idleState, quiet({ id, task_id: card.id, body })).then((result) => {
                if (result.error) fail(result.error, previous);
              });
            }}
            onComment={(body, mentionedId, mentioned) => {
              const id = crypto.randomUUID();
              const previous = board;
              setBoard((snapshot) => ({
                ...snapshot,
                comments: [...snapshot.comments, { id, taskId: card.id, author: self.name || "Siz", mentioned, body, at: "şimdi" }],
              }));
              void addComment(idleState, quiet({ id, task_id: card.id, body, mentioned_id: mentionedId })).then((result) => {
                if (result.error) fail(result.error, previous);
              });
            }}
            onArchive={() => {
              const previous = board;
              patchCard(card.id, (item) => ({ ...item, archived: !item.archived, overdue: false }));
              const action = card.archived ? restoreCard : archiveCard;
              void action(quiet({ id: card.id })).then((result) => {
                if (result.error) fail(result.error, previous);
              });
            }}
            onWork={async (fields) => {
              const previous = board;
              const data = quiet({
                task_id: card.id,
                name: fields.name,
                service: fields.service,
                platform: fields.platform,
                period: fields.period,
                budget: String(fields.budget),
                spend: String(fields.spend),
                result_label: fields.resultLabel,
                result_value: fields.resultValue,
              });
              const result = await saveWorkRecord(idleState, data);
              if (result.error || !result.id) {
                fail(result.error || "İş kaydı açılmadı.", previous);
                return;
              }
              const work = { id: result.id, ...fields };
              setBoard((snapshot) => ({
                ...snapshot,
                works: snapshot.works.some((item) => item.id === work.id)
                  ? snapshot.works.map((item) => (item.id === work.id ? work : item))
                  : [...snapshot.works, work],
                cards: snapshot.cards.map((item) =>
                  item.id === card.id ? { ...item, campaignId: work.id, campaignName: work.name } : item,
                ),
              }));
            }}
            onAddProjectMember={(person) => {
              if (board.members.some((item) => item.id === person.id)) return;
              const previous = board;
              setBoard((snapshot) => ({ ...snapshot, members: [...snapshot.members, person] }));
              void addProjectMember(quiet({ project_id: projectId, person_id: person.id })).then((result) => {
                if (result.error) fail(result.error, previous);
              });
            }}
          />
        ) : null}
      </Panel>
    </div>
  );
}

function CardFace({
  card,
  checks,
  comments,
  work,
  today,
  onOpen,
}: {
  card: BoardCard;
  checks: Check[];
  comments: Comment[];
  work?: Work;
  today: string;
  onOpen: () => void;
}) {
  const mine = checks.filter((item) => item.taskId === card.id);
  const done = mine.filter((item) => item.done).length;
  const notes = comments.filter((item) => item.taskId === card.id).length;
  return (
    <article
      draggable
      onDragStart={(event) => event.dataTransfer.setData("text/plain", card.id)}
      className="cursor-grab overflow-hidden rounded-xl border bg-card shadow-sm active:cursor-grabbing"
    >
      {card.labels[0] ? <div className={cn("h-2", swatch(card.labels[0].color))} /> : null}
      <div className="grid gap-2 p-2.5">
        {card.labels.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {card.labels.map((label) => (
              <span key={label.id} className={cn("rounded px-1.5 py-0.5 text-[11px] font-medium", swatch(label.color), chipText(label.color))}>
                {label.name}
              </span>
            ))}
          </div>
        ) : null}
        <button type="button" className="text-left text-sm font-medium leading-5" onClick={onOpen}>
          {card.title}
        </button>
        {card.description ? <p className="line-clamp-2 text-xs leading-4 text-muted-foreground">{card.description}</p> : null}
        <div className="flex flex-wrap items-center gap-1 text-[11px]">
          {card.brandName ? <span className="text-muted-foreground">{card.brandName}</span> : null}
          {card.due ? (
            <span
              title={dueLabel(today, card.due)}
              className={cn(
                "rounded px-1.5 py-0.5 font-medium",
                card.overdue ? "bg-destructive/15 text-destructive" : card.due === today ? "bg-copper/15 text-copper" : "bg-muted text-muted-foreground",
              )}
            >
              {shortDay(card.due)}
            </span>
          ) : null}
          {mine.length > 0 ? (
            <span className={cn("rounded px-1.5 py-0.5", done === mine.length ? "bg-emerald-700/10 text-emerald-800" : "bg-muted text-muted-foreground")}>
              {done}/{mine.length} madde
            </span>
          ) : null}
          {notes > 0 ? <span className="rounded bg-muted px-1.5 py-0.5 text-muted-foreground">{notes} not</span> : null}
          {work ? (
            <span title={work.name} className="max-w-28 truncate rounded bg-muted px-1.5 py-0.5 text-muted-foreground">
              {work.name}
            </span>
          ) : null}
        </div>
        {card.members.length > 0 ? (
          <div className="flex justify-end -space-x-1">
            {card.members.slice(0, 4).map((person) => (
              <Avatar key={person.id} name={person.name} title={person.name} />
            ))}
          </div>
        ) : null}
      </div>
    </article>
  );
}

function CardBody({
  card,
  labels,
  people,
  checks,
  comments,
  work,
  today,
  onText,
  onDue,
  onToggleLabel,
  onCreateLabel,
  onToggleMember,
  onToggleCheck,
  onAddCheck,
  onComment,
  onArchive,
  onWork,
  onAddProjectMember,
}: {
  card: BoardCard;
  labels: Label[];
  people: Person[];
  checks: Check[];
  comments: Comment[];
  work?: Work;
  today: string;
  onText: (title: string, description: string) => void;
  onDue: (due: string) => void;
  onToggleLabel: (label: Label) => void;
  onCreateLabel: (name: string, color: string) => void;
  onToggleMember: (person: Person) => void;
  onToggleCheck: (id: string) => void;
  onAddCheck: (body: string) => void;
  onComment: (body: string, mentionedId: string, mentioned: string) => void;
  onArchive: () => void;
  onWork: (fields: Omit<Work, "id">) => Promise<void>;
  onAddProjectMember: (person: Person) => void;
}) {
  const [title, setTitle] = useState(card.title);
  const [description, setDescription] = useState(card.description);
  const [labelName, setLabelName] = useState("");
  const [color, setColor] = useState<string>("copper");
  const [checkBody, setCheckBody] = useState("");
  const [note, setNote] = useState("");
  const [mention, setMention] = useState("");
  const [workName, setWorkName] = useState(work?.name ?? card.title);
  const onCard = new Set(card.labels.map((label) => label.id));
  const memberIds = new Set(card.members.map((person) => person.id));
  const done = checks.filter((item) => item.done).length;

  function saveText() {
    const next = title.trim();
    if (!next || (next === card.title && description === card.description)) return;
    onText(next, description);
  }

  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-muted-foreground">{[card.companyName, card.brandName].filter(Boolean).join(" · ") || "Firmaya bağlı değil"}</p>
        <button type="button" className="shrink-0 text-sm underline" onClick={onArchive}>
          {card.archived ? "Arşivden çıkar" : "Arşive al"}
        </button>
      </div>
      <textarea
        value={title}
        aria-label="Kart başlığı"
        onChange={(event) => setTitle(event.target.value)}
        onBlur={saveText}
        rows={2}
        className="w-full resize-none bg-transparent font-heading text-2xl leading-tight tracking-tight outline-none"
      />
      <textarea
        value={description}
        aria-label="Açıklama"
        placeholder="Bu kart neyi bağlıyor?"
        onChange={(event) => setDescription(event.target.value)}
        onBlur={saveText}
        rows={3}
        className="w-full resize-none rounded-xl bg-muted/60 px-3 py-2 text-sm outline-none"
      />
      <section className="grid gap-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Etiketler</h3>
          <span className="text-xs text-muted-foreground">{card.labels.length} bağlı</span>
        </div>
        <div className="flex flex-wrap gap-1">
          {labels.map((label) => (
            <button
              key={label.id}
              type="button"
              onClick={() => onToggleLabel(label)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-xs",
                onCard.has(label.id) && "border-foreground",
              )}
            >
              <span className={cn("size-2.5 rounded-sm", swatch(label.color))} />
              {label.name}
            </button>
          ))}
        </div>
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const name = labelName.trim();
            if (!name) return;
            onCreateLabel(name, color);
            setLabelName("");
          }}
        >
          <Input value={labelName} onChange={(event) => setLabelName(event.target.value)} placeholder="Yeni etiket" aria-label="Etiket adı" className="h-8 max-w-40" />
          <div className="flex gap-1" role="radiogroup" aria-label="Etiket rengi">
            {LABEL_COLORS.map((item) => (
              <button
                key={item}
                type="button"
                aria-label={item}
                aria-pressed={color === item}
                onClick={() => setColor(item)}
                className={cn("size-5 rounded-full", swatch(item), color === item && "ring-2 ring-foreground ring-offset-1")}
              />
            ))}
          </div>
          <button type="submit" className="text-xs text-muted-foreground">
            Ekle
          </button>
        </form>
      </section>
      <section className="grid gap-2">
        <h3 className="text-sm font-semibold">Kişiler</h3>
        <div className="flex flex-wrap gap-1">
          {people.map((person) => {
            const on = memberIds.has(person.id);
            return (
              <button
                key={person.id}
                type="button"
                onClick={() => {
                  onToggleMember(person);
                  if (!on) onAddProjectMember(person);
                }}
                className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs", on && "border-foreground bg-muted")}
              >
                <Avatar name={person.name} />
                {person.name}
              </button>
            );
          })}
        </div>
      </section>
      <section className="grid gap-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Termin</h3>
          {card.due ? <span className={card.overdue ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>{dueLabel(today, card.due)}</span> : null}
        </div>
        <Input type="date" aria-label="Termin" value={card.due} onChange={(event) => onDue(event.target.value)} />
      </section>
      <section className="grid gap-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Kontrol</h3>
          <span className="text-xs text-muted-foreground">{checks.length ? `${done}/${checks.length}` : "Madde yok"}</span>
        </div>
        {checks.length > 0 ? (
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-emerald-700" style={{ width: `${Math.round((done / checks.length) * 100)}%` }} />
          </div>
        ) : null}
        <ul className="grid gap-1">
          {checks.map((item) => (
            <li key={item.id}>
              <button type="button" className={item.done ? "text-sm text-muted-foreground line-through" : "text-sm"} onClick={() => onToggleCheck(item.id)}>
                {item.done ? "✓" : "○"} {item.body}
              </button>
            </li>
          ))}
        </ul>
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const body = checkBody.trim();
            if (!body) return;
            onAddCheck(body);
            setCheckBody("");
          }}
        >
          <Input value={checkBody} onChange={(event) => setCheckBody(event.target.value)} placeholder="Madde" aria-label="Kontrol maddesi" className="h-8" />
          <button type="submit" className="text-xs text-muted-foreground">
            Ekle
          </button>
        </form>
      </section>
      <section className="grid gap-2">
        <h3 className="text-sm font-semibold">Notlar</h3>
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
        <form
          className="grid gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const body = note.trim();
            if (!body) return;
            const person = people.find((item) => item.id === mention);
            onComment(body, mention, person?.name ?? "");
            setNote("");
          }}
        >
          <Select value={mention} onChange={(event) => setMention(event.target.value)} aria-label="Kime">
            <option value="">Kimse</option>
            {people.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name}
              </option>
            ))}
          </Select>
          <Textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="Kısa not" aria-label="Yorum" />
          <button type="submit" className="justify-self-start text-sm underline">
            Yaz
          </button>
        </form>
      </section>
      <WorkForm card={card} work={work} today={today} name={workName} onName={setWorkName} onSave={onWork} />
    </>
  );
}

function WorkForm({
  card,
  work,
  today,
  name,
  onName,
  onSave,
}: {
  card: BoardCard;
  work?: Work;
  today: string;
  name: string;
  onName: (value: string) => void;
  onSave: (fields: Omit<Work, "id">) => Promise<void>;
}) {
  const [service, setService] = useState(work?.service || card.service || "seo");
  const [platform, setPlatform] = useState(work?.platform || "manual");
  const [period, setPeriod] = useState(work?.period || today.slice(0, 7));
  const [budget, setBudget] = useState(String(work?.budget ?? 0));
  const [spend, setSpend] = useState(String(work?.spend ?? 0));
  const [resultLabel, setResultLabel] = useState(work?.resultLabel ?? "");
  const [resultValue, setResultValue] = useState(work?.resultValue ?? "");
  const [pending, setPending] = useState(false);
  if (!card.companyId) return <p className="text-sm text-muted-foreground">Firma seçilmeden iş kaydı açılmaz.</p>;
  return (
    <section className="grid gap-2">
      <h3 className="text-sm font-semibold">Bağlı iş</h3>
      <form
        className="grid gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (!name.trim() || pending) return;
          setPending(true);
          void onSave({
            name: name.trim(),
            service,
            platform,
            period,
            budget: Number(budget.replace(",", ".")) || 0,
            spend: Number(spend.replace(",", ".")) || 0,
            resultLabel,
            resultValue,
          }).finally(() => setPending(false));
        }}
      >
        <Field label="Ad">
          <Input value={name} onChange={(event) => onName(event.target.value)} required />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Hizmet">
            <Select value={service} onChange={(event) => setService(event.target.value)}>
              {SERVICES.map((item) => (
                <option key={item} value={item}>
                  {SERVICE_LABEL[item]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Platform">
            <Select value={platform} onChange={(event) => setPlatform(event.target.value)}>
              {PLATFORMS.map((item) => (
                <option key={item} value={item}>
                  {PLATFORM_LABEL[item]}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="Dönem">
          <Input type="month" value={period} onChange={(event) => setPeriod(event.target.value)} required />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Bütçe">
            <Input value={budget} onChange={(event) => setBudget(event.target.value)} inputMode="decimal" />
          </Field>
          <Field label="Harcama">
            <Input value={spend} onChange={(event) => setSpend(event.target.value)} inputMode="decimal" />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Sonuç">
            <Input value={resultLabel} onChange={(event) => setResultLabel(event.target.value)} />
          </Field>
          <Field label="Değer">
            <Input value={resultValue} onChange={(event) => setResultValue(event.target.value)} />
          </Field>
        </div>
        <button type="submit" className="justify-self-start text-sm underline" disabled={pending}>
          {work ? "Bağlantıyı güncelle" : "İşe bağla"}
        </button>
      </form>
    </section>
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
      for (const person of card.members) {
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
      <CountList title="Listeler" rows={lists.map((list) => ({ key: list.id, label: list.name, count: cards.filter((card) => card.listId === list.id).length }))} />
      <CountList title="Kişiler" empty="Kartta kimse yok." rows={people.map((person) => ({ key: person.name, label: person.name, count: person.count }))} />
      <div>
        <h2 className="text-sm font-semibold">Etiketler</h2>
        {labels.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Etiket yok.</p> : null}
        <ul className="mt-2 grid gap-1 text-sm">
          {labels.map((label) => (
            <li key={label.id} className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2">
                <span className={cn("size-2.5 rounded-sm", swatch(label.color))} />
                {label.name}
              </span>
              <span className="tabular-nums text-muted-foreground">{cards.filter((card) => card.labels.some((item) => item.id === label.id)).length}</span>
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

function CountList({ title, rows, empty }: { title: string; rows: { key: string; label: string; count: number }[]; empty?: string }) {
  return (
    <div>
      <h2 className="text-sm font-semibold">{title}</h2>
      {rows.length === 0 && empty ? <p className="mt-2 text-sm text-muted-foreground">{empty}</p> : null}
      <ul className="mt-2 grid gap-1 text-sm">
        {rows.map((row) => (
          <li key={row.key} className="flex justify-between gap-3">
            <span>{row.label}</span>
            <span className="tabular-nums text-muted-foreground">{row.count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ListName({ id, name, onRename }: { id: string; name: string; onRename: (id: string, name: string) => void }) {
  return <ListNameField key={name} id={id} name={name} onRename={onRename} />;
}

function ListNameField({ id, name, onRename }: { id: string; name: string; onRename: (id: string, name: string) => void }) {
  const [value, setValue] = useState(name);
  return (
    <form
      className="min-w-0 flex-1"
      onSubmit={(event) => {
        event.preventDefault();
        const next = value.trim();
        if (!next || next === name) return;
        onRename(id, next);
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

function Composer({ onAdd }: { onAdd: (title: string) => void }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);
  if (!open) {
    return (
      <button type="button" className="mx-2 mb-2 rounded-lg px-2 py-1.5 text-left text-sm text-muted-foreground hover:bg-card" onClick={() => setOpen(true)}>
        + Kart ekle
      </button>
    );
  }
  return (
    <form
      className="mx-2 mb-2 grid gap-2 rounded-xl bg-card p-2 shadow-sm"
      onSubmit={(event) => {
        event.preventDefault();
        const next = title.trim();
        if (!next) return;
        onAdd(next);
        setTitle("");
        ref.current?.focus();
      }}
    >
      <textarea
        ref={ref}
        autoFocus
        value={title}
        aria-label="Kart"
        placeholder="Kart başlığı"
        rows={2}
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
          }
        }}
        className="w-full resize-none bg-transparent text-sm outline-none"
      />
      <div className="flex gap-2">
        <button type="submit" className="rounded-lg bg-primary px-2 py-1 text-xs text-primary-foreground">
          Ekle
        </button>
        <button type="button" className="text-xs text-muted-foreground" onClick={() => setOpen(false)}>
          Vazgeç
        </button>
      </div>
    </form>
  );
}

function ListComposer({ onAdd }: { onAdd: (name: string) => void }) {
  const [name, setName] = useState("");
  return (
    <form
      className="w-72 shrink-0 rounded-2xl border border-dashed bg-card p-3"
      onSubmit={(event) => {
        event.preventDefault();
        const next = name.trim();
        if (!next) return;
        onAdd(next);
        setName("");
      }}
    >
      <input
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="Liste ekle"
        aria-label="Yeni liste"
        className="h-8 w-full bg-transparent text-sm outline-none"
      />
    </form>
  );
}

function FilterChip({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-sm", pressed ? "bg-foreground text-background" : "border bg-card")}
    >
      {children}
    </button>
  );
}

function Avatar({ name, title }: { name: string; title?: string }) {
  return (
    <span title={title ?? name} className="grid size-6 place-items-center rounded-full border border-card bg-pine text-[10px] text-paper">
      {initials(name)}
    </span>
  );
}

function quiet(fields: Record<string, string>) {
  const data = new FormData();
  data.set("quiet", "1");
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toLocaleUpperCase("tr");
}

function shortDay(iso: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  return `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1] ?? ""}`;
}

function swatch(color: string) {
  return LABEL_COLOR_CLASS[color as LabelColor] ?? "bg-muted";
}

function chipText(color: string) {
  return color === "gold" ? "text-pine" : "text-white";
}
