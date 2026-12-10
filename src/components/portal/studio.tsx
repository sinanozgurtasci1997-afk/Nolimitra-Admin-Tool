"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Film,
  Globe,
  Heart,
  ImageIcon,
  ImagePlus,
  MessageCircle,
  Mic,
  MoreHorizontal,
  Paperclip,
  Plus,
  Send,
  Share2,
  Sparkles,
  Square,
  ThumbsUp,
  TriangleAlert,
  Wand2,
  X,
} from "lucide-react";
import { PlatformMark } from "@/components/portal/media";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Platform kuralları (Meta geliştirici belgeleri, Aralık 2026 itibarıyla)
// Instagram: carousel en fazla 10 öğe, görsel ve video karışık olabilir, tüm öğeler ilk öğenin oranına kırpılır;
//   görsel yalnızca JPEG, GIF desteklenmez (MP4'e çevrilir); gönderi başına en fazla 5 hashtag; açıklama 2.200 karakter.
// Facebook Sayfası: aynı gönderide görsel ve video karışamaz (çoklu fotoğraf ya da tek video);
//   hikâyede metin gösterilmez ve video en fazla 60 sn; Reels günde en fazla 30.

const MAX_SLIDES = 10;
const MAX_HASHTAGS = 5;
const MAX_CAPTION = 2200;

type Platform = "instagram" | "facebook";
type Format = "post" | "carousel" | "reels" | "story";
type Kind = "image" | "video" | "gif";
type Slide = { id: string; kind: Kind; hue: number; source: "ai" | "upload"; seconds?: number };
type Variant = { id: string; hue: number; kind: Kind };
type Message = { id: number; from: "user" | "ai"; text: string; variants?: Variant[] };
type Rule = { ok: boolean; warn?: boolean; text: string; platform?: Platform };

const FORMATS: { key: Format; label: string; hint: string }[] = [
  { key: "post", label: "Gönderi", hint: "Tek görsel ya da video" },
  { key: "carousel", label: "Çoklu", hint: `2–${MAX_SLIDES} görsel, video, GIF` },
  { key: "reels", label: "Reels", hint: "9:16 dikey video" },
  { key: "story", label: "Hikâye", hint: "9:16, 24 saat" },
];

const PLATFORM_LABEL: Record<Platform, string> = { instagram: "Instagram", facebook: "Facebook" };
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

