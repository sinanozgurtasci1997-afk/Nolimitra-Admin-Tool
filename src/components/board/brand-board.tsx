"use client";

import { useState } from "react";
import { CheckSquare, Eye, EyeOff, MessageCircleQuestion, Send } from "lucide-react";
import { Modal } from "@/components/portal/detail";
import { BOARD_COLUMNS, type BoardCard } from "@/lib/portal/board";
import { cn } from "@/lib/utils";

const SERVICE_TONE: Record<BoardCard["service"], string> = {
  SEO: "bg-emerald-500/10 text-emerald-700",
  Sosyal: "bg-pink-500/10 text-pink-600",
  Reklam: "bg-violet-500/10 text-violet-600",
  Genel: "bg-muted text-muted-foreground",
};
const COLUMN_DOT: Record<string, string> = { yapilacak: "bg-muted-foreground/40", yapiliyor: "bg-primary", musteride: "bg-warn", tamam: "bg-good" };

function initials(name: string) {
  return name.split(" ").map((p) => p[0]).join("").slice(0, 2);
}

/** Marka panosu. Admin her kartı müşteriye açıp kapatır ve soru sorar; müşteri yalnızca açık kartları ve sorularını görür. */
export function BrandBoard({ initial, mode, brandName }: { initial: BoardCard[]; mode: "admin" | "client"; brandName: string }) {
  const [cards, setCards] = useState(initial);
  const [open, setOpen] = useState<string | null>(null);
  const [filter, setFilter] = useState<BoardCard["service"] | "Tümü">("Tümü");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [sent, setSent] = useState<Record<string, boolean>>({});
  const [note, setNote] = useState("");

  const admin = mode === "admin";
  const visible = cards.filter((c) => (admin || c.clientVisible) && (filter === "Tümü" || c.service === filter));
  const questions = cards.filter((c) => c.clientVisible && c.question && !sent[c.id]);
  const card = cards.find((c) => c.id === open);
  const services = (["Tümü", "SEO", "Sosyal", "Reklam", "Genel"] as const).filter((s) => s === "Tümü" || cards.some((c) => c.service === s && (admin || c.clientVisible)));

  const patch = (id: string, p: Partial<BoardCard>) => setCards((cs) => cs.map((c) => (c.id === id ? { ...c, ...p } : c)));

  return (
    <div className="grid gap-5">
      {!admin && questions.length ? (
        <section className="rounded-2xl border border-warn/40 bg-warn/10 p-5">
          <h2 className="flex items-center gap-2 font-semibold">
            <MessageCircleQuestion className="size-5 text-warn-ink" /> Sizden yanıt bekleyen {questions.length} soru
          </h2>
          <ul className="mt-3 grid gap-3">
            {questions.map((c) => (
              <li key={c.id} className="grid gap-2 rounded-xl bg-card p-4">
                <p className="text-sm text-muted-foreground">
                  {c.question!.from} · {c.title}
                </p>
                <p className="font-medium">{c.question!.text}</p>
                <div className="flex gap-2">
                  <input
                    value={answers[c.id] ?? ""}
                    onChange={(e) => setAnswers((a) => ({ ...a, [c.id]: e.target.value }))}
                    placeholder="Yanıtınızı yazın"
                    className="h-10 flex-1 rounded-lg border bg-background px-3 text-sm"
                  />
                  <button
                    type="button"
                    disabled={!answers[c.id]?.trim()}
                    onClick={() => {
                      setSent((s) => ({ ...s, [c.id]: true }));
                      patch(c.id, { updates: [{ who: brandName, at: "şimdi", text: answers[c.id] }, ...c.updates] });
                    }}
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-40"
                  >
                    <Send className="size-4" /> Gönder
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1 rounded-xl border bg-card p-1">
          {services.map((s) => (
            <button key={s} type="button" onClick={() => setFilter(s)} className={cn("rounded-lg px-3 py-1.5 text-sm", filter === s ? "bg-primary/10 font-semibold text-primary" : "text-muted-foreground hover:bg-muted")}>
              {s}
            </button>
          ))}
        </div>
        {admin ? (
          <p className="ml-auto flex items-center gap-1.5 text-sm text-muted-foreground">
            <Eye className="size-4" /> Müşteri {cards.filter((c) => c.clientVisible).length} / {cards.length} kartı görüyor
          </p>
        ) : null}
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {BOARD_COLUMNS.map((col) => {
          const list = visible.filter((c) => c.column === col.key);
          return (
            <section key={col.key} className="flex flex-col gap-2.5 rounded-2xl bg-muted/60 p-3">
              <h3 className="flex items-center gap-2 px-1 text-sm font-semibold">
                <span className={cn("size-2.5 rounded-full", COLUMN_DOT[col.key])} />
                {admin ? col.label : col.client}
                <span className="ml-auto text-muted-foreground tabular-nums">{list.length}</span>
              </h3>
              {list.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setOpen(c.id)}
                  className={cn("grid gap-2.5 rounded-xl border bg-card p-3.5 text-left shadow-xs transition hover:border-primary/40 hover:shadow-sm", admin && !c.clientVisible && "border-dashed bg-card/60")}
                >
                  <span className="flex items-center gap-1.5">
                    <span className={cn("rounded-md px-1.5 py-0.5 text-xs font-semibold", SERVICE_TONE[c.service])}>{c.service}</span>
                    {c.question && !sent[c.id] ? <MessageCircleQuestion className="size-4 text-warn-ink" aria-label="soru var" /> : null}
                    {admin ? (
                      c.clientVisible ? <Eye className="ml-auto size-4 text-primary" aria-label="müşteri görüyor" /> : <EyeOff className="ml-auto size-4 text-muted-foreground" aria-label="müşteriden gizli" />
                    ) : null}
                  </span>
                  <span className="font-medium leading-snug">{c.title}</span>
                  <span className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="grid size-6 place-items-center rounded-full bg-primary/10 text-[10px] font-bold text-primary" title={c.assignee}>{initials(c.assignee)}</span>
                    {c.checklist ? (
                      <span className="inline-flex items-center gap-1">
                        <CheckSquare className="size-3.5" /> {c.checklist[0]}/{c.checklist[1]}
                      </span>
                    ) : null}
                    {c.due ? <span className="ml-auto">{c.due}</span> : null}
                  </span>
                </button>
              ))}
              {!list.length ? <p className="px-1 py-3 text-center text-sm text-muted-foreground">Boş</p> : null}
            </section>
          );
        })}
      </div>

      {card ? (
        <Modal open onClose={() => setOpen(null)} title={card.title} subtitle={`${card.service} · ${card.assignee}${card.due ? ` · ${card.due}` : ""}`} size="drawer">
          <div className="grid gap-5 p-6">
            {admin ? (
              <label className="flex items-center justify-between gap-3 rounded-xl border p-4">
                <span>
                  <span className="block font-medium">Müşteri bu kartı görsün</span>
                  <span className="block text-sm text-muted-foreground">Açıkken kart ve güncellemeler müşteri portalında görünür.</span>
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={card.clientVisible}
                  onClick={() => patch(card.id, { clientVisible: !card.clientVisible })}
                  className={cn("h-6 w-11 shrink-0 rounded-full p-0.5 transition", card.clientVisible ? "bg-primary" : "bg-muted-foreground/30")}
                >
                  <span className={cn("block size-5 rounded-full bg-white shadow transition", card.clientVisible && "translate-x-5")} />
                </button>
              </label>
            ) : null}
            {card.question && !sent[card.id] ? (
              <div className="rounded-xl border border-warn/40 bg-warn/10 p-4">
                <p className="text-sm font-semibold text-warn-ink">{admin ? "Müşteriye sorulan" : "Size sorulan"}</p>
                <p className="mt-1">{card.question.text}</p>
                <p className="mt-1 text-sm text-muted-foreground">{card.question.from} · {card.question.at}</p>
              </div>
            ) : null}
            <section className="grid gap-3">
              <h3 className="font-semibold">Güncellemeler</h3>
              {card.updates.length ? (
                <ol className="grid gap-3 border-l-2 pl-4">
                  {card.updates.map((u, i) => (
                    <li key={i}>
                      <p className="text-sm text-muted-foreground">{u.who} · {u.at}</p>
                      <p>{u.text}</p>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-muted-foreground">Henüz güncelleme yok.</p>
              )}
            </section>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!note.trim()) return;
                patch(card.id, admin && note.trim().endsWith("?") ? { question: { text: note, from: "Siz", at: "şimdi" } } : { updates: [{ who: admin ? "Siz" : brandName, at: "şimdi", text: note }, ...card.updates] });
                setNote("");
              }}
              className="grid gap-2"
            >
              <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder={admin ? "Güncelleme yaz ya da müşteriye soru sor (soru işaretiyle biterse soru olarak gider)" : "Yorum ya da soru yazın"} className="rounded-xl border bg-background px-3 py-2 text-sm" />
              <button type="submit" disabled={!note.trim()} className="h-10 w-fit rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-40">
                Gönder
              </button>
            </form>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
