"use client";

import Link from "next/link";
import { useState } from "react";
import { AlertTriangle, Bell, CircleAlert, Info, Mail, MessageSquare, Send } from "lucide-react";
import type { AlertEvent, AlertRule } from "@/lib/portal/ops";
import { cn } from "@/lib/utils";

type Channel = AlertRule["channels"][number];
const CHANNELS: { key: Channel; label: string; icon: typeof Mail }[] = [
  { key: "e-posta", label: "E-posta", icon: Mail },
  { key: "slack", label: "Slack", icon: MessageSquare },
  { key: "panel", label: "Panel", icon: Bell },
];

/** Uyarı kuralları: aç/kapat, eşik ve kanal seçimi. Faz 1'de zamanlanmış kontrol + e-posta/Slack webhook. */
export function AlertRules({ initial }: { initial: AlertRule[] }) {
  const [rules, setRules] = useState(initial);
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);
  const [slack, setSlack] = useState("#nolimitra-uyarilar");
  const [mail, setMail] = useState("ekip@nolimitra.com");
  const [tested, setTested] = useState<string | null>(null);
  const update = (key: string, patch: Partial<AlertRule>) => {
    setRules((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
    setDirty(true);
    setSaved(false);
  };
  const toggleChannel = (r: AlertRule, c: Channel) =>
    update(r.key, { channels: r.channels.includes(c) ? r.channels.filter((x) => x !== c) : [...r.channels, c] });

  return (
    <div className="grid gap-4">
      <section className="rounded-2xl border bg-card">
        <div className="flex items-center justify-between gap-3 border-b px-5 py-3.5">
          <div>
            <h2 className="text-sm font-semibold">Kurallar</h2>
            <p className="text-xs text-muted-foreground">Her kural bütün markalarda saatte bir kontrol edilir.</p>
          </div>
          <button
            type="button"
            disabled={!dirty}
            onClick={() => {
              setDirty(false);
              setSaved(true);
            }}
            className="h-8 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground disabled:opacity-40"
          >
            {saved ? "Kaydedildi" : "Kaydet"}
          </button>
        </div>
        <ul className="divide-y">
          {rules.map((r) => (
            <li key={r.key} className={cn("grid gap-3 px-5 py-4 md:grid-cols-[1fr_auto_auto] md:items-center", !r.on && "opacity-55")}>
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  role="switch"
                  aria-checked={r.on}
                  aria-label={r.label}
                  onClick={() => update(r.key, { on: !r.on })}
                  className={cn("mt-0.5 h-5 w-9 shrink-0 rounded-full p-0.5 transition", r.on ? "bg-primary" : "bg-muted-foreground/30")}
                >
                  <span className={cn("block size-4 rounded-full bg-white shadow transition", r.on && "translate-x-4")} />
                </button>
                <div>
                  <p className="text-sm font-medium">{r.label}</p>
                  <p className="text-xs text-muted-foreground">{r.detail}</p>
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                Eşik
                {r.threshold ? (
                  <input
                    value={r.threshold}
                    onChange={(e) => update(r.key, { threshold: e.target.value })}
                    className="h-8 w-20 rounded-lg border bg-background px-2 text-center text-sm text-foreground tabular-nums"
                  />
                ) : (
                  <span className="w-20 text-center">–</span>
                )}
              </label>
              <div className="flex gap-1.5">
                {CHANNELS.map((c) => {
                  const on = r.channels.includes(c.key);
                  return (
                    <button
                      key={c.key}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleChannel(r, c.key)}
                      className={cn("inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs", on ? "border-primary bg-primary/10 font-semibold text-primary" : "text-muted-foreground hover:bg-muted")}
                    >
                      <c.icon className="size-3.5" />
                      {c.label}
                    </button>
                  );
                })}
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section className="grid gap-4 rounded-2xl border bg-card p-5 md:grid-cols-2">
        <div className="grid gap-1.5">
          <p className="text-sm font-semibold">E-posta alıcıları</p>
          <input value={mail} onChange={(e) => setMail(e.target.value)} className="h-9 rounded-lg border bg-background px-3 text-sm" />
          <p className="text-xs text-muted-foreground">Google Workspace üzerinden gönderilir. Virgülle birden çok adres.</p>
        </div>
        <div className="grid gap-1.5">
          <p className="text-sm font-semibold">Slack kanalı</p>
          <input value={slack} onChange={(e) => setSlack(e.target.value)} className="h-9 rounded-lg border bg-background px-3 text-sm" />
          <p className="text-xs text-muted-foreground">Bağlantı Faz 1&apos;de Slack uygulamasıyla kurulur; anahtar panelde saklanmaz.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 md:col-span-2">
          {(["E-posta", "Slack"] as const).map((c) => (
            <button key={c} type="button" onClick={() => setTested(c)} className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs hover:bg-muted">
              <Send className="size-3.5" /> {c} için deneme gönder
            </button>
          ))}
          {tested ? <span className="text-xs text-good">Örnek: {tested} denemesi kuyruğa alındı (Faz 0, gerçekten gönderilmez).</span> : null}
        </div>
      </section>
    </div>
  );
}

const LEVEL = {
  bad: { icon: CircleAlert, cls: "text-bad bg-bad/10" },
  warn: { icon: AlertTriangle, cls: "text-warn-ink bg-warn/15" },
  info: { icon: Info, cls: "text-primary bg-primary/10" },
};

export function AlertFeed({ initial }: { initial: AlertEvent[] }) {
  const [items, setItems] = useState(initial);
  const unread = items.filter((i) => !i.read).length;
  return (
    <section className="rounded-2xl border bg-card">
      <div className="flex items-center justify-between border-b px-5 py-3.5">
        <h2 className="text-sm font-semibold">
          Son uyarılar {unread ? <span className="ml-1 rounded-full bg-bad px-1.5 py-0.5 text-[11px] text-white">{unread} yeni</span> : null}
        </h2>
        <button type="button" disabled={!unread} onClick={() => setItems((xs) => xs.map((x) => ({ ...x, read: true })))} className="text-xs text-primary disabled:text-muted-foreground">
          Hepsini okundu say
        </button>
      </div>
      <ul className="divide-y">
        {items.map((a) => {
          const L = LEVEL[a.level];
          return (
            <li key={a.id}>
              <Link
                href={a.href}
                onClick={() => setItems((xs) => xs.map((x) => (x.id === a.id ? { ...x, read: true } : x)))}
                className={cn("flex gap-3 px-5 py-3.5 hover:bg-muted/40", !a.read && "bg-primary/[0.03]")}
              >
                <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", L.cls)}>
                  <L.icon className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className={cn("truncate text-sm", !a.read && "font-semibold")}>{a.title}</span>
                    {!a.read ? <span className="size-1.5 shrink-0 rounded-full bg-primary" /> : null}
                  </span>
                  <span className="block text-xs text-muted-foreground">{a.brand} · {a.detail}</span>
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">{a.at}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
