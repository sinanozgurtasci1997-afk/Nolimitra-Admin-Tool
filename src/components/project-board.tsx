"use client";

import { useEffect, useMemo, useRef, useState, type DragEvent, type ReactNode } from "react";
import {
  addCheck,
  addComment,
  addList,
  addMember,
  addProjectMember,
  archiveCard,
  archiveListCards,
  copyCard,
  createLabel,
  addCheckNote,
  deleteCheck,
  orderChecks,
  orderList,
  orderLists,
  quickAddCard,
  removeMember,
  renameList,
  restoreCard,
  setCardDone,
  setCheckAssignee,
  saveCardText,
  saveWorkRecord,
  setDue,
  toggleCheck,
  toggleLabel,
} from "@/app/actions";
import { Archive, ArchiveRestore, Calendar, Copy, FolderInput, Pencil, Plus, SquareArrowOutUpRight } from "lucide-react";
import { Field, Select } from "@/components/fields";
import { Panel } from "@/components/panel";
import { Input } from "@/components/ui/input";
import { idleState } from "@/lib/action-state";
import { dueLabel } from "@/lib/dates";
import { extractItems, MARK_COLORS, parseMarks, wrapSelection, type MarkColor } from "@/lib/marks";
import { LABEL_COLOR_CLASS, LABEL_COLORS, PLATFORMS, PLATFORM_LABEL, SERVICES, SERVICE_LABEL, type LabelColor } from "@/lib/labels";
import { cn } from "@/lib/utils";

type Person = { id: string; name: string };
type List = { id: string; name: string };
type Label = { id: string; name: string; color: string };
type Check = { id: string; taskId: string; body: string; done: boolean; assigneeId: string; assigneeName: string };
type CheckNote = { id: string; itemId: string; author: string; body: string; at: string };
type Comment = { id: string; taskId: string; author: string; mentioned: string; body: string; at: string };
type Activity = { id: string; taskId: string; actor: string; body: string; at: string };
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
  start: string;
  due: string;
  overdue: boolean;
  archived: boolean;
  done: boolean;
  campaignId: string;
  campaignName: string;
  reporterName: string;
  openedAt: string;
  labels: Label[];
  members: Person[];
};

type Snapshot = {
  lists: List[];
  labels: Label[];
  members: Person[];
  cards: BoardCard[];
  checks: Check[];
  notes: CheckNote[];
  comments: Comment[];
  works: Work[];
  activity: Activity[];
};

const MONTHS = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
let draggingCheck = "";

