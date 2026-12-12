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

/** Uyarı kuralları: aç/kapat, eşik, kanal ve hangi markalarda geçerli olduğu. */
export function AlertRules({ initial, brands }: { initial: AlertRule[]; brands: { slug: string; name: string }[] }) {
  const [rules, setRules] = useState(initial);
  const [dirty, setDirty] = useState(false);
  const update = (key: string, patch: Partial<AlertRule>) => {
    setRules((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
    setDirty(true);
  };
  return (
    <div className="grid gap-3">
      {rules.map((r) => (
        <section key={r.key} className={cn("grid gap-4 rounded-2xl border bg-card p-5 md:grid-cols-[1fr_auto]", !r.on && "opacity-60")}>
          <div className="flex items-start gap-3">
            <button
              type="button"
              role="switch"
              aria-checked={r.on}
              aria-label={r.label}
              onClick={() => update(r.key, { on: !r.on })}
              className={cn("mt-0.5 h-6 w-11 shrink-0 rounded-full p-0.5 transition", r.on ? "bg-primary" : "bg-muted-foreground/30")}
            >
              <span className={cn("block size-5 rounded-full bg-white shadow transition", r.on && "translate-x-5")} />
            </button>
            <div className="grid gap-2">
              <div>
                <p className="font-semibold">{r.label}</p>
                <p className="text-sm text-muted-foreground">{r.detail}</p>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <span className="text-muted-foreground">Markalar</span>
                <select
                  value={r.scope?.[0] ?? "tumu"}
                  onChange={(e) => update(r.key, { scope: e.target.value === "tumu" ? undefined : [e.target.value] })}
                  className="h-8 rounded-lg border bg-background px-2 text-sm"
                >
                  <option value="tumu">Bütün markalar</option>
                  {brands.map((b) => (
                    <option key={b.slug} value={b.slug}>{b.name}</option>
                  ))}
                </select>
              </label>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 md:justify-end">
            {r.threshold ? (
              <label className="flex items-center gap-2 text-sm">
                <span className="text-muted-foreground">Eşik</span>
                <input value={r.threshold} onChange={(e) => update(r.key, { threshold: e.target.value })} className="h-9 w-20 rounded-lg border bg-background px-2 text-center tabular-nums" />
              </label>
            ) : null}
            <div className="flex gap-1.5">
              {CHANNELS.map((c) => {
                const on = r.channels.includes(c.key);
                return (
                  <button
                    key={c.key}
                    type="button"
                    aria-pressed={on}
                    title={c.label}
                    onClick={() => update(r.key, { channels: on ? r.channels.filter((x) => x !== c.key) : [...r.channels, c.key] })}
                    className={cn("inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm", on ? "border-primary bg-primary/10 font-semibold text-primary" : "text-muted-foreground hover:bg-muted")}
                  >
                    <c.icon className="size-4" />
                    {c.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      ))}
      <div className="sticky bottom-4 flex justify-end">
        <button type="button" disabled={!dirty} onClick={() => setDirty(false)} className="h-10 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-lg disabled:opacity-0">
          Değişiklikleri kaydet
        </button>
      </div>
    </div>
  );
}

export function AlertRecipients() {
  const [slack, setSlack] = useState("#nolimitra-uyarilar");
  const [mail, setMail] = useState("ekip@nolimitra.com");
  const [tested, setTested] = useState<string | null>(null);
  return (
    <section className="grid max-w-2xl gap-5 rounded-2xl border bg-card p-6">
      <label className="grid gap-1.5">
        <span className="flex items-center gap-2 font-semibold"><Mail className="size-4" /> E-posta</span>
        <input value={mail} onChange={(e) => setMail(e.target.value)} className="h-10 rounded-lg border bg-background px-3 text-sm" />
      </label>
      <label className="grid gap-1.5">
        <span className="flex items-center gap-2 font-semibold"><MessageSquare className="size-4" /> Slack kanalı</span>
        <input value={slack} onChange={(e) => setSlack(e.target.value)} className="h-10 rounded-lg border bg-background px-3 text-sm" />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        {(["E-posta", "Slack"] as const).map((c) => (
          <button key={c} type="button" onClick={() => setTested(c)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm hover:bg-muted">
            <Send className="size-4" /> {c} denemesi
          </button>
        ))}
        {tested ? <span className="text-sm text-good">{tested} denemesi gönderildi (örnek).</span> : null}
      </div>
    </section>
  );
}

const LEVEL = {
  bad: { icon: CircleAlert, cls: "text-bad bg-bad/10", label: "Acil" },
  warn: { icon: AlertTriangle, cls: "text-warn-ink bg-warn/15", label: "Dikkat" },
  info: { icon: Info, cls: "text-primary bg-primary/10", label: "Bilgi" },
};

export function AlertFeed({ initial }: { initial: AlertEvent[] }) {
  const [items, setItems] = useState(initial);
  const unread = items.filter((i) => !i.read).length;
  return (
    <section className="overflow-hidden rounded-2xl border bg-card">
      <div className="flex items-center justify-between border-b px-5 py-3">
        <p className="text-sm text-muted-foreground">{unread ? `${unread} okunmamış` : "Hepsi okundu"}</p>
        <button type="button" disabled={!unread} onClick={() => setItems((xs) => xs.map((x) => ({ ...x, read: true })))} className="text-sm text-primary disabled:text-muted-foreground">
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
                className={cn("grid grid-cols-[auto_1fr_auto] items-center gap-4 px-5 py-4 hover:bg-muted/40", !a.read && "bg-primary/[0.03]")}
              >
                <span className={cn("grid size-10 place-items-center rounded-xl", L.cls)}>
                  <L.icon className="size-5" />
                </span>
                <span className="min-w-0">
                  <span className="flex items-center gap-2">
                    <span className="rounded-md bg-muted px-1.5 py-0.5 text-xs font-semibold">{a.brand}</span>
                    {!a.read ? <span className="size-2 rounded-full bg-primary" aria-label="okunmadı" /> : null}
                  </span>
                  <span className={cn("mt-1 block truncate", !a.read && "font-semibold")}>{a.title}</span>
                  <span className="block truncate text-sm text-muted-foreground">{a.detail}</span>
                </span>
                <span className="text-sm text-muted-foreground">{a.at}</span>
              </Link>
            </li>
          );
        })}
        {!items.length ? <li className="px-5 py-10 text-center text-sm text-muted-foreground">Bu markada uyarı yok.</li> : null}
      </ul>
    </section>
  );
}
