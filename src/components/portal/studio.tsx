"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Check,
  ChevronLeft,
  ChevronRight,
  Film,
  ImageIcon,
  ImagePlus,
  Mic,
  Paperclip,
  Plus,
  Send,
  Sparkles,
  Square,
  TriangleAlert,
  Wand2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Instagram kuralları (Instagram Graph API içerik yayınlama belgesi, Aralık 2026 itibarıyla)
// Carousel: en fazla 10 öğe, görsel ve video karışık olabilir; tüm öğeler ilk öğenin oranına kırpılır.
// Görsel: yalnızca JPEG. GIF desteklenmez, yayından önce MP4 videoya çevrilir.
// Etiket: gönderi başına en fazla 5 hashtag. Açıklama: en fazla 2.200 karakter.

const MAX_SLIDES = 10;
const MAX_HASHTAGS = 5;
const MAX_CAPTION = 2200;

type Format = "post" | "carousel" | "reels" | "story";
type Kind = "image" | "video" | "gif";
type Slide = { id: string; kind: Kind; hue: number; source: "ai" | "upload"; seconds?: number };
type Variant = { id: string; hue: number; kind: Kind };
type Message = { id: number; from: "user" | "ai"; text: string; variants?: Variant[] };

const FORMATS: { key: Format; label: string; hint: string }[] = [
  { key: "post", label: "Gönderi", hint: "Tek görsel ya da video" },
  { key: "carousel", label: "Carousel", hint: `2–${MAX_SLIDES} görsel, video, GIF` },
  { key: "reels", label: "Reels", hint: "9:16 dikey video" },
  { key: "story", label: "Hikâye", hint: "9:16, 24 saat" },
];

const KIND_LABEL: Record<Kind, string> = { image: "Görsel", video: "Video", gif: "GIF" };
const KIND_ICON = { image: ImageIcon, video: Film, gif: Sparkles } as const;

const START: Message[] = [
  { id: 1, from: "user", text: "Yıl sonu SEO kontrol listesi carousel'i hazırlayalım. Kapak: beyaz masa, laptop, sıcak ışık, sade." },
  {
    id: 2,
    from: "ai",
    text: "Marka kitinize göre 4 kapak önerisi hazırladım (4:5, 1080×1350). Beğendiğinizi carousel'e ekleyin; revize isteyebilirsiniz.",
    variants: [
      { id: "a", hue: 35, kind: "image" },
      { id: "b", hue: 20, kind: "image" },
      { id: "c", hue: 210, kind: "image" },
      { id: "d", hue: 55, kind: "image" },
    ],
  },
  { id: 3, from: "user", text: "2. slayt için 5 saniyelik kısa bir video yap: ekranda kontrol listesi işaretleniyor." },
  {
    id: 4,
    from: "ai",
    text: "Video hazır (5 sn, sessiz, 4:5). Açıklama ve 5 etiket önerisini sağ tarafa yazdım.",
    variants: [{ id: "v1", hue: 250, kind: "video" }],
  },
];

const START_SLIDES: Slide[] = [
  { id: "s1", kind: "image", hue: 20, source: "ai" },
  { id: "s2", kind: "video", hue: 250, source: "ai", seconds: 5 },
  { id: "s3", kind: "image", hue: 160, source: "upload" },
  { id: "s4", kind: "gif", hue: 300, source: "upload", seconds: 3 },
];

const CAPTION =
  "2026'yı kapatmadan önce sitenizde kontrol etmeniz gereken 7 SEO maddesi 👇 Kaydedin, ekibinizle paylaşın.\n\n#seo #eticaret #dijitalpazarlama #wordpress #nolimitra";

const QUICK = ["Daha sıcak tonlar", "Logo ekle", "Metni kısalt", "Video yap (5 sn)", "Yeni varyasyon"];

// Tarayıcının konuşma tanıma arayüzü (Chrome, Edge, Safari). Türkçe dikte için tr-TR.
type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};