export function ProjectBoard({
  projectId,
  lists,
  labels,
  projectMembers,
  people,
  cards,
  checks,
  notes,
  comments,
  works,
  activity,
  today,
  initialCardId,
  self,
  company,
  canWrite = true,
}: {
  projectId: string;
  lists: List[];
  labels: Label[];
  projectMembers: Person[];
  people: Person[];
  cards: BoardCard[];
  checks: Check[];
  notes: CheckNote[];
  comments: Comment[];
  works: Work[];
  activity: Activity[];
  today: string;
  initialCardId: string;
  self: Person;
  company: { id: string; name: string; brand: string };
  canWrite?: boolean;
}) {
  const [board, setBoard] = useState<Snapshot>({
    lists,
    labels,
    members: projectMembers,
    cards,
    checks,
    notes,
    comments,
    works,
    activity,
  });
  const [openId, setOpenId] = useState<string | null>(initialCardId || null);
  const [analysis, setAnalysis] = useState(false);
  const [labelId, setLabelId] = useState("");
  const [personId, setPersonId] = useState("");
  const [query, setQuery] = useState("");
  const [dueFilter, setDueFilter] = useState<"" | "late" | "today" | "done">("");
  const [dropAt, setDropAt] = useState<{ listId: string; beforeId: string } | null>(null);
  const [listMenu, setListMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const [hoverId, setHoverId] = useState("");
  const [compose, setCompose] = useState({ listId: "", n: 0 });
  const [dateAsk, setDateAsk] = useState(0);
  const [error, setError] = useState("");
  const [menu, setMenu] = useState<{ x: number; y: number; cardId: string } | null>(null);
  const [editingId, setEditingId] = useState("");
  useEffect(() => {
    function typing(target: EventTarget | null) {
      return target instanceof HTMLElement && Boolean(target.closest("input, textarea, select"));
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (typing(event.target)) return;
        setMenu(null);
        setListMenu(null);
        setEditingId("");
        setOpenId(null);
        return;
      }
      if (!canWrite || typing(event.target) || event.metaKey || event.ctrlKey || event.altKey) return;
      const id = hoverId || openId;
      const current = board.cards.find((item) => item.id === id);
      if (!current || current.archived) return;
      if (event.key === "e") {
        event.preventDefault();
        setEditingId(current.id);
      } else if (event.key === "d") {
        event.preventDefault();
        setOpenId(current.id);
        setDateAsk((value) => value + 1);
      } else if (event.key === "c") {
        event.preventDefault();
        setCompose((value) => ({ listId: current.listId, n: value.n + 1 }));
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [board.cards, canWrite, hoverId, openId]);
  const card = board.cards.find((item) => item.id === openId) ?? null;
  const openCards = board.cards.filter((item) => !item.archived);
  const needle = query.trim().toLocaleLowerCase("tr");
  const visible = openCards.filter((item) => {
    if (labelId && !item.labels.some((label) => label.id === labelId)) return false;
    if (personId) {
      const member = item.members.some((person) => person.id === personId);
      const ownsItem = board.checks.some((check) => check.taskId === item.id && check.assigneeId === personId && !check.done);
      if (!member && !ownsItem) return false;
    }
    if (needle && !`${item.title} ${item.description}`.toLocaleLowerCase("tr").includes(needle)) return false;
    if (dueFilter === "late" && !item.overdue) return false;
    if (dueFilter === "today" && item.due !== today && item.start !== today) return false;
    if (dueFilter === "done" && !item.done) return false;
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
      start: "",
      due: "",
      overdue: false,
      archived: false,
      done: false,
      campaignId: "",
      campaignName: "",
      reporterName: self.name,
      openedAt: "şimdi",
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

  function place(id: string, listId: string, beforeId: string) {
    const moving = board.cards.find((item) => item.id === id);
    if (!moving || moving.archived || beforeId === id) return;
    const previous = board;
    const without = board.cards.filter((item) => item.id !== id);
    const column = without.filter((item) => item.listId === listId && !item.archived);
    const rest = without.filter((item) => !(item.listId === listId && !item.archived));
    const index = beforeId ? column.findIndex((item) => item.id === beforeId) : column.length;
    const nextColumn = [...column];
    nextColumn.splice(index < 0 ? nextColumn.length : index, 0, { ...moving, listId });
    setBoard({ ...board, cards: [...rest, ...nextColumn] });
    setDropAt(null);
    setError("");
    void orderList(
      quiet({
        list_id: listId,
        ids: nextColumn.map((item) => item.id).join(","),
        moved_id: moving.listId === listId ? "" : id,
      }),
    ).then((result) => {
      if (result.error) fail(result.error, previous);
    });
  }

  function shiftList(listId: string, delta: number) {
    const index = board.lists.findIndex((list) => list.id === listId);
    const target = index + delta;
    if (index < 0 || target < 0 || target >= board.lists.length) return;
    const lists = [...board.lists];
    const [item] = lists.splice(index, 1);
    lists.splice(target, 0, item);
    const previous = board;
    setBoard({ ...board, lists });
    setListMenu(null);
    void orderLists(quiet({ project_id: projectId, ids: lists.map((list) => list.id).join(",") })).then((result) => {
      if (result.error) fail(result.error, previous);
    });
  }

  function sortList(listId: string) {
    const column = board.cards.filter((item) => item.listId === listId && !item.archived);
    if (!column.length) {
      setListMenu(null);
      return;
    }
    const ranked = [...column].sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      if (!a.due && !b.due) return a.title.localeCompare(b.title, "tr");
      if (!a.due) return 1;
      if (!b.due) return -1;
      return a.due.localeCompare(b.due);
    });
    const rest = board.cards.filter((item) => !(item.listId === listId && !item.archived));
    const previous = board;
    setBoard({ ...board, cards: [...rest, ...ranked] });
    setListMenu(null);
    void orderList(quiet({ list_id: listId, ids: ranked.map((item) => item.id).join(","), moved_id: "" })).then((result) => {
      if (result.error) fail(result.error, previous);
    });
  }

  function moveListCards(fromId: string, toId: string) {
    if (fromId === toId) return;
    const moving = board.cards.filter((item) => item.listId === fromId && !item.archived).map((item) => ({ ...item, listId: toId }));
    if (!moving.length) {
      setListMenu(null);
      return;
    }
    const target = board.cards.filter((item) => item.listId === toId && !item.archived);
    const rest = board.cards.filter((item) => !((item.listId === fromId || item.listId === toId) && !item.archived));
    const next = [...target, ...moving];
    const previous = board;
    setBoard({ ...board, cards: [...rest, ...next] });
    setListMenu(null);
    void orderList(quiet({ list_id: toId, ids: next.map((item) => item.id).join(","), moved_id: "" })).then((result) => {
      if (result.error) fail(result.error, previous);
    });
  }

  function placeCheck(taskId: string, id: string, beforeId: string) {
    if (id === beforeId) return;
    const mine = board.checks.filter((item) => item.taskId === taskId);
    const moving = mine.find((item) => item.id === id);
    if (!moving) return;
    const without = mine.filter((item) => item.id !== id);
    const index = beforeId ? without.findIndex((item) => item.id === beforeId) : without.length;
    const next = [...without];
    next.splice(index < 0 ? next.length : index, 0, moving);
    const others = board.checks.filter((item) => item.taskId !== taskId);
    const previous = board;
    setBoard({ ...board, checks: [...others, ...next] });
    void orderChecks(quiet({ ids: next.map((item) => item.id).join(",") })).then((result) => {
      if (result.error) fail(result.error, previous);
    });
  }

  function archiveList(listId: string) {
    const previous = board;
    setBoard({
      ...board,
      cards: board.cards.map((item) => (item.listId === listId && !item.archived ? { ...item, archived: true, done: false, overdue: false } : item)),
    });
    setListMenu(null);
    void archiveListCards(quiet({ list_id: listId })).then((result) => {
      if (result.error) fail(result.error, previous);
    });
  }

  function toggleDone(id: string) {
    const current = board.cards.find((item) => item.id === id);
    if (!current || current.archived) return;
    const done = !current.done;
    const previous = board;
    setBoard((snapshot) => ({
      ...snapshot,
      cards: snapshot.cards.map((item) =>
        item.id === id ? { ...item, done, overdue: done ? false : Boolean(item.due) && item.due < today } : item,
      ),
      activity: [
        { id: crypto.randomUUID(), taskId: id, actor: self.name || "Siz", body: done ? "Tamamlandı." : "Yeniden açıldı.", at: "şimdi" },
        ...snapshot.activity,
      ],
    }));
    void setCardDone(quiet({ id, done: done ? "1" : "0" })).then((result) => {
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

  function duplicate(sourceId: string) {
    const source = board.cards.find((item) => item.id === sourceId);
    if (!source) return;
    const id = crypto.randomUUID();
    const previous = board;
    const copy: BoardCard = {
      ...source,
      id,
      title: `${source.title} kopya`.slice(0, 180),
      reporterName: self.name || source.reporterName,
      openedAt: "şimdi",
      archived: false,
      members: self.id && !source.members.some((person) => person.id === self.id) ? [...source.members, self] : source.members,
    };
    setBoard((current) => ({ ...current, cards: [...current.cards, copy] }));
    setMenu(null);
    void copyCard(quiet({ id, task_id: sourceId })).then((result) => {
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
      {canWrite ? null : <p className="text-sm text-muted-foreground">Okuma</p>}
      <div className="flex gap-2 overflow-x-auto pb-1">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Kart ara"
          aria-label="Kart ara"
          className="h-8 w-36 shrink-0 rounded-full border bg-card px-3 text-sm outline-none"
        />
        <FilterChip
          pressed={!labelId && !personId && !dueFilter && !query}
          onClick={() => {
            setLabelId("");
            setPersonId("");
            setDueFilter("");
            setQuery("");
          }}
        >
          Tümü · {openCards.length}
        </FilterChip>
        <FilterChip pressed={dueFilter === "late"} onClick={() => setDueFilter((current) => (current === "late" ? "" : "late"))}>
          Geciken
        </FilterChip>
        <FilterChip pressed={dueFilter === "today"} onClick={() => setDueFilter((current) => (current === "today" ? "" : "today"))}>
          Bugün
        </FilterChip>
        <FilterChip pressed={dueFilter === "done"} onClick={() => setDueFilter((current) => (current === "done" ? "" : "done"))}>
          Biten
        </FilterChip>
        {board.labels.map((label) => (
          <FilterChip key={label.id} pressed={labelId === label.id} onClick={() => setLabelId((current) => (current === label.id ? "" : label.id))}>
            <span className={cn("size-2.5 rounded-sm", swatch(label.color))} />
            {label.name}
          </FilterChip>
        ))}
        <PeopleFilter
          people={people}
          checks={board.checks}
          selected={personId}
          onSelect={setPersonId}
        />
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
              className={cn(
                "flex w-72 shrink-0 flex-col rounded-2xl bg-muted/70",
                dropAt?.listId === list.id && dropAt.beforeId === "" && "ring-2 ring-copper",
              )}
              onDragOver={(event) => {
                event.preventDefault();
                setDropAt({ listId: list.id, beforeId: "" });
              }}
              onDrop={(event) => {
                event.preventDefault();
                if (!canWrite) return;
                const id = event.dataTransfer.getData("text/plain");
                setDropAt(null);
                if (id) place(id, list.id, "");
              }}
            >
              <header className="flex items-center gap-2 px-3 pt-3">
                <ListName id={list.id} name={list.name} locked={!canWrite} onRename={rename} />
                <span className="text-xs tabular-nums text-muted-foreground">{column.length}</span>
                <button
                  type="button"
                  aria-label="Liste işlemleri"
                  disabled={!canWrite}
                  className="rounded-md px-1 text-sm text-muted-foreground disabled:opacity-40"
                  onClick={(event) => {
                    const rect = event.currentTarget.getBoundingClientRect();
                    setListMenu({ id: list.id, x: rect.left, y: rect.bottom + 4 });
                  }}
                >
                  ···
                </button>
              </header>
              <div className="grid gap-2 p-2">
                {column.map((item) => (
                  <CardFace
                    key={item.id}
                    card={item}
                    checks={board.checks}
                    comments={board.comments}
                    work={board.works.find((work) => work.id === item.campaignId)}
                    notes={board.notes}
                    today={today}
                    locked={!canWrite}
                    editing={canWrite && editingId === item.id}
                    onOpen={() => {
                      setMenu(null);
                      setOpenId(item.id);
                    }}
                    onEdit={() => setEditingId(item.id)}
                    onRename={(title) => {
                      setEditingId("");
                      const next = title.trim();
                      if (!next || next === item.title) return;
                      const previous = board;
                      patchCard(item.id, (card) => ({ ...card, title: next }));
                      void saveCardText(quiet({ task_id: item.id, title: next, description: item.description })).then((result) => {
                        if (result.error) fail(result.error, previous);
                      });
                    }}
                    onMenu={(x, y) => setMenu({ x, y, cardId: item.id })}
                    onToggleDone={() => toggleDone(item.id)}
                    onHover={() => setHoverId(item.id)}
                    dropping={dropAt?.listId === list.id && dropAt.beforeId === item.id}
                    onDragOverCard={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      setDropAt({ listId: list.id, beforeId: item.id });
                    }}
                    onDropCard={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      if (!canWrite) return;
                      const id = event.dataTransfer.getData("text/plain");
                      setDropAt(null);
                      if (id) place(id, list.id, item.id);
                    }}
                  />
                ))}
              </div>
              <Composer locked={!canWrite} openToken={compose.listId === list.id ? compose.n : 0} onAdd={(title) => addCard(list.id, title)} />
            </section>
          );
        })}
        <ListComposer locked={!canWrite} onAdd={createList} />
      </div>
      {listMenu ? (
        <ListMenu
          x={listMenu.x}
          y={listMenu.y}
          onClose={() => setListMenu(null)}
          onSort={() => sortList(listMenu.id)}
          onArchive={() => archiveList(listMenu.id)}
          onLeft={() => shiftList(listMenu.id, -1)}
          onRight={() => shiftList(listMenu.id, 1)}
          lists={board.lists.filter((list) => list.id !== listMenu.id)}
          onMoveAll={(listId) => moveListCards(listMenu.id, listId)}
        />
      ) : null}
      {menu ? (
        <CardMenu
          x={menu.x}
          y={menu.y}
          locked={!canWrite}
          card={board.cards.find((item) => item.id === menu.cardId)}
          lists={board.lists}
          onClose={() => setMenu(null)}
          onOpen={() => {
            setOpenId(menu.cardId);
            setMenu(null);
          }}
          onEdit={() => {
            setEditingId(menu.cardId);
            setMenu(null);
          }}
          onMove={(listId) => {
            place(menu.cardId, listId, "");
            setMenu(null);
          }}
          onCopy={() => duplicate(menu.cardId)}
          onDate={() => {
            setOpenId(menu.cardId);
            setDateAsk((value) => value + 1);
            setMenu(null);
          }}
          onAdd={() => {
            const current = board.cards.find((item) => item.id === menu.cardId);
            if (!current) return;
            setCompose((value) => ({ listId: current.listId, n: value.n + 1 }));
            setMenu(null);
          }}
          onArchive={() => {
            const target = board.cards.find((item) => item.id === menu.cardId);
            if (!target) return;
            const previous = board;
            patchCard(target.id, (item) => ({ ...item, archived: !item.archived, overdue: item.archived && Boolean(item.due) && item.due < today }));
            const action = target.archived ? restoreCard : archiveCard;
            setMenu(null);
            void action(quiet({ id: target.id })).then((result) => {
              if (result.error) fail(result.error, previous);
            });
          }}
        />
      ) : null}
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
                  disabled={!canWrite}
                  className="text-muted-foreground underline disabled:opacity-40"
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
            activity={board.activity.filter((item) => item.taskId === card.id)}
            notes={board.notes}
            self={self}
            dateAsk={dateAsk}
            today={today}
            canWrite={canWrite}
            onText={(title, description) => {
              const previous = board;
              const parsed = extractItems(description);
              const have = new Set(board.checks.filter((item) => item.taskId === card.id).map((item) => item.body));
              const added = parsed.items
                .filter((body) => !have.has(body))
                .map((body) => ({ id: crypto.randomUUID(), taskId: card.id, body, done: false, assigneeId: "", assigneeName: "" }));
              setBoard((snapshot) => ({
                ...snapshot,
                cards: snapshot.cards.map((item) => (item.id === card.id ? { ...item, title, description: parsed.text } : item)),
                checks: [...snapshot.checks, ...added],
              }));
              void (async () => {
                const saved = await saveCardText(quiet({ task_id: card.id, title, description: parsed.text }));
                if (saved.error) {
                  fail(saved.error, previous);
                  return;
                }
                for (const item of added) {
                  const created = await addCheck(idleState, quiet({ id: item.id, task_id: card.id, body: item.body }));
                  if (created.error) {
                    fail(created.error, previous);
                    return;
                  }
                }
              })();
            }}
            onDates={(start, due) => {
              if (start && due && start > due) {
                setError("Başlangıç, bitişten sonra olamaz.");
                return;
              }
              const previous = board;
              setBoard((snapshot) => ({
                ...snapshot,
                cards: snapshot.cards.map((item) =>
                  item.id === card.id ? { ...item, start, due, overdue: Boolean(due) && due < today && !item.archived } : item,
                ),
                activity: [
                  { id: crypto.randomUUID(), taskId: card.id, actor: self.name || "Siz", body: `Başlangıç ${start || "yok"}, bitiş ${due || "yok"}.`, at: "şimdi" },
                  ...snapshot.activity,
                ],
              }));
              void setDue(idleState, quiet({ task_id: card.id, start_date: start, due_date: due })).then((result) => {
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
            onConvertCheck={(check) => {
              const previous = board;
              const id = crypto.randomUUID();
              const next: BoardCard = {
                id,
                title: check.body,
                description: "",
                listId: card.listId,
                companyId: card.companyId,
                companyName: card.companyName,
                brandName: card.brandName,
                service: card.service,
                start: "",
                due: "",
                overdue: false,
                archived: false,
                done: false,
                campaignId: "",
                campaignName: "",
                reporterName: self.name,
                openedAt: "şimdi",
                labels: [],
                members: self.id ? [self] : [],
              };
              setBoard((snapshot) => ({
                ...snapshot,
                checks: snapshot.checks.filter((item) => item.id !== check.id),
                cards: [...snapshot.cards, next],
              }));
              void deleteCheck(quiet({ id: check.id })).then((result) => {
                if (result.error) fail(result.error, previous);
              });
              void quickAddCard(quiet({ id, list_id: card.listId, title: check.body })).then((result) => {
                if (result.error) fail(result.error, previous);
              });
            }}
            onAssignCheck={(id, person) => {
              const previous = board;
              setBoard((snapshot) => ({
                ...snapshot,
                checks: snapshot.checks.map((item) =>
                  item.id === id ? { ...item, assigneeId: person?.id ?? "", assigneeName: person?.name ?? "" } : item,
                ),
              }));
              void setCheckAssignee(quiet({ id, person_id: person?.id ?? "" })).then((result) => {
                if (result.error) fail(result.error, previous);
              });
            }}
            onPlaceCheck={(id, beforeId) => placeCheck(card.id, id, beforeId)}
            onCheckNote={(itemId, body) => {
              const id = crypto.randomUUID();
              const previous = board;
              setBoard((snapshot) => ({
                ...snapshot,
                notes: [...snapshot.notes, { id, itemId, author: self.name || "Siz", body, at: "şimdi" }],
              }));
              void addCheckNote(quiet({ id, item_id: itemId, body })).then((result) => {
                if (result.error) fail(result.error, previous);
              });
            }}
            onAddCheck={(body) => {
              const id = crypto.randomUUID();
              const previous = board;
              setBoard((snapshot) => ({
                ...snapshot,
                checks: [...snapshot.checks, { id, taskId: card.id, body, done: false, assigneeId: "", assigneeName: "" }],
              }));
              void addCheck(idleState, quiet({ id, task_id: card.id, body })).then((result) => {
                if (result.error) fail(result.error, previous);
              });
            }}
            onComment={(body, mentionedPeople) => {
              const id = crypto.randomUUID();
              const first = mentionedPeople[0];
              const previous = board;
              const newcomers = mentionedPeople.filter((person) => !card.members.some((item) => item.id === person.id));
              setBoard((snapshot) => ({
                ...snapshot,
                comments: [...snapshot.comments, { id, taskId: card.id, author: self.name || "Siz", mentioned: first?.name ?? "", body, at: "şimdi" }],
                cards: snapshot.cards.map((item) => {
                  if (item.id !== card.id) return item;
                  const members = [...item.members];
                  for (const person of newcomers) members.push(person);
                  return { ...item, members };
                }),
              }));
              void addComment(idleState, quiet({ id, task_id: card.id, body, mentioned_id: first?.id ?? "" })).then((result) => {
                if (result.error) {
                  fail(result.error, previous);
                  return;
                }
                for (const person of newcomers) void addMember(idleState, quiet({ task_id: card.id, person_id: person.id }));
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
            onWork={(fields) => {
              const previous = board;
              const tempId = card.campaignId || crypto.randomUUID();
              const work = { id: tempId, ...fields };
              setBoard((snapshot) => ({
                ...snapshot,
                works: snapshot.works.some((item) => item.id === work.id)
                  ? snapshot.works.map((item) => (item.id === work.id ? work : item))
                  : [...snapshot.works, work],
                cards: snapshot.cards.map((item) =>
                  item.id === card.id ? { ...item, campaignId: work.id, campaignName: work.name } : item,
                ),
              }));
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
              void saveWorkRecord(idleState, data).then((result) => {
                if (result.error || !result.id) {
                  fail(result.error || "İş kaydı açılmadı.", previous);
                  return;
                }
                if (result.id === tempId) return;
                setBoard((snapshot) => ({
                  ...snapshot,
                  works: snapshot.works.map((item) => (item.id === tempId ? { ...item, id: result.id! } : item)),
                  cards: snapshot.cards.map((item) =>
                    item.campaignId === tempId ? { ...item, campaignId: result.id!, campaignName: fields.name } : item,
                  ),
                }));
              });
              return Promise.resolve();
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
  notes,
  today,
  locked = false,
  editing,
  dropping,
  onOpen,
  onEdit,
  onRename,
  onMenu,
  onToggleDone,
  onHover,
  onDragOverCard,
  onDropCard,
}: {
  card: BoardCard;
  checks: Check[];
  comments: Comment[];
  work?: Work;
  notes: CheckNote[];
  today: string;
  locked?: boolean;
  editing: boolean;
  dropping: boolean;
  onOpen: () => void;
  onEdit: () => void;
  onRename: (title: string) => void;
  onMenu: (x: number, y: number) => void;
  onToggleDone: () => void;
  onHover: () => void;
  onDragOverCard: (event: DragEvent) => void;
  onDropCard: (event: DragEvent) => void;
}) {
  const mine = checks.filter((item) => item.taskId === card.id);
  const done = mine.filter((item) => item.done).length;
  const owners = [...new Map(mine.filter((item) => item.assigneeId).map((item) => [item.assigneeId, item.assigneeName])).entries()];
  const noteCount = comments.filter((item) => item.taskId === card.id).length;
  const [draft, setDraft] = useState(card.title);
  return (
    <article
      draggable={!editing && !locked}
      onDragStart={(event) => event.dataTransfer.setData("text/plain", card.id)}
      onContextMenu={(event) => {
        event.preventDefault();
        onMenu(event.clientX, event.clientY);
      }}
      onMouseEnter={onHover}
      onDragOver={onDragOverCard}
      onDrop={onDropCard}
      className={cn(
        "group relative w-full min-w-0 cursor-grab overflow-hidden rounded-xl border bg-card shadow-sm active:cursor-grabbing",
        dropping && "ring-2 ring-copper",
        card.done && "opacity-70",
      )}
    >
      {card.labels[0] ? <div className={cn("h-2", swatch(card.labels[0].color))} /> : null}
      <button
        type="button"
        aria-label="Hızlı düzenle"
        className="absolute top-2 right-2 hidden rounded-md bg-card/95 px-1.5 py-0.5 text-[11px] shadow-sm group-hover:block"
        onMouseDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation();
          setDraft(card.title);
          onEdit();
        }}
      >
        Düzenle
      </button>
      <div className="grid min-w-0 gap-2 p-2.5">
        {card.labels.length > 0 ? (
          <div className="flex min-w-0 flex-wrap gap-1 pr-12">
            {card.labels.map((label) => (
              <span key={label.id} className={cn("rounded px-1.5 py-0.5 text-[11px] font-medium", swatch(label.color), chipText(label.color))}>
                {label.name}
              </span>
            ))}
          </div>
        ) : null}
        {editing ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const next = draft.trim();
              if (next) onRename(next);
            }}
          >
            <textarea
              autoFocus
              aria-label="Kart adı"
              value={draft}
              rows={2}
              onChange={(event) => setDraft(event.target.value)}
              onBlur={() => {
                const next = draft.trim();
                if (next && next !== card.title) onRename(next);
                else onRename(card.title);
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape") onRename(card.title);
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
              className="w-full resize-none rounded-lg bg-muted px-2 py-1 text-sm outline-none"
            />
          </form>
        ) : (
          <div className="flex min-w-0 items-start gap-2 pr-12">
            <button
              type="button"
              aria-label={card.done ? "Yeniden aç" : "Tamamla"}
              disabled={locked}
              onMouseDown={(event) => event.stopPropagation()}
              onClick={(event) => {
                event.stopPropagation();
                onToggleDone();
              }}
              className={cn("mt-0.5 size-4 shrink-0 rounded-full border", card.done ? "border-emerald-700 bg-emerald-700" : "border-muted-foreground/50")}
            />
            <button type="button" className={cn("min-w-0 break-words text-left text-sm font-medium leading-5", card.done && "line-through")} onClick={onOpen}>
              {card.title}
            </button>
          </div>
        )}
        {card.description ? <MarkText text={card.description} className="line-clamp-2 min-w-0 break-words text-xs leading-4 text-muted-foreground" /> : null}
        {mine.some((item) => !item.done) ? (
          <ul className="grid min-w-0 gap-1">
            {mine
              .filter((item) => !item.done)
              .slice(0, 3)
              .map((item) => {
                const reply = notes.filter((note) => note.itemId === item.id).at(-1);
                return (
                  <li key={item.id} className="grid min-w-0 gap-0.5 text-[11px] leading-4">
                    <span className="flex min-w-0 items-center gap-1">
                      <span className="shrink-0 text-muted-foreground">○</span>
                      <span className="min-w-0 flex-1 truncate">{item.body}</span>
                      {item.assigneeName ? <Avatar name={item.assigneeName} title={item.assigneeName} small /> : null}
                    </span>
                    {reply ? <span className="truncate pl-4 text-muted-foreground">· {reply.body}</span> : null}
                  </li>
                );
              })}
          </ul>
        ) : null}
        <div className="flex min-w-0 flex-wrap items-center gap-1 text-[11px]">
          {card.brandName ? <span className="text-muted-foreground">{card.brandName}</span> : null}
          {card.start || card.due ? (
            <span
              title={dateSpanTitle(card.start, card.due, today)}
              className={cn(
                "rounded px-1.5 py-0.5 font-medium",
                card.done
                  ? "bg-emerald-700/15 text-emerald-800"
                  : card.overdue
                    ? "bg-destructive/15 text-destructive"
                    : card.due === today || card.start === today
                      ? "bg-copper/15 text-copper"
                      : "bg-muted text-muted-foreground",
              )}
            >
              {dateSpanLabel(card.start, card.due)}
            </span>
          ) : null}
          {mine.length > 0 ? (
            <span className={cn("inline-flex max-w-full items-center gap-1 rounded px-1.5 py-0.5", done === mine.length ? "bg-emerald-700/10 text-emerald-800" : "bg-muted text-muted-foreground")}>
              {done}/{mine.length}
              {owners.slice(0, 3).map(([id, name]) => (
                <Avatar key={id} name={name} title={name} small />
              ))}
            </span>
          ) : null}
          {noteCount > 0 ? <span className="rounded bg-muted px-1.5 py-0.5 text-muted-foreground">{noteCount} not</span> : null}
          {card.reporterName ? <span className="text-muted-foreground">{card.reporterName.split(" ")[0]} açtı</span> : null}
          {work ? (
            <span title={work.name} className="max-w-full min-w-0 truncate rounded bg-muted px-1.5 py-0.5 text-muted-foreground">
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
  activity,
  notes,
  self,
  dateAsk,
  today,
  canWrite,
  onText,
  onDates,
  onToggleLabel,
  onCreateLabel,
  onToggleMember,
  onToggleCheck,
  onAddCheck,
  onConvertCheck,
  onAssignCheck,
  onPlaceCheck,
  onCheckNote,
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
  activity: Activity[];
  notes: CheckNote[];
  self: Person;
  dateAsk: number;
  today: string;
  canWrite: boolean;
  onText: (title: string, description: string) => void;
  onDates: (start: string, due: string) => void;
  onToggleLabel: (label: Label) => void;
  onCreateLabel: (name: string, color: string) => void;
  onToggleMember: (person: Person) => void;
  onToggleCheck: (id: string) => void;
  onAddCheck: (body: string) => void;
  onConvertCheck: (check: Check) => void;
  onAssignCheck: (id: string, person: Person | null) => void;
  onPlaceCheck: (id: string, beforeId: string) => void;
  onCheckNote: (itemId: string, body: string) => void;
  onComment: (body: string, mentioned: Person[]) => void;
  onArchive: () => void;
  onWork: (fields: Omit<Work, "id">) => Promise<void>;
  onAddProjectMember: (person: Person) => void;
}) {
  const [title, setTitle] = useState(card.title);
  const [description, setDescription] = useState(card.description);
  const [pane, setPane] = useState<"members" | "labels" | "date" | "check" | "work" | "">("");
  const [seenAsk, setSeenAsk] = useState(dateAsk);
  if (dateAsk !== seenAsk) {
    setSeenAsk(dateAsk);
    if (dateAsk > 0) setPane("date");
  }
  const [hideChecked, setHideChecked] = useState(false);
  const [labelName, setLabelName] = useState("");
  const [color, setColor] = useState<string>("copper");
  const [checkBody, setCheckBody] = useState("");
  const [workName, setWorkName] = useState(work?.name ?? card.title);
  const onCard = new Set(card.labels.map((label) => label.id));
  const memberIds = new Set(card.members.map((person) => person.id));
  const done = checks.filter((item) => item.done).length;
  const checkRef = useRef<HTMLInputElement>(null);
  const descRef = useRef<HTMLTextAreaElement>(null);
  const markRange = useRef({ start: 0, end: 0 });

  function saveText() {
    if (!canWrite) return;
    const next = title.trim();
    if (!next || (next === card.title && description === card.description)) return;
    const parsed = extractItems(description);
    if (parsed.text !== description) setDescription(parsed.text);
    onText(next, description);
  }

  function markDescription(kind: "bold" | "color" | "item", color: MarkColor = "copper") {
    if (!canWrite) return;
    const { start, end } = markRange.current;
    const next = wrapSelection(description, start, end, kind, color);
    setDescription(next);
    const el = descRef.current;
    if (el) {
      const caret = start + (next.length - description.length);
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(caret, caret);
      });
    }
  }

  return (
    <div className="grid gap-4">
      <p className="text-sm text-muted-foreground">
        {card.reporterName ? (
          <>
            <span className="font-medium text-foreground">{card.reporterName}</span> açtı
          </>
        ) : (
          "Açan kayıtlı değil"
        )}
        {card.openedAt ? ` · ${card.openedAt}` : ""}
        {card.companyName ? ` · ${card.companyName}` : ""}
        {card.brandName ? ` · ${card.brandName}` : ""}
      </p>
      <div className="grid grid-cols-2 gap-1 sm:grid-cols-3">
        <RailButton disabled={!canWrite} active={pane === "members"} onClick={() => setPane((current) => (current === "members" ? "" : "members"))}>
          Üyeler
        </RailButton>
        <RailButton disabled={!canWrite} active={pane === "labels"} onClick={() => setPane((current) => (current === "labels" ? "" : "labels"))}>
          Etiketler
        </RailButton>
        <RailButton disabled={!canWrite} active={pane === "date"} onClick={() => setPane((current) => (current === "date" ? "" : "date"))}>
          Tarih
        </RailButton>
        <RailButton
          disabled={!canWrite}
          active={pane === "check"}
          onClick={() => {
            setPane((current) => (current === "check" ? "" : "check"));
            checkRef.current?.focus();
          }}
        >
          Kontrol
        </RailButton>
        <RailButton disabled={!canWrite} active={pane === "work"} onClick={() => setPane((current) => (current === "work" ? "" : "work"))}>
          İş kaydı
        </RailButton>
        <button type="button" disabled={!canWrite} className="rounded-lg bg-muted px-3 py-2 text-left text-sm disabled:opacity-40" onClick={onArchive}>
          {card.archived ? "Geri al" : "Arşivle"}
        </button>
      </div>
      {pane === "members" ? (
        <div className="grid gap-2 rounded-xl border bg-muted/40 p-3">
          <p className="text-xs font-medium">Karttaki kişiler</p>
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
                  className={cn("inline-flex items-center gap-1 rounded-full border bg-card px-2 py-1 text-xs", on && "border-foreground")}
                >
                  <Avatar name={person.name} />
                  {person.name}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
      {pane === "labels" ? (
        <div className="grid gap-2 rounded-xl border bg-muted/40 p-3">
          <div className="flex flex-wrap gap-1">
            {labels.map((label) => (
              <button
                key={label.id}
                type="button"
                onClick={() => onToggleLabel(label)}
                className={cn("inline-flex items-center gap-1.5 rounded-full border bg-card px-2 py-1 text-xs", onCard.has(label.id) && "border-foreground")}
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
            <Input value={labelName} onChange={(event) => setLabelName(event.target.value)} placeholder="Yeni etiket" aria-label="Etiket adı" className="h-8 max-w-40 bg-card" />
            <div className="flex gap-1">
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
            <button type="submit" className="rounded-lg bg-foreground px-2 py-1 text-xs text-background">
              Ekle
            </button>
          </form>
        </div>
      ) : null}
      {pane === "date" ? (
        <DateSpan start={card.start} due={card.due} opened={card.openedAt} today={today} locked={!canWrite} onChange={onDates} />
      ) : null}
      {pane === "work" ? <WorkForm card={card} work={work} today={today} name={workName} onName={setWorkName} onSave={onWork} /> : null}
      <textarea
        value={title}
        aria-label="Kart başlığı"
        readOnly={!canWrite}
        onChange={(event) => setTitle(event.target.value)}
        onBlur={saveText}
        rows={2}
        className="w-full resize-none bg-transparent font-heading text-3xl leading-tight tracking-tight outline-none"
      />
      <div className="flex flex-wrap items-center gap-1">
        {card.members.map((person) => (
          <span key={person.id} className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-1 text-xs">
            <Avatar name={person.name} />
            {person.name.split(" ")[0]}
          </span>
        ))}
        {card.labels.map((label) => (
          <span key={label.id} className={cn("rounded px-1.5 py-0.5 text-[11px] font-medium", swatch(label.color), chipText(label.color))}>
            {label.name}
          </span>
        ))}
        <button type="button" className={cn("rounded px-2 py-1 text-xs", card.start || card.due ? "bg-muted" : "border border-dashed")} onClick={() => setPane("date")}>
          {card.start || card.due ? dateSpanLabel(card.start, card.due) : "Başlangıç ve bitiş"}
        </button>
      </div>
      <div className="grid gap-1">
        <div className="flex flex-wrap gap-1">
          <button type="button" disabled={!canWrite} className="rounded-full border px-2 py-0.5 text-xs disabled:opacity-40" onMouseDown={(event) => event.preventDefault()} onClick={() => markDescription("bold")}>
            Kalın
          </button>
          {MARK_COLORS.map((item) => (
            <button
              key={item}
              type="button"
              disabled={!canWrite}
              aria-label={item}
              className="size-4 rounded-full disabled:opacity-40"
              style={{ background: MARK_INK[item] }}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => markDescription("color", item)}
            />
          ))}
          <button type="button" disabled={!canWrite} className="rounded-full border px-2 py-0.5 text-xs disabled:opacity-40" onMouseDown={(event) => event.preventDefault()} onClick={() => markDescription("item")}>
            Madde
          </button>
        </div>
        <textarea
          ref={descRef}
          value={description}
          aria-label="Açıklama"
          placeholder="Açıklama ekle"
          readOnly={!canWrite}
          onChange={(event) => setDescription(event.target.value)}
          onSelect={(event) => {
            markRange.current = { start: event.currentTarget.selectionStart, end: event.currentTarget.selectionEnd };
          }}
          onBlur={saveText}
          rows={3}
          className="w-full resize-none rounded-xl bg-muted/60 px-3 py-2 text-sm outline-none"
        />
        {parseMarks(extractItems(description).text).some((mark) => mark.kind !== "text") ? (
          <MarkText text={extractItems(description).text} className="text-sm" />
        ) : null}
      </div>
      <section className="grid gap-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Kontrol</h3>
          <div className="flex items-center gap-2">
            {done > 0 ? (
              <button type="button" className="text-xs text-muted-foreground underline" onClick={() => setHideChecked((value) => !value)}>
                {hideChecked ? "Tamamlananı göster" : "Tamamlananı gizle"}
              </button>
            ) : null}
            <span className="text-xs text-muted-foreground">{checks.length ? `${done}/${checks.length}` : ""}</span>
          </div>
        </div>
        {checks.length > 0 ? (
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-emerald-700" style={{ width: `${Math.round((done / checks.length) * 100)}%` }} />
          </div>
        ) : null}
        <ul className="grid gap-1">
          {checks.filter((item) => !(hideChecked && item.done)).map((item) => (
            <CheckRow
              key={item.id}
              item={item}
              people={people}
              notes={notes.filter((note) => note.itemId === item.id)}
              selfId={self.id}
              onToggle={() => onToggleCheck(item.id)}
              onConvert={() => onConvertCheck(item)}
              onAssign={(person) => onAssignCheck(item.id, person)}
              writable={canWrite}
              onNote={(body) => onCheckNote(item.id, body)}
              onDropBefore={() => {
                if (draggingCheck) onPlaceCheck(draggingCheck, item.id);
              }}
            />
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
          <Input ref={checkRef} disabled={!canWrite} value={checkBody} onChange={(event) => setCheckBody(event.target.value)} placeholder="Madde ekle" aria-label="Kontrol maddesi" className="h-8" />
          <button type="submit" disabled={!canWrite} className="rounded-lg bg-foreground px-2 text-xs text-background disabled:opacity-40">
            Ekle
          </button>
        </form>
      </section>
      <section className="grid gap-2">
        <h3 className="text-sm font-semibold">Yazışma</h3>
        <ul className="grid gap-2">
          {comments.map((comment) => (
            <li key={comment.id} className="rounded-xl bg-muted px-3 py-2 text-sm">
              <CommentBody body={comment.body} people={people} />
              <p className="mt-1 text-xs text-muted-foreground">
                {comment.author}
                {comment.mentioned ? ` · ${comment.mentioned}` : ""} · {comment.at}
              </p>
            </li>
          ))}
        </ul>
        <MentionBox disabled={!canWrite} people={people} onSubmit={onComment} />
      </section>
      {activity.length > 0 ? (
        <section className="grid gap-1">
          <h3 className="text-sm font-semibold">Hareket</h3>
          <ul className="grid gap-1">
            {activity.slice(0, 12).map((item) => (
              <li key={item.id} className="text-xs text-muted-foreground">
                <span className="text-foreground">{item.actor || "Ekip"}</span> {item.body} · {item.at}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function RailButton({ active, disabled, onClick, children }: { active: boolean; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} className={cn("rounded-lg px-3 py-2 text-left text-sm disabled:opacity-40", active ? "bg-foreground text-background" : "bg-muted")}>
      {children}
    </button>
  );
}

function DateSpan({
  start,
  due,
  opened,
  today,
  locked,
  onChange,
}: {
  start: string;
  due: string;
  opened: string;
  today: string;
  locked: boolean;
  onChange: (start: string, due: string) => void;
}) {
  const [field, setField] = useState<"start" | "end">(due || !start ? "end" : "start");
  const value = field === "start" ? start : due;
  return (
    <div className="grid gap-2">
      <p className="text-xs text-muted-foreground">Açılış · {opened || "kayıt yok"}</p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={locked}
          aria-pressed={field === "start"}
          onClick={() => setField("start")}
          className={cn("rounded-lg px-2 py-1 text-xs disabled:opacity-40", field === "start" ? "bg-foreground text-background" : "bg-muted")}
        >
          Başlangıç{start ? ` · ${shortDay(start)}` : ""}
        </button>
        <button
          type="button"
          disabled={locked}
          aria-pressed={field === "end"}
          onClick={() => setField("end")}
          className={cn("rounded-lg px-2 py-1 text-xs disabled:opacity-40", field === "end" ? "bg-foreground text-background" : "bg-muted")}
        >
          Bitiş{due ? ` · ${shortDay(due)}` : ""}
        </button>
      </div>
      <MonthCalendar
        value={value}
        today={today}
        onPick={(day) => {
          if (locked) return;
          onChange(field === "start" ? day : start, field === "end" ? day : due);
        }}
        onClear={() => {
          if (locked) return;
          onChange(field === "start" ? "" : start, field === "end" ? "" : due);
        }}
      />
    </div>
  );
}

function MonthCalendar({
  value,
  today,
  onPick,
  onClear,
}: {
  value: string;
  today: string;
  onPick: (day: string) => void;
  onClear: () => void;
}) {
  const seed = value || today;
  const [year, setYear] = useState(Number(seed.slice(0, 4)));
  const [month, setMonth] = useState(Number(seed.slice(5, 7)));
  const names = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
  const heads = ["Pt", "Sa", "Ça", "Pe", "Cu", "Ct", "Pz"];
  function shift(delta: number) {
    const next = new Date(Date.UTC(year, month - 1 + delta, 1));
    setYear(next.getUTCFullYear());
    setMonth(next.getUTCMonth() + 1);
  }
  const first = new Date(Date.UTC(year, month - 1, 1));
  const lead = (first.getUTCDay() + 6) % 7;
  const count = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells: Array<number | null> = [...Array(lead).fill(null), ...Array.from({ length: count }, (_, index) => index + 1)];
  return (
    <div className="rounded-xl border bg-card p-3">
      <div className="flex items-center justify-between">
        <button type="button" className="rounded-lg px-2 py-1 text-sm" aria-label="Önceki ay" onClick={() => shift(-1)}>
          ‹
        </button>
        <p className="text-sm font-medium">
          {names[month - 1]} {year}
        </p>
        <button type="button" className="rounded-lg px-2 py-1 text-sm" aria-label="Sonraki ay" onClick={() => shift(1)}>
          ›
        </button>
      </div>
      <div className="mt-2 grid grid-cols-7 gap-1 text-center text-[11px] text-muted-foreground">
        {heads.map((head) => (
          <span key={head}>{head}</span>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((day, index) => {
          if (!day) return <span key={`e${index}`} />;
          const iso = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
          return (
            <button
              key={iso}
              type="button"
              onClick={() => onPick(iso)}
              className={cn(
                "h-8 rounded-lg text-sm",
                iso === value && "bg-foreground text-background",
                iso === today && iso !== value && "ring-1 ring-copper",
              )}
            >
              {day}
            </button>
          );
        })}
      </div>
      {value ? (
        <button type="button" className="mt-2 text-xs text-muted-foreground underline" onClick={onClear}>
          Tarihi kaldır
        </button>
      ) : (
        <p className="mt-2 text-xs text-muted-foreground">Bir gün seçin.</p>
      )}
    </div>
  );
}

function MentionBox({ people, disabled, onSubmit }: { people: Person[]; disabled?: boolean; onSubmit: (body: string, mentioned: Person[]) => void }) {
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);
  const options = people
    .filter((person) => {
      const name = person.name.toLocaleLowerCase("tr");
      return !query || name.includes(query);
    })
    .slice(0, 6);

  function sync(next: string, caret: number) {
    setValue(next);
    const match = /@([^\n@]*)$/.exec(next.slice(0, caret));
    if (!match) {
      setOpen(false);
      return;
    }
    setQuery(match[1].trim().toLocaleLowerCase("tr"));
    setOpen(true);
  }

  function pick(person: Person) {
    const caret = ref.current?.selectionStart ?? value.length;
    const upto = value.slice(0, caret);
    const match = /@([^\n@]*)$/.exec(upto);
    if (!match) return;
    const start = caret - match[0].length;
    const next = `${value.slice(0, start)}@${person.name} ${value.slice(caret)}`;
    setValue(next);
    setOpen(false);
    requestAnimationFrame(() => ref.current?.focus());
  }

  return (
    <form
      className="grid gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        const body = value.trim();
        if (!body) return;
        const mentioned = people
          .filter((person) => body.includes(`@${person.name}`))
          .sort((a, b) => b.name.length - a.name.length);
        onSubmit(body, mentioned);
        setValue("");
        setOpen(false);
      }}
    >
      <div className="relative">
        <textarea
          ref={ref}
          value={value}
          aria-label="Yorum"
          disabled={disabled}
          placeholder="@ ile birine yaz"
          rows={3}
          onChange={(event) => sync(event.target.value, event.target.selectionStart)}
          onKeyDown={(event) => {
            if (event.key === "Escape") setOpen(false);
          }}
          className="w-full resize-none rounded-xl border bg-card px-3 py-2 text-sm outline-none"
        />
        {open && options.length > 0 ? (
          <ul className="absolute right-2 bottom-2 left-2 z-10 overflow-hidden rounded-xl border bg-card shadow-lg">
            {options.map((person) => (
              <li key={person.id}>
                <button type="button" className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-muted" onMouseDown={(event) => event.preventDefault()} onClick={() => pick(person)}>
                  <Avatar name={person.name} />
                  {person.name}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <button type="submit" disabled={disabled} className="justify-self-start rounded-lg bg-foreground px-3 py-1.5 text-sm text-background disabled:opacity-40">
        Gönder
      </button>
    </form>
  );
}

function CommentBody({ body, people }: { body: string; people: Person[] }) {
  const names = [...people].sort((a, b) => b.name.length - a.name.length);
  const nodes: ReactNode[] = [];
  let rest = body;
  let key = 0;
  while (rest.length > 0) {
    let hit = -1;
    let token = "";
    for (const person of names) {
      const candidate = `@${person.name}`;
      const index = rest.indexOf(candidate);
      if (index >= 0 && (hit < 0 || index < hit)) {
        hit = index;
        token = candidate;
      }
    }
    if (hit < 0) {
      nodes.push(rest);
      break;
    }
    if (hit > 0) nodes.push(rest.slice(0, hit));
    nodes.push(
      <span key={key} className="rounded bg-copper/15 px-1 font-medium text-copper">
        {token}
      </span>,
    );
    key += 1;
    rest = rest.slice(hit + token.length);
  }
  return <p className="whitespace-pre-wrap">{nodes}</p>;
}

function ListMenu({
  x,
  y,
  lists,
  onClose,
  onSort,
  onArchive,
  onLeft,
  onRight,
  onMoveAll,
}: {
  x: number;
  y: number;
  lists: List[];
  onClose: () => void;
  onSort: () => void;
  onArchive: () => void;
  onLeft: () => void;
  onRight: () => void;
  onMoveAll: (listId: string) => void;
}) {
  const [moving, setMoving] = useState(false);
  return (
    <>
      <button type="button" className="fixed inset-0 z-50 cursor-default" aria-label="Menüyü kapat" onClick={onClose} />
      <div className="fixed z-50 w-56 rounded-xl border bg-card p-1 shadow-xl" style={{ left: x, top: y }}>
        <MenuItem onClick={onSort}>Tarihe göre sırala</MenuItem>
        <MenuItem onClick={onLeft}>Sola al</MenuItem>
        <MenuItem onClick={onRight}>Sağa al</MenuItem>
        <MenuItem onClick={() => setMoving((value) => !value)}>Kartları taşı</MenuItem>
        {moving
          ? lists.map((list) => (
              <MenuItem key={list.id} onClick={() => onMoveAll(list.id)}>
                {list.name}
              </MenuItem>
            ))
          : null}
        <MenuItem onClick={onArchive}>Listedeki kartları arşivle</MenuItem>
      </div>
    </>
  );
}

function CardMenu({
  x,
  y,
  card,
  lists,
  onClose,
  onOpen,
  onEdit,
  onMove,
  onCopy,
  onArchive,
  onDate,
  onAdd,
  locked = false,
}: {
  x: number;
  y: number;
  card?: BoardCard;
  lists: List[];
  onClose: () => void;
  onOpen: () => void;
  onEdit: () => void;
  onMove: (listId: string) => void;
  onCopy: () => void;
  onArchive: () => void;
  onDate: () => void;
  onAdd: () => void;
  locked?: boolean;
}) {
  const [moveOpen, setMoveOpen] = useState(false);
  if (!card) return null;
  const left = Math.min(x, typeof window === "undefined" ? x : window.innerWidth - 248);
  const top = Math.min(y, typeof window === "undefined" ? y : window.innerHeight - 320);
  return (
    <>
      <button type="button" className="fixed inset-0 z-50 cursor-default" aria-label="Menüyü kapat" onClick={onClose} />
      <div className="fixed z-50 w-60 rounded-xl border bg-card p-1 shadow-xl" style={{ left, top }}>
        <p className="px-2 py-1 text-[11px] text-muted-foreground">{card.reporterName ? `${card.reporterName} açtı` : "Kayıt"}</p>
        <MenuItem hint="E" icon={<Pencil />} disabled={locked} onClick={onEdit}>Adı düzenle</MenuItem>
        <MenuItem hint="D" icon={<Calendar />} disabled={locked} onClick={onDate}>Tarih</MenuItem>
        <MenuItem hint="C" icon={<Plus />} disabled={locked} onClick={onAdd}>Kart ekle</MenuItem>
        <MenuItem icon={<SquareArrowOutUpRight />} onClick={onOpen}>Kartı aç</MenuItem>
        <MenuItem icon={<FolderInput />} disabled={locked} onClick={() => setMoveOpen((value) => !value)}>Listeye taşı</MenuItem>
        {moveOpen
          ? lists
              .filter((list) => list.id !== card.listId)
              .map((list) => (
                <MenuItem key={list.id} onClick={() => onMove(list.id)}>
                  {list.name}
                </MenuItem>
              ))
          : null}
        <MenuItem icon={<Copy />} disabled={locked} onClick={onCopy}>Çoğalt</MenuItem>
        <MenuItem icon={card.archived ? <ArchiveRestore /> : <Archive />} disabled={locked} onClick={onArchive}>{card.archived ? "Arşivden çıkar" : "Arşivle"}</MenuItem>
      </div>
    </>
  );
}

function MenuItem({ children, hint, icon, disabled, onClick }: { children: ReactNode; hint?: string; icon?: ReactNode; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" disabled={disabled} className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-muted disabled:opacity-40" onClick={onClick}>
      <span className="flex min-w-0 items-center gap-2">
        {icon ? <span className="text-muted-foreground [&_svg]:size-4">{icon}</span> : null}
        <span className="truncate">{children}</span>
      </span>
      {hint ? <span className="text-[11px] text-muted-foreground">{hint}</span> : null}
    </button>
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

function ListName({ id, name, locked, onRename }: { id: string; name: string; locked?: boolean; onRename: (id: string, name: string) => void }) {
  return <ListNameField key={name} id={id} name={name} locked={locked} onRename={onRename} />;
}

function ListNameField({ id, name, locked, onRename }: { id: string; name: string; locked?: boolean; onRename: (id: string, name: string) => void }) {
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
        readOnly={locked}
        onChange={(event) => setValue(event.target.value)}
        onBlur={(event) => {
          if (value.trim() && value.trim() !== name) event.currentTarget.form?.requestSubmit();
        }}
        className="w-full truncate bg-transparent text-sm font-semibold outline-none"
      />
    </form>
  );
}

function Composer({ openToken, locked, onAdd }: { openToken: number; locked?: boolean; onAdd: (title: string) => void }) {
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(openToken);
  const [title, setTitle] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);
  if (openToken !== seen) {
    setSeen(openToken);
    if (openToken > 0) setOpen(true);
  }
  if (!open) {
    return (
      <button type="button" disabled={locked} className="mx-2 mb-2 rounded-lg px-2 py-1.5 text-left text-sm text-muted-foreground hover:bg-card disabled:opacity-40" onClick={() => setOpen(true)}>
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

function ListComposer({ locked, onAdd }: { locked?: boolean; onAdd: (name: string) => void }) {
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
        disabled={locked}
        aria-label="Yeni liste"
        className="h-8 w-full bg-transparent text-sm outline-none"
      />
    </form>
  );
}

function PeopleFilter({
  people,
  checks,
  selected,
  onSelect,
}: {
  people: Person[];
  checks: Check[];
  selected: string;
  onSelect: (id: string) => void;
}) {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const chosen = people.find((person) => person.id === selected);
  const needle = text.trim().toLocaleLowerCase("tr");
  const shown = people.filter((person) => !needle || person.name.toLocaleLowerCase("tr").includes(needle)).slice(0, 8);
  return (
    <div className="relative shrink-0">
      <input
        value={open ? text : chosen?.name ?? ""}
        placeholder="Kişi"
        aria-label="Kişi süzgeci"
        onFocus={() => {
          setOpen(true);
          setText("");
        }}
        onBlur={() => setOpen(false)}
        onChange={(event) => {
          setText(event.target.value);
          setOpen(true);
          if (!event.target.value) onSelect("");
        }}
        className="h-8 w-40 rounded-full border bg-card px-3 text-sm outline-none"
      />
      {open ? (
        <ul className="absolute z-20 mt-1 max-h-64 w-56 overflow-auto rounded-xl border bg-card p-1 shadow-lg">
          {shown.map((person) => {
            const count = checks.filter((item) => item.assigneeId === person.id && !item.done).length;
            return (
              <li key={person.id}>
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-muted"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    onSelect(person.id);
                    setText("");
                    setOpen(false);
                  }}
                >
                  <span className="flex items-center gap-2">
                    <Avatar name={person.name} />
                    {person.name}
                  </span>
                  <span className="tabular-nums text-xs text-muted-foreground">{count}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

function CheckRow({
  item,
  people,
  notes,
  selfId,
  writable = true,
  onToggle,
  onConvert,
  onAssign,
  onNote,
  onDropBefore,
}: {
  item: Check;
  people: Person[];
  notes: CheckNote[];
  selfId: string;
  writable?: boolean;
  onToggle: () => void;
  onConvert: () => void;
  onAssign: (person: Person | null) => void;
  onNote: (body: string) => void;
  onDropBefore: () => void;
}) {
  const [picking, setPicking] = useState(false);
  const [reply, setReply] = useState("");
  return (
    <li
      className="grid gap-1 rounded-lg px-1 py-1"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        onDropBefore();
      }}
    >
      <div className="group/item flex items-start justify-between gap-2">
        <button
          type="button"
          draggable={writable}
          disabled={!writable}
          onDragStart={() => {
            draggingCheck = item.id;
          }}
          onDragEnd={() => {
            draggingCheck = "";
          }}
          className={item.done ? "cursor-grab text-left text-sm text-muted-foreground line-through disabled:cursor-default" : "cursor-grab text-left text-sm disabled:cursor-default"}
          onClick={onToggle}
        >
          {item.done ? "✓" : "○"} {item.body}
        </button>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            aria-label="Sorumlu"
            disabled={!writable}
            className="rounded-full disabled:opacity-40"
            onClick={() => setPicking((value) => !value)}
          >
            {item.assigneeName ? <Avatar name={item.assigneeName} title={item.assigneeName} /> : <span className="text-[11px] text-muted-foreground">Kişi</span>}
          </button>
          <button type="button" disabled={!writable} className="text-[11px] text-muted-foreground opacity-0 group-hover/item:opacity-100 disabled:opacity-40" onClick={onConvert}>
            Karta çevir
          </button>
        </div>
      </div>
      {picking ? (
        <div className="flex flex-wrap gap-1 pl-5">
          <button type="button" className="rounded-full border px-2 py-0.5 text-[11px]" onClick={() => { onAssign(null); setPicking(false); }}>
            Kaldır
          </button>
          {people.map((person) => (
            <button
              key={person.id}
              type="button"
              className={cn("rounded-full border px-2 py-0.5 text-[11px]", person.id === item.assigneeId && "border-foreground")}
              onClick={() => {
                onAssign(person);
                setPicking(false);
              }}
            >
              {person.name}
            </button>
          ))}
        </div>
      ) : null}
      {notes.map((note) => (
        <p key={note.id} className="pl-5 text-xs text-muted-foreground">
          <span className="text-foreground">{note.author}</span> {note.body}
        </p>
      ))}
      {item.assigneeId && item.assigneeId === selfId ? (
        <form
          className="flex gap-2 pl-5"
          onSubmit={(event) => {
            event.preventDefault();
            const body = reply.trim();
            if (!body) return;
            onNote(body);
            setReply("");
          }}
        >
          <input
            value={reply}
            onChange={(event) => setReply(event.target.value)}
            placeholder="Bu maddeye cevap"
            aria-label="Madde cevabı"
            className="h-7 min-w-0 flex-1 rounded-lg border bg-card px-2 text-xs outline-none"
          />
        </form>
      ) : null}
    </li>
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

function Avatar({ name, title, small = false }: { name: string; title?: string; small?: boolean }) {
  return (
    <span
      title={title ?? name}
      className={cn(
        "grid shrink-0 place-items-center rounded-full border border-card bg-pine leading-none text-paper",
        small ? "size-4 text-[8px]" : "size-5 text-[9px]",
      )}
    >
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

function dateSpanLabel(start: string, due: string) {
  if (start && due && start !== due) return `${shortDay(start)}–${shortDay(due)}`;
  if (due) return shortDay(due);
  if (start) return shortDay(start);
  return "";
}

function dateSpanTitle(start: string, due: string, today: string) {
  const bits = [];
  if (start) bits.push(`Başlangıç ${shortDay(start)}`);
  if (due) bits.push(`Bitiş ${shortDay(due)}, ${dueLabel(today, due)}`);
  return bits.join(" · ");
}

function shortDay(iso: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  return `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1] ?? ""}`;
}

const MARK_INK: Record<string, string> = {
  copper: "#c4622d",
  pine: "#1a2421",
  ink: "#1c1917",
  clay: "#a15c12",
  moss: "#2f6d4f",
  gold: "#a16207",
  rose: "#9f1239",
  sky: "#24527a",
};

function MarkText({ text, className }: { text: string; className?: string }) {
  const marks = parseMarks(text);
  return (
    <p className={cn(className, "min-w-0 whitespace-pre-wrap break-words")}>
      {marks.map((mark, index) => {
        if (mark.kind === "bold") return <strong key={index}>{mark.text}</strong>;
        if (mark.kind === "color") return <span key={index} style={{ color: MARK_INK[mark.color] }}>{mark.text}</span>;
        return <span key={index}>{mark.text}</span>;
      })}
    </p>
  );
}

function swatch(color: string) {
  return LABEL_COLOR_CLASS[color as LabelColor] ?? "bg-muted";
}

function chipText(color: string) {
  return color === "gold" ? "text-pine" : "text-white";
}