function PostPreview({
  platform,
  brandName,
  slides,
  ratio,
  index,
  setIndex,
  caption,
  aiLabel,
  format,
}: {
  platform: Platform;
  brandName: string;
  slides: Slide[];
  ratio: string;
  index: number;
  setIndex: (i: number) => void;
  caption: string;
  aiLabel: boolean;
  format: Format;
}) {
  const shown = slides[Math.min(index, slides.length - 1)];
  const handle = brandName.toLowerCase();
  const vertical = format === "reels" || format === "story";
  const media = (
    <div className="relative bg-black/5">
      {shown ? (
        <Thumb slide={shown} ratio={ratio} className="rounded-none" />
      ) : (
        <div className="grid place-items-center text-xs text-muted-foreground" style={{ aspectRatio: ratio.replace(":", " / ") }}>
          Öğe ekleyin
        </div>
      )}
      {shown && shown.kind !== "image" ? (
        <span className="absolute bottom-2 left-2 rounded bg-black/55 px-1.5 py-0.5 text-[10px] text-white">
          {shown.kind === "gif" ? "GIF → MP4" : "Video"} · {shown.seconds ?? 5} sn
        </span>
      ) : null}
      {slides.length > 1 ? (
        <>
          <span className="absolute top-2 left-2 rounded-full bg-black/55 px-2 py-0.5 text-[10px] text-white tabular-nums">
            {index + 1}/{slides.length}
          </span>
          <button type="button" onClick={() => setIndex(Math.max(0, index - 1))} disabled={index === 0} className="absolute top-1/2 left-2 grid size-7 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow disabled:opacity-0" aria-label="Önceki öğe">
            <ChevronLeft className="size-4" />
          </button>
          <button type="button" onClick={() => setIndex(Math.min(slides.length - 1, index + 1))} disabled={index >= slides.length - 1} className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow disabled:opacity-0" aria-label="Sonraki öğe">
            <ChevronRight className="size-4" />
          </button>
        </>
      ) : null}
      {vertical ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-3 pt-10 text-white">
          <p className="text-xs font-semibold">{handle}</p>
          {format === "story" && platform === "facebook" ? null : <p className="mt-0.5 line-clamp-2 text-[11px] leading-4 opacity-90">{caption}</p>}
        </div>
      ) : null}
    </div>
  );

  if (platform === "facebook") {
    return (
      <article className="overflow-hidden rounded-xl border bg-card text-[13px] shadow-sm">
        <header className="flex items-center gap-2 px-3 py-2.5">
          <span className="grid size-8 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{brandName.slice(0, 1).toUpperCase()}</span>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate font-semibold">{brandName}</p>
            <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
              Planlandı · <Globe className="size-3" aria-hidden="true" />
              {aiLabel ? " · AI bilgisi" : ""}
            </p>
          </div>
          <MoreHorizontal className="size-4 text-muted-foreground" aria-hidden="true" />
        </header>
        {vertical ? null : <p className="line-clamp-3 px-3 pb-2 leading-5 whitespace-pre-line">{caption}</p>}
        {media}
        <footer className="grid grid-cols-3 border-t text-[12px] text-muted-foreground">
          {[
            [ThumbsUp, "Beğen"],
            [MessageCircle, "Yorum yap"],
            [Share2, "Paylaş"],
          ].map(([Icon, label]) => {
            const I = Icon as typeof ThumbsUp;
            return (
              <span key={label as string} className="flex items-center justify-center gap-1.5 py-2">
                <I className="size-4" aria-hidden="true" /> {label as string}
              </span>
            );
          })}
        </footer>
      </article>
    );
  }

  return (
    <article className="overflow-hidden rounded-xl border bg-card text-[13px] shadow-sm">
      {vertical ? null : (
        <header className="flex items-center gap-2 px-3 py-2">
          <span className="rounded-full bg-[linear-gradient(135deg,#f58529,#dd2a7b_50%,#8134af)] p-[2px]">
            <span className="grid size-7 place-items-center rounded-full border-2 border-card bg-primary text-[10px] font-bold text-primary-foreground">{brandName.slice(0, 1).toUpperCase()}</span>
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-xs font-semibold">{handle}</p>
            {aiLabel ? <p className="text-[10px] text-muted-foreground">AI bilgisi</p> : null}
          </div>
          <MoreHorizontal className="size-4 text-muted-foreground" aria-hidden="true" />
        </header>
      )}
      {media}
      {vertical ? null : (
        <>
          <div className="flex items-center gap-3 px-3 pt-2.5">
            <Heart className="size-5" aria-hidden="true" />
            <MessageCircle className="size-5" aria-hidden="true" />
            <Send className="size-5" aria-hidden="true" />
            {slides.length > 1 ? (
              <span className="mx-auto flex gap-1">
                {slides.map((s, i) => (
                  <span key={s.id} className={cn("size-1.5 rounded-full", i === index ? "bg-primary" : "bg-border")} />
                ))}
              </span>
            ) : (
              <span className="flex-1" />
            )}
            <Bookmark className="size-5" aria-hidden="true" />
          </div>
          <p className="line-clamp-2 px-3 pt-2 pb-3 text-xs leading-4 whitespace-pre-line">
            <span className="font-semibold">{handle}</span> {caption}
          </p>
        </>
      )}
    </article>
  );
}