function recognitionCtor(): (new () => Recognition) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function Thumb({ slide, ratio, className }: { slide: { hue: number; kind: Kind }; ratio: string; className?: string }) {
  const Icon = KIND_ICON[slide.kind];
  return (
    <div
      className={cn("relative overflow-hidden rounded-lg", className)}
      style={{ aspectRatio: ratio.replace(":", " / "), background: `linear-gradient(135deg, oklch(0.8 0.09 ${slide.hue}), oklch(0.56 0.14 ${(slide.hue + 40) % 360}))` }}
    >
      <Icon className="absolute top-1.5 right-1.5 size-3.5 text-white drop-shadow" aria-hidden="true" />
    </div>
  );
}

export function Studio({ brandName = "nolimitra" }: { brandName?: string }) {
  const [format, setFormat] = useState<Format>("carousel");
  const [ratio, setRatio] = useState<"1:1" | "4:5">("4:5");
  const [slides, setSlides] = useState<Slide[]>(START_SLIDES);
  const [current, setCurrent] = useState(0);
  const [messages, setMessages] = useState<Message[]>(START);
  const [draft, setDraft] = useState("");
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState("");
  const [caption, setCaption] = useState(CAPTION);
  const [aiLabel, setAiLabel] = useState(true);
  const [notice, setNotice] = useState("");
  const recRef = useRef<Recognition | null>(null);
  const baseDraft = useRef("");
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  useEffect(() => () => recRef.current?.stop(), []);

  const vertical = format === "reels" || format === "story";
  const shownRatio = vertical ? "9:16" : ratio;
  const limit = format === "carousel" ? MAX_SLIDES : 1;
  const active = slides.slice(0, limit);
  const hashtags = (caption.match(/#[\p{L}\p{N}_]+/gu) ?? []).length;

  const rules: { ok: boolean; warn?: boolean; text: string }[] = [];
  if (format === "carousel") {
    rules.push({ ok: slides.length >= 2 && slides.length <= MAX_SLIDES, text: `${slides.length} / ${MAX_SLIDES} öğe (en az 2)` });
  } else {
    rules.push({ ok: slides.length >= 1, text: slides.length > 1 ? `Bu formatta tek öğe yayınlanır; ilk öğe kullanılacak` : "Tek öğe", warn: slides.length > 1 });
  }
  if (format === "reels") rules.push({ ok: active[0]?.kind !== "image", text: active[0]?.kind === "image" ? "Reels için video gerekli" : "Video, 9:16" });
  if (active.some((s) => s.kind === "gif")) rules.push({ ok: true, warn: true, text: "GIF desteklenmiyor: yayında otomatik MP4 videoya çevrilir" });
  if (format === "carousel" && !vertical) rules.push({ ok: true, text: `Tüm öğeler ${ratio} oranına kırpılır` });
  rules.push({ ok: hashtags <= MAX_HASHTAGS, text: `${hashtags} / ${MAX_HASHTAGS} hashtag` });
  rules.push({ ok: caption.length <= MAX_CAPTION, text: `${caption.length.toLocaleString("tr-TR")} / 2.200 karakter` });
  const ready = rules.every((r) => r.ok);

  function addSlide(s: Omit<Slide, "id">) {
    if (format !== "carousel") {
      setSlides([{ ...s, id: `s${Date.now()}` }]);
      setCurrent(0);
      return;
    }
    if (slides.length >= MAX_SLIDES) {
      setNotice(`Carousel en fazla ${MAX_SLIDES} öğe alır.`);
      return;
    }
    setSlides([...slides, { ...s, id: `s${Date.now()}` }]);
    setCurrent(slides.length);
  }

  function move(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= slides.length) return;
    const next = [...slides];
    [next[i], next[j]] = [next[j], next[i]];
    setSlides(next);
    setCurrent(j);
  }

  function remove(i: number) {
    const next = slides.filter((_, k) => k !== i);
    setSlides(next);
    setCurrent(Math.max(0, Math.min(current, next.length - 1)));
  }

  function send(text = draft.trim()) {
    if (!text) return;
    if (listening) recRef.current?.stop();
    const id = messages.length + 1;
    const hue = (id * 47) % 360;
    const wantsVideo = /video|reels|hareket|animasyon/i.test(text);
    const kind: Kind = wantsVideo ? "video" : "image";
    setMessages([
      ...messages,
      { id, from: "user", text },
      {
        id: id + 1,
        from: "ai",
        text: wantsVideo
          ? "Örnek yanıt: kısa video taslağı hazır. Gerçek üretim Faz 3'te Gemini ile yapılacak."
          : "Örnek yanıt: iki yeni varyasyon hazır. Gerçek üretim Faz 3'te Gemini ile yapılacak.",
        variants: wantsVideo ? [{ id: `v${id}`, hue, kind }] : [{ id: `v${id}a`, hue, kind }, { id: `v${id}b`, hue: (hue + 30) % 360, kind }],
      },
    ]);
    setDraft("");
  }

  function toggleVoice() {
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const Ctor = recognitionCtor();
    if (!Ctor) {
      setVoiceNote("Bu tarayıcı sesle yazdırmayı desteklemiyor. Chrome, Edge ya da Safari'de deneyin.");
      return;
    }
    const rec = new Ctor();
    rec.lang = "tr-TR";
    rec.interimResults = true;
    rec.continuous = true;
    baseDraft.current = draft ? `${draft.trim()} ` : "";
    rec.onresult = (e) => {
      let text = "";
      for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript;
      setDraft(baseDraft.current + text.trim());
    };
    rec.onerror = (e) => {
      setVoiceNote(e.error === "not-allowed" ? "Mikrofon izni verilmedi. Adres çubuğundaki kilitten izin verebilirsiniz." : "Ses alınamadı, tekrar deneyin.");
    };
    rec.onend = () => setListening(false);
    recRef.current = rec;
    setVoiceNote("");
    setListening(true);
    rec.start();
  }

  const shown = active[Math.min(current, active.length - 1)];

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_460px]">
      {/* Sohbet */}
      <section className="flex h-[760px] flex-col overflow-hidden rounded-2xl border bg-card">
        <header className="flex items-center justify-between gap-3 border-b px-5 py-3">
          <p className="inline-flex items-center gap-2 text-sm font-semibold">
            <span className="grid size-7 place-items-center rounded-lg bg-primary/10 text-primary">
              <Sparkles className="size-4" aria-hidden="true" />
            </span>
            Yaratıcı asistan
          </p>
          <p className="text-xs text-muted-foreground">Görsel: Nano Banana · Video: Veo</p>
        </header>

        <ol ref={listRef} className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {messages.map((m) => (
            <li key={m.id} className={cn("flex", m.from === "user" ? "justify-end" : "justify-start")}>
              <div className={cn("max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6", m.from === "user" ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md bg-muted")}>
                <p>{m.text}</p>
                {m.variants ? (
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {m.variants.map((v) => (
                      <div key={v.id} className="group relative">
                        <Thumb slide={v} ratio="4:5" className="rounded-xl" />
                        <button
                          type="button"
                          onClick={() => addSlide({ kind: v.kind, hue: v.hue, source: "ai", seconds: v.kind === "video" ? 5 : undefined })}
                          className="absolute inset-x-1.5 bottom-1.5 inline-flex h-7 items-center justify-center gap-1 rounded-lg bg-white/95 text-[11px] font-semibold text-foreground opacity-0 shadow transition group-hover:opacity-100 focus-visible:opacity-100"
                        >
                          <Plus className="size-3.5" aria-hidden="true" /> {format === "carousel" ? "Carousel'e ekle" : "Kullan"}
                        </button>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            </li>
          ))}
        </ol>

        <div className="border-t p-3">
          <div className="mb-2 flex gap-1.5 overflow-x-auto">
            {QUICK.map((q) => (
              <button key={q} type="button" onClick={() => send(q)} className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full border px-2.5 text-xs text-muted-foreground hover:border-primary hover:text-primary">
                <Wand2 className="size-3" aria-hidden="true" /> {q}
              </button>
            ))}
          </div>
          <form
            className={cn("flex items-end gap-1.5 rounded-2xl border bg-background p-1.5 focus-within:ring-2 focus-within:ring-ring", listening && "border-bad ring-2 ring-bad/30")}
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <button type="button" className="grid size-9 shrink-0 place-items-center rounded-xl text-muted-foreground hover:bg-muted" aria-label="Görsel ya da ürün fotoğrafı ekle" onClick={() => setNotice("Örnek: dosya seçici Faz 3'te açılacak.")}>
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
              placeholder={listening ? "Dinliyorum… konuşun, yazıya dökeyim" : "Ne üretelim? Yazın ya da mikrofona basıp söyleyin"}
              className="min-h-9 flex-1 resize-none bg-transparent px-1.5 py-1.5 text-sm outline-none"
            />
            <button
              type="button"
              onClick={toggleVoice}
              aria-pressed={listening}
              aria-label={listening ? "Dinlemeyi durdur" : "Sesle yazdır"}
              title={listening ? "Dinlemeyi durdur" : "Sesle yazdır"}
              className={cn("relative grid size-9 shrink-0 place-items-center rounded-xl", listening ? "bg-bad text-white" : "text-muted-foreground hover:bg-muted hover:text-foreground")}
            >
              {listening ? <span className="absolute inset-0 animate-ping rounded-xl bg-bad/40" aria-hidden="true" /> : null}
              {listening ? <Square className="relative size-3.5 fill-current" /> : <Mic className="size-4" />}
            </button>
            <button type="submit" disabled={!draft.trim()} className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40" aria-label="Gönder">
              <Send className="size-4" />
            </button>
          </form>
          <p role="status" className="mt-1.5 min-h-4 px-1 text-[11px] text-muted-foreground">
            {listening ? "Dinleniyor (Türkçe). Bitince kare tuşuna basın." : voiceNote || "Enter gönderir, Shift+Enter yeni satır."}
          </p>
        </div>
      </section>

      {/* Gönderi düzenleyici */}
      <aside className="grid content-start gap-4 rounded-2xl border bg-card p-5">
        <div className="grid grid-cols-4 gap-1 rounded-xl bg-muted p-1" role="radiogroup" aria-label="Format">
          {FORMATS.map((f) => (
            <button
              key={f.key}
              type="button"
              role="radio"
              aria-checked={format === f.key}
              title={f.hint}
              onClick={() => {
                setFormat(f.key);
                setCurrent(0);
              }}
              className={cn("rounded-lg py-1.5 text-sm font-medium", format === f.key ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Telefon önizlemesi */}
        <div className="mx-auto w-full max-w-[250px] overflow-hidden rounded-[28px] border-[6px] border-foreground/90 bg-card shadow-lg">
          <div className="flex items-center gap-2 px-3 py-2">
            <span className="grid size-6 place-items-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">{brandName.slice(0, 1).toUpperCase()}</span>
            <span className="text-xs font-semibold">{brandName.toLowerCase()}</span>
            {aiLabel ? <span className="ml-auto text-[10px] text-muted-foreground">AI bilgisi</span> : null}
          </div>
          <div className="relative">
            {shown ? (
              <Thumb slide={shown} ratio={shownRatio} className="rounded-none" />
            ) : (
              <div className="grid place-items-center bg-muted text-xs text-muted-foreground" style={{ aspectRatio: shownRatio.replace(":", " / ") }}>
                Öğe ekleyin
              </div>
            )}
            {shown && shown.kind !== "image" ? (
              <span className="absolute bottom-2 left-2 rounded bg-black/50 px-1.5 py-0.5 text-[10px] text-white">
                {shown.kind === "gif" ? "GIF → MP4" : "Video"} · {shown.seconds ?? 5} sn
              </span>
            ) : null}
            {active.length > 1 ? (
              <>
                <span className="absolute right-2 bottom-2 rounded-full bg-black/50 px-2 py-0.5 text-[10px] text-white tabular-nums">
                  {current + 1}/{active.length}
                </span>
                <button type="button" onClick={() => setCurrent(Math.max(0, current - 1))} disabled={current === 0} className="absolute top-1/2 left-1.5 grid size-7 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow disabled:opacity-0" aria-label="Önceki öğe">
                  <ChevronLeft className="size-4" />
                </button>
                <button type="button" onClick={() => setCurrent(Math.min(active.length - 1, current + 1))} disabled={current >= active.length - 1} className="absolute top-1/2 right-1.5 grid size-7 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow disabled:opacity-0" aria-label="Sonraki öğe">
                  <ChevronRight className="size-4" />
                </button>
              </>
            ) : null}
          </div>
          {active.length > 1 ? (
            <div className="flex justify-center gap-1 py-2">
              {active.map((s, i) => (
                <span key={s.id} className={cn("size-1.5 rounded-full", i === current ? "bg-primary" : "bg-border")} />
              ))}
            </div>
          ) : null}
          <p className="line-clamp-2 px-3 pb-3 text-[11px] leading-4">
            <span className="font-semibold">{brandName.toLowerCase()}</span> {caption}
          </p>
        </div>

        {/* Öğe şeridi */}
        <div className="grid gap-2">
          <div className="flex items-baseline justify-between">
            <p className="text-xs font-semibold text-muted-foreground">
              {format === "carousel" ? `Öğeler (${slides.length}/${MAX_SLIDES})` : "Öğe"}
            </p>
            {!vertical ? (
              <div className="flex gap-1 text-xs" role="radiogroup" aria-label="Oran">
                {(["1:1", "4:5"] as const).map((r) => (
                  <button key={r} type="button" role="radio" aria-checked={ratio === r} onClick={() => setRatio(r)} className={cn("rounded-md px-2 py-0.5", ratio === r ? "bg-primary/10 font-semibold text-primary" : "text-muted-foreground hover:bg-muted")}>
                    {r}
                  </button>
                ))}
              </div>
            ) : (
              <span className="text-xs text-muted-foreground">9:16</span>
            )}
          </div>
          <ol className="flex gap-2 overflow-x-auto pb-1">
            {slides.map((s, i) => (
              <li key={s.id} className={cn("group relative w-[72px] shrink-0", i >= limit && "opacity-35")}>
                <button type="button" onClick={() => setCurrent(Math.min(i, limit - 1))} className={cn("block w-full rounded-lg ring-offset-1", i === current && "ring-2 ring-primary")} aria-label={`${i + 1}. öğe: ${KIND_LABEL[s.kind]}`}>
                  <Thumb slide={s} ratio={shownRatio === "9:16" ? "4:5" : shownRatio} />
                </button>
                <span className="mt-1 block text-center text-[10px] text-muted-foreground">
                  {i + 1} · {KIND_LABEL[s.kind]}
                  {s.source === "ai" ? " · AI" : ""}
                </span>
                <div className="absolute -top-1.5 -right-1.5 hidden gap-0.5 group-focus-within:flex group-hover:flex">
                  <button type="button" onClick={() => remove(i)} className="grid size-5 place-items-center rounded-full bg-foreground text-background" aria-label={`${i + 1}. öğeyi kaldır`}>
                    <X className="size-3" />
                  </button>
                </div>
                {format === "carousel" ? (
                  <div className="absolute inset-x-0 top-[38%] hidden justify-between px-0.5 group-focus-within:flex group-hover:flex">
                    <button type="button" onClick={() => move(i, -1)} className="grid size-5 place-items-center rounded-full bg-white/90 shadow" aria-label="Sola taşı">
                      <ArrowLeft className="size-3" />
                    </button>
                    <button type="button" onClick={() => move(i, 1)} className="grid size-5 place-items-center rounded-full bg-white/90 shadow" aria-label="Sağa taşı">
                      <ArrowRight className="size-3" />
                    </button>
                  </div>
                ) : null}
              </li>
            ))}
            {format !== "carousel" || slides.length < MAX_SLIDES ? (
              <li className="grid w-[72px] shrink-0 gap-1">
                <button type="button" onClick={() => addSlide({ kind: "image", hue: (slides.length * 61) % 360, source: "upload" })} className="grid aspect-[4/5] place-items-center rounded-lg border border-dashed text-muted-foreground hover:border-primary hover:text-primary" aria-label="Dosya yükle: görsel, video ya da GIF">
                  <ImagePlus className="size-5" />
                </button>
                <span className="text-center text-[10px] text-muted-foreground">Yükle</span>
              </li>
            ) : null}
          </ol>
          <p className="text-[11px] text-muted-foreground">Görsel, video ve GIF karışık olabilir. Sırayı değiştirmek için öğenin üzerine gelip oklara basın.</p>
        </div>

        {/* Kurallar */}
        <ul className="grid gap-1.5 rounded-xl bg-muted/60 p-3">
          {rules.map((r) => (
            <li key={r.text} className="flex items-start gap-2 text-xs">
              {r.ok && !r.warn ? (
                <Check className="mt-px size-3.5 shrink-0 text-good" aria-label="uygun" />
              ) : (
                <TriangleAlert className={cn("mt-px size-3.5 shrink-0", r.ok ? "text-warn-ink" : "text-bad")} aria-label={r.ok ? "uyarı" : "uygun değil"} />
              )}
              <span className={cn(!r.ok && "font-medium text-bad")}>{r.text}</span>
            </li>
          ))}
        </ul>

        <label className="grid gap-1.5 text-sm">
          <span className="flex justify-between text-xs text-muted-foreground">
            <span>Açıklama ve etiketler</span>
            <span className="tabular-nums">{hashtags}/{MAX_HASHTAGS} #</span>
          </span>
          <textarea value={caption} onChange={(e) => setCaption(e.target.value)} rows={5} className="rounded-xl border bg-background px-3 py-2 text-sm leading-6 outline-none focus-visible:ring-2 focus-visible:ring-ring" />
        </label>
        <div className="grid gap-3">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={aiLabel} onChange={(e) => setAiLabel(e.target.checked)} className="size-4 accent-[var(--primary)]" />
            “AI ile oluşturuldu” etiketi
          </label>
          <label className="grid gap-1 text-sm">
            <span className="text-xs text-muted-foreground">Yayın zamanı</span>
            <input type="datetime-local" defaultValue="2026-12-12T19:00" className="h-9 w-full rounded-xl border bg-background px-3 text-sm" />
          </label>
        </div>
        <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
          <button
            type="button"
            disabled={!ready}
            onClick={() => setNotice("Örnek: Faz 3'te gönderi seçtiğiniz saatte Instagram'a gönderilecek.")}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-40"
          >
            <CalendarClock className="size-4" aria-hidden="true" /> Onayla ve planla
          </button>
          <button
            type="button"
            disabled={!ready}
            onClick={() => setNotice("Örnek: Faz 3'te gönderi hemen Instagram'a gönderilecek.")}
            className="inline-flex h-10 items-center justify-center rounded-xl border px-4 text-sm font-medium hover:bg-muted disabled:opacity-40"
          >
            Şimdi yayınla
          </button>
        </div>
        <p role="status" className="min-h-4 text-xs text-muted-foreground">
          {notice}
        </p>
      </aside>
    </div>
  );
}
