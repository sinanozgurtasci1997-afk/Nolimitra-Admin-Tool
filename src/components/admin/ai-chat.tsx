"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Sparkles, Wand2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type AiAction = { label: string; run: () => void };
export type AiReply = { text: string; actions?: AiAction[] };
type Msg = { from: "ai" | "me"; text: string; actions?: AiAction[]; done?: boolean };

/** Bağlama özel AI sohbeti. Faz 0'da yanıtlar örnek; Faz 1'de Claude API ve hesap verisiyle çalışır. */
export function AiChat({
  intro,
  quick,
  answer,
  className,
  placeholder = "Soru sor ya da değişiklik iste",
}: {
  intro: AiReply;
  quick: string[];
  answer: (q: string) => AiReply;
  className?: string;
  placeholder?: string;
}) {
  const [msgs, setMsgs] = useState<Msg[]>([{ from: "ai", ...intro }]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [msgs, busy]);

  const send = (q: string) => {
    if (!q.trim() || busy) return;
    setMsgs((m) => [...m, { from: "me", text: q }]);
    setText("");
    setBusy(true);
    setTimeout(() => {
      setMsgs((m) => [...m, { from: "ai", ...answer(q) }]);
      setBusy(false);
    }, 650);
  };

  return (
    <div className={cn("flex min-h-0 flex-col", className)}>
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {msgs.map((m, i) =>
          m.from === "ai" ? (
            <div key={i} className="flex gap-2">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                <Sparkles className="size-3.5" />
              </span>
              <div className="grid min-w-0 gap-2">
                <p className="text-sm leading-6 whitespace-pre-line">{m.text}</p>
                {m.actions?.length ? (
                  <div className="flex flex-wrap gap-1.5">
                    {m.actions.map((a) => (
                      <button
                        key={a.label}
                        type="button"
                        disabled={m.done}
                        onClick={() => {
                          a.run();
                          setMsgs((all) => all.map((x, j) => (j === i ? { ...x, done: true } : x)));
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-primary/30 bg-primary/5 px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary/10 disabled:border-good/30 disabled:bg-good/10 disabled:text-good"
                      >
                        <Wand2 className="size-3" /> {m.done ? "Forma işlendi" : a.label}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          ) : (
            <p key={i} className="ml-8 w-fit max-w-[90%] justify-self-end rounded-2xl rounded-tr-sm bg-primary px-3 py-2 text-sm text-primary-foreground [margin-left:auto]">
              {m.text}
            </p>
          ),
        )}
        {busy ? <p className="ml-9 text-xs text-muted-foreground">AI yazıyor…</p> : null}
        <div ref={end} />
      </div>
      <div className="border-t p-3">
        <div className="mb-2 flex flex-wrap gap-1.5">
          {quick.map((q) => (
            <button key={q} type="button" onClick={() => send(q)} className="rounded-full border bg-card px-2.5 py-1 text-xs hover:bg-muted">
              {q}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(text);
          }}
          className="flex items-center gap-2 rounded-xl border bg-background px-3"
        >
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} className="h-10 flex-1 bg-transparent text-sm outline-none" />
          <button type="submit" aria-label="Gönder" className="grid size-7 place-items-center rounded-full bg-primary text-primary-foreground disabled:opacity-40" disabled={!text.trim()}>
            <ArrowUp className="size-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