export function Studio({ brandName = "nolimitra" }: { brandName?: string }) {
  const [targets, setTargets] = useState<Platform[]>(["instagram", "facebook"]);
  const [view, setView] = useState<Platform>("instagram");
  const [format, setFormat] = useState<Format>("carousel");
  const [ratio, setRatio] = useState<"1:1" | "4:5">("4:5");
  const [slides, setSlides] = useState<Slide[]>(START_SLIDES);
  const [current, setCurrent] = useState(0);
  const [messages, setMessages] = useState<Message[]>(START);
  const [draft, setDraft] = useState("");
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState("");
  const [caption, setCaption] = useState(CAPTION);
  const [fbOwn, setFbOwn] = useState(false);
  const [fbCaption, setFbCaption] = useState(CAPTION.replace(" 👇", ".").replace(/\n\n#[\s\S]*/, "\n\nAyrıntılar için yorumlara bakın."));
  const [aiLabel, setAiLabel] = useState(true);
  const [checksOpen, setChecksOpen] = useState(false);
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
  const onIg = targets.includes("instagram");
  const onFb = targets.includes("facebook");
  const preview: Platform = targets.includes(view) ? view : targets[0] ?? "instagram";
  // Facebook aynı gönderide görsel ve videoyu karıştırmaz: karışık çoklu gönderide Facebook'a yalnızca görseller gider.
  const mixed = active.some((s) => s.kind === "image") && active.some((s) => s.kind !== "image");
  const fbSlides = format === "carousel" && mixed ? active.filter((s) => s.kind === "image") : active;
  const previewSlides = preview === "facebook" ? fbSlides : active;
  const previewCaption = preview === "facebook" && fbOwn ? fbCaption : caption;
  const hashtags = (caption.match(/#[\p{L}\p{N}_]+/gu) ?? []).length;

  const rules: Rule[] = [];
  if (!targets.length) rules.push({ ok: false, text: "En az bir platform seçin" });
  if (format === "carousel") {
    rules.push({ ok: slides.length >= 2 && slides.length <= MAX_SLIDES, text: `${slides.length} / ${MAX_SLIDES} öğe (en az 2)` });
  } else if (slides.length > 1) {
    rules.push({ ok: true, warn: true, text: "Bu formatta tek öğe yayınlanır; ilk öğe kullanılacak" });
  } else {
    rules.push({ ok: slides.length === 1, text: "Tek öğe" });
  }
  if (format === "reels") rules.push({ ok: active[0]?.kind !== "image", text: active[0]?.kind === "image" ? "Reels için video gerekli" : "Dikey video, 9:16" });
  if (active.some((s) => s.kind === "gif")) rules.push({ ok: true, warn: true, text: "GIF yayında otomatik MP4 videoya çevrilir" });
  if (format === "carousel" && !vertical) rules.push({ ok: true, text: `Tüm öğeler ${ratio} oranına kırpılır` });
  if (onIg) {
    rules.push({ ok: hashtags <= MAX_HASHTAGS, platform: "instagram", text: `${hashtags} / ${MAX_HASHTAGS} hashtag` });
    rules.push({ ok: caption.length <= MAX_CAPTION, platform: "instagram", text: `${caption.length.toLocaleString("tr-TR")} / 2.200 karakter` });
  }
  if (onFb && format === "carousel" && mixed) {
    rules.push({ ok: fbSlides.length >= 1, warn: true, platform: "facebook", text: `Görsel ve video aynı gönderide olamaz: ${fbSlides.length} görsel çoklu fotoğraf olarak gider` });
  }
  if (onFb && format === "story") {
    rules.push({ ok: !(active[0]?.kind !== "image" && (active[0]?.seconds ?? 0) > 60), warn: true, platform: "facebook", text: "Hikâyede metin gösterilmez, video en fazla 60 sn" });
  }
  const ready = rules.every((r) => r.ok);
  const warnings = rules.filter((r) => !r.ok || r.warn).length;

  function toggleTarget(p: Platform) {
    const next = targets.includes(p) ? targets.filter((t) => t !== p) : [...targets, p];
    setTargets(next);
    if (next.length === 1) setView(next[0]);
    else if (!targets.includes(p)) setView(p);
  }

  function addSlide(s: Omit<Slide, "id">) {
    if (format !== "carousel") {
      setSlides([{ ...s, id: `s${Date.now()}` }]);
      setCurrent(0);
      return;
    }
    if (slides.length >= MAX_SLIDES) {
      setNotice(`Çoklu gönderi en fazla ${MAX_SLIDES} öğe alır.`);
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

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_340px] xl:grid-cols-[1fr_340px_340px]">
      {/* Sohbet */}
      <section className="flex h-[780px] flex-col overflow-hidden rounded-2xl border bg-card">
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
                          <Plus className="size-3.5" aria-hidden="true" /> {format === "carousel" ? "Gönderiye ekle" : "Kullan"}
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


      {/* Önizleme */}
      <section className="grid content-start gap-3 rounded-2xl border bg-card p-4 lg:sticky lg:top-20">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-semibold">Önizleme</p>
          {targets.length > 1 ? (
            <div className="flex gap-1 rounded-lg bg-muted p-0.5" role="tablist" aria-label="Önizleme platformu">
              {targets.map((p) => (
                <button
                  key={p}
                  type="button"
                  role="tab"
                  aria-selected={preview === p}
                  onClick={() => setView(p)}
                  className={cn("inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium", preview === p ? "bg-card shadow-sm" : "text-muted-foreground")}
                >
                  <PlatformMark platform={p} className="size-4 text-[8px]" /> {PLATFORM_LABEL[p]}
                </button>
              ))}
            </div>
          ) : null}
        </div>
        <div className={cn("mx-auto w-full", vertical ? "max-w-[230px]" : "max-w-[300px]")}>
          <PostPreview
            platform={preview}
            brandName={brandName}
            slides={previewSlides}
            ratio={shownRatio}
            index={Math.min(current, Math.max(previewSlides.length - 1, 0))}
            setIndex={setCurrent}
            caption={previewCaption}
            aiLabel={aiLabel}
            format={format}
          />
        </div>

        <div className="grid gap-2 border-t pt-3">
          <div className="flex items-baseline justify-between">
            <p className="text-xs font-semibold text-muted-foreground">{format === "carousel" ? `Öğeler · ${slides.length}/${MAX_SLIDES}` : "Öğe"}</p>
            {!vertical ? (
              <div className="flex gap-0.5 text-xs" role="radiogroup" aria-label="Oran">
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
          <ol className="flex gap-1.5 overflow-x-auto pt-1.5 pb-1">
            {slides.map((s, i) => {
              const fbSkip = onFb && preview === "facebook" && format === "carousel" && mixed && s.kind !== "image";
              return (
                <li key={s.id} className={cn("group relative w-[52px] shrink-0", (i >= limit || fbSkip) && "opacity-35")}>
                  <button type="button" onClick={() => setCurrent(Math.min(i, limit - 1))} className={cn("block w-full rounded-md ring-offset-1", i === current && "ring-2 ring-primary")} aria-label={`${i + 1}. öğe: ${KIND_LABEL[s.kind]}${fbSkip ? ", Facebook'a gitmez" : ""}`}>
                    <Thumb slide={s} ratio="4:5" className="rounded-md" />
                  </button>
                  <span className="absolute bottom-0.5 left-1 text-[9px] font-semibold text-white drop-shadow">{i + 1}</span>
                  <button type="button" onClick={() => remove(i)} className="absolute -top-1.5 -right-1.5 hidden size-4 place-items-center rounded-full bg-foreground text-background group-focus-within:grid group-hover:grid" aria-label={`${i + 1}. öğeyi kaldır`}>
                    <X className="size-2.5" />
                  </button>
                  {format === "carousel" ? (
                    <div className="absolute inset-x-0 top-[34%] hidden justify-between group-focus-within:flex group-hover:flex">
                      <button type="button" onClick={() => move(i, -1)} className="grid size-4 place-items-center rounded-full bg-white/90 shadow" aria-label="Sola taşı">
                        <ArrowLeft className="size-2.5" />
                      </button>
                      <button type="button" onClick={() => move(i, 1)} className="grid size-4 place-items-center rounded-full bg-white/90 shadow" aria-label="Sağa taşı">
                        <ArrowRight className="size-2.5" />
                      </button>
                    </div>
                  ) : null}
                </li>
              );
            })}
            {format !== "carousel" || slides.length < MAX_SLIDES ? (
              <li className="w-[52px] shrink-0">
                <button type="button" onClick={() => addSlide({ kind: "image", hue: (slides.length * 61) % 360, source: "upload" })} className="grid aspect-[4/5] w-full place-items-center rounded-md border border-dashed text-muted-foreground hover:border-primary hover:text-primary" aria-label="Dosya yükle: görsel, video ya da GIF">
                  <ImagePlus className="size-4" />
                </button>
              </li>
            ) : null}
          </ol>
          <p className="text-[11px] text-muted-foreground">Üzerine gelip oklarla sıralayın. Görsel, video ve GIF karışabilir.</p>
        </div>
      </section>

      {/* Yayın ayarları */}
      <aside className="grid content-start gap-4 rounded-2xl border bg-card p-4 lg:col-span-2 xl:col-span-1">
        <div className="grid gap-1.5">
          <p className="text-xs font-semibold text-muted-foreground">Nereye</p>
          <div className="grid grid-cols-2 gap-2">
            {(["instagram", "facebook"] as Platform[]).map((p) => {
              const on = targets.includes(p);
              return (
                <button
                  key={p}
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  onClick={() => toggleTarget(p)}
                  className={cn("flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition", on ? "border-primary bg-primary/5" : "text-muted-foreground hover:bg-muted")}
                >
                  <PlatformMark platform={p} className={on ? "" : "opacity-40 grayscale"} />
                  {PLATFORM_LABEL[p]}
                  <span className={cn("ml-auto grid size-4 place-items-center rounded border", on ? "border-primary bg-primary text-primary-foreground" : "")}>{on ? <Check className="size-3" /> : null}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-1.5">
          <p className="text-xs font-semibold text-muted-foreground">Format</p>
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
        </div>

        <div className="rounded-xl border">
          <button type="button" onClick={() => setChecksOpen(!checksOpen)} aria-expanded={checksOpen} className="flex w-full items-center gap-2 px-3 py-2.5 text-sm">
            {ready && !warnings ? <Check className="size-4 text-good" aria-hidden="true" /> : <TriangleAlert className={cn("size-4", ready ? "text-warn-ink" : "text-bad")} aria-hidden="true" />}
            <span className="font-medium">{ready ? (warnings ? `Yayına hazır · ${warnings} not` : "Yayına hazır") : "Düzeltilmesi gereken var"}</span>
            <ChevronDown className={cn("ml-auto size-4 text-muted-foreground transition", checksOpen && "rotate-180")} aria-hidden="true" />
          </button>
          {checksOpen || !ready ? (
            <ul className="grid gap-1.5 border-t px-3 py-2.5">
              {rules.map((r) => (
                <li key={r.text} className="flex items-start gap-2 text-xs">
                  {r.ok && !r.warn ? (
                    <Check className="mt-px size-3.5 shrink-0 text-good" aria-label="uygun" />
                  ) : (
                    <TriangleAlert className={cn("mt-px size-3.5 shrink-0", r.ok ? "text-warn-ink" : "text-bad")} aria-label={r.ok ? "not" : "uygun değil"} />
                  )}
                  <span className={cn("flex-1", !r.ok && "font-medium text-bad")}>{r.text}</span>
                  {r.platform ? <PlatformMark platform={r.platform} className="size-4 text-[8px]" /> : null}
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="grid gap-1.5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="font-semibold">{onFb && onIg && fbOwn ? "Instagram metni" : "Açıklama"}</span>
            {onIg ? <span className="tabular-nums">{hashtags}/{MAX_HASHTAGS} #</span> : null}
          </div>
          <textarea value={caption} onChange={(e) => setCaption(e.target.value)} rows={4} aria-label="Açıklama" className="rounded-xl border bg-background px-3 py-2 text-sm leading-6 outline-none focus-visible:ring-2 focus-visible:ring-ring" />
          {onFb && onIg ? (
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={fbOwn} onChange={(e) => setFbOwn(e.target.checked)} className="size-3.5 accent-[var(--primary)]" />
              Facebook için ayrı metin yaz
            </label>
          ) : null}
          {onFb && onIg && fbOwn ? (
            <textarea value={fbCaption} onChange={(e) => setFbCaption(e.target.value)} rows={3} aria-label="Facebook metni" className="rounded-xl border bg-background px-3 py-2 text-sm leading-6 outline-none focus-visible:ring-2 focus-visible:ring-ring" />
          ) : null}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
          <label className="grid gap-1 text-sm">
            <span className="text-xs font-semibold text-muted-foreground">Yayın zamanı</span>
            <input type="datetime-local" defaultValue="2026-12-12T19:00" className="h-9 w-full rounded-xl border bg-background px-3 text-sm" />
            <span className="text-[11px] text-muted-foreground">Önerilen: Perşembe 20:00 (en yüksek etkileşim)</span>
          </label>
          <label className="flex items-center gap-2 self-start text-sm">
            <input type="checkbox" checked={aiLabel} onChange={(e) => setAiLabel(e.target.checked)} className="size-4 accent-[var(--primary)]" />
            “AI ile oluşturuldu” etiketi
          </label>
        </div>

        <div className="grid gap-2">
          <button
            type="button"
            disabled={!ready}
            onClick={() => setNotice(`Örnek: Faz 3'te gönderi seçtiğiniz saatte ${targets.map((t) => PLATFORM_LABEL[t]).join(" ve ")} hesabına gönderilecek.`)}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-40"
          >
            <CalendarClock className="size-4" aria-hidden="true" /> Onayla ve planla
          </button>
          <button
            type="button"
            disabled={!ready}
            onClick={() => setNotice(`Örnek: Faz 3'te gönderi hemen ${targets.map((t) => PLATFORM_LABEL[t]).join(" ve ")} hesabına gönderilecek.`)}
            className="inline-flex h-9 items-center justify-center rounded-xl border text-sm font-medium hover:bg-muted disabled:opacity-40"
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
