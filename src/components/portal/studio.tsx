"use client";

import { useState } from "react";
import { CalendarClock, Paperclip, Send, Sparkles } from "lucide-react";
import { MediaTile } from "@/components/portal/media";
import { cn } from "@/lib/utils";

type Variant = { id: string; hue: number };
type Message = { id: number; from: "user" | "ai"; text: string; variants?: Variant[] };

const START: Message[] = [
  { id: 1, from: "user", text: "Yıl sonu kontrol listesi carousel'imiz için kapak görseli üret. Beyaz masa, laptop, sıcak ışık, sade." },
  {
    id: 2,
    from: "ai",
    text: "Marka kitinize göre 4 öneri hazırladım (Nano Banana 2, 1080×1350). Birini seçip revize isteyebilirsiniz.",
    variants: [
      { id: "a", hue: 35 },
      { id: "b", hue: 20 },
      { id: "c", hue: 210 },
      { id: "d", hue: 55 },
    ],
  },
  { id: 3, from: "user", text: "2. görsel güzel ama biraz daha sıcak olsun, masaya bir kahve fincanı ekle." },
  {
    id: 4,
    from: "ai",
    text: "Revize edildi. Açıklama ve etiket önerisini sağ tarafa ekledim.",
    variants: [
      { id: "b2", hue: 12 },
      { id: "b3", hue: 28 },
    ],
  },
];

const CAPTION =
  "2026'yı kapatmadan önce sitenizde kontrol etmeniz gereken 7 SEO maddesi 👇 Kaydedin, ekibinizle paylaşın.\n\n#seo #eticaret #dijitalpazarlama #nolimitra";

export function Studio() {
  const [messages, setMessages] = useState<Message[]>(START);
  const [draft, setDraft] = useState("");
  const [picked, setPicked] = useState<Variant>({ id: "b2", hue: 12 });
  const [caption, setCaption] = useState(CAPTION);
  const [aiLabel, setAiLabel] = useState(true);
  const [notice, setNotice] = useState("");

  function send() {
    const text = draft.trim();
    if (!text) return;
    const next = messages.length + 1;
    const hue = (picked.hue + 25 * next) % 360;
    setMessages([
      ...messages,
      { id: next, from: "user", text },
      { id: next + 1, from: "ai", text: "Örnek yanıt: Faz 3'te bu istek Gemini'ye gider. Şimdilik iki yeni varyasyon gösteriyorum.", variants: [{ id: `v${next}a`, hue }, { id: `v${next}b`, hue: (hue + 30) % 360 }] },
    ]);
    setDraft("");
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
      <section className="flex min-h-[640px] flex-col rounded-2xl border bg-card">
        <header className="flex items-center justify-between border-b px-5 py-3">
          <p className="inline-flex items-center gap-2 text-sm font-semibold">
            <Sparkles className="size-4 text-primary" aria-hidden="true" /> Stüdyo
          </p>
          <p className="text-xs text-muted-foreground">Görsel: Nano Banana 2 · Video: Gemini Omni Flash</p>
        </header>
        <ol className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {messages.map((m) => (
            <li key={m.id} className={cn("flex", m.from === "user" ? "justify-end" : "justify-start")}>
              <div className={cn("max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6", m.from === "user" ? "bg-primary text-primary-foreground" : "bg-muted")}>
                <p>{m.text}</p>
                {m.variants ? (
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {m.variants.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setPicked(v)}
                        className={cn("rounded-xl ring-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-ring", picked.id === v.id && "ring-2 ring-primary")}
                        aria-pressed={picked.id === v.id}
                        aria-label={`Varyasyon ${v.id} seç`}
                      >
                        <MediaTile hue={v.hue} type="image" ai />
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
        <form
          className="flex items-end gap-2 border-t p-3"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <button type="button" className="grid size-10 shrink-0 place-items-center rounded-xl text-muted-foreground hover:bg-muted" aria-label="Görsel ya da ürün ekle">
            <Paperclip className="size-4" />
          </button>
          <label className="sr-only" htmlFor="studio-input">İstek</label>
          <textarea
            id="studio-input"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            rows={2}
            placeholder="Örn. bu görseli 5 saniyelik reels yap, sonunda logo çıksın"
            className="min-h-10 flex-1 resize-none rounded-xl border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <button type="submit" className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground hover:bg-primary/90" aria-label="Gönder">
            <Send className="size-4" />
          </button>
        </form>
      </section>

      <aside className="grid content-start gap-4 rounded-2xl border bg-card p-5">
        <p className="text-sm font-semibold">Post önizlemesi</p>
        <MediaTile hue={picked.hue} type="carousel" ai={aiLabel} />
        <label className="grid gap-1.5 text-sm">
          <span className="text-xs text-muted-foreground">Açıklama ve etiketler</span>
          <textarea value={caption} onChange={(e) => setCaption(e.target.value)} rows={6} className="rounded-xl border bg-background px-3 py-2 text-sm leading-6 outline-none focus-visible:ring-2 focus-visible:ring-ring" />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={aiLabel} onChange={(e) => setAiLabel(e.target.checked)} className="size-4 accent-[var(--primary)]" />
          “AI ile oluşturuldu” etiketi
        </label>
        <label className="grid gap-1.5 text-sm">
          <span className="text-xs text-muted-foreground">Yayın zamanı</span>
          <input type="datetime-local" defaultValue="2026-12-12T19:00" className="h-10 rounded-xl border bg-background px-3 text-sm" />
        </label>
        <div className="grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setNotice("Örnek: Faz 3'te post seçtiğiniz saatte Instagram'a gönderilecek.")}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            <CalendarClock className="size-4" aria-hidden="true" /> Onayla ve planla
          </button>
          <button
            type="button"
            onClick={() => setNotice("Örnek: Faz 3'te post hemen Instagram'a gönderilecek.")}
            className="inline-flex h-10 items-center justify-center rounded-xl border text-sm font-medium hover:bg-muted"
          >
            Şimdi yayınla
          </button>
        </div>
        <p role="status" className="min-h-5 text-xs text-muted-foreground">{notice}</p>
      </aside>
    </div>
  );
}
