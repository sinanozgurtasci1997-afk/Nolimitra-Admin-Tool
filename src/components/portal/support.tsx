"use client";

import { useState } from "react";
import { Plus, Send } from "lucide-react";
import { formatShort } from "@/components/portal/charts";
import { Card, Pill } from "@/components/portal/ui";
import type { SupportTicket } from "@/lib/portal/sample";

const STATUS: Record<SupportTicket["status"], { label: string; tone: "warn" | "info" | "muted" }> = {
  open: { label: "Bekliyor", tone: "warn" },
  answered: { label: "Yanıtlandı", tone: "info" },
  closed: { label: "Kapandı", tone: "muted" },
};

/** Talep listesi ve yeni talep formu. Talepler şimdilik bu sayfada tutulur; veritabanı kurulunca kalıcı olur. */
export function SupportDesk({ initial }: { initial: SupportTicket[] }) {
  const [tickets, setTickets] = useState(initial);
  const [writing, setWriting] = useState(false);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");

  function send() {
    setTickets((ts) => [{ id: `n${ts.length + 1}`, subject: subject.trim(), date: new Date().toISOString().slice(0, 10), status: "open", last: body.trim() }, ...ts]);
    setSubject("");
    setBody("");
    setWriting(false);
  }

  return (
    <div className="grid content-start gap-6">
      {writing ? (
        <Card title="Yeni talep">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (subject.trim() && body.trim()) send();
            }}
            className="grid gap-3"
          >
            <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Konu" aria-label="Konu" className="h-11 rounded-xl border bg-background px-3" />
            <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} placeholder="Ne istediğinizi kısaca yazın" aria-label="Mesaj" className="rounded-xl border bg-background px-3 py-2" />
            <div className="flex gap-2">
              <button type="submit" disabled={!subject.trim() || !body.trim()} className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 font-medium text-primary-foreground disabled:opacity-40">
                <Send className="size-4" aria-hidden="true" /> Gönder
              </button>
              <button type="button" onClick={() => setWriting(false)} className="h-10 rounded-xl px-4 text-muted-foreground hover:bg-muted">
                Vazgeç
              </button>
            </div>
          </form>
        </Card>
      ) : null}
      <Card
        title="Talepleriniz"
        action={
          writing ? null : (
            <button type="button" onClick={() => setWriting(true)} className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3 text-sm font-medium text-primary-foreground">
              <Plus className="size-4" aria-hidden="true" /> Yeni talep
            </button>
          )
        }
      >
        <ul className="divide-y">
          {tickets.map((t) => (
            <li key={t.id} className="flex items-start justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
              <div className="min-w-0">
                <p className="font-medium">{t.subject}</p>
                <p className="mt-0.5 truncate text-muted-foreground">{t.last}</p>
              </div>
              <div className="grid shrink-0 justify-items-end gap-1">
                <Pill tone={STATUS[t.status].tone}>{STATUS[t.status].label}</Pill>
                <span className="text-sm text-muted-foreground tabular-nums">{formatShort(t.date)}</span>
              </div>
            </li>
          ))}
          {!tickets.length ? <li className="py-6 text-center text-muted-foreground">Henüz talep yok.</li> : null}
        </ul>
      </Card>
    </div>
  );
}
