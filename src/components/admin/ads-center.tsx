"use client";

import { useState, type ReactNode } from "react";
import { AiChat, type AiReply } from "@/components/admin/ai-chat";
import { ArrowRight, Check, ChevronRight, Minus, Pause, Play, Plus, Sparkles, TriangleAlert } from "lucide-react";
import { Modal } from "@/components/portal/detail";
import { TrendChart, nf } from "@/components/portal/charts";
import { Pill } from "@/components/portal/ui";
import { AD_PLATFORM_LABEL, type AdCampaign, type AdPlatform, type AdProposal } from "@/lib/portal/ads-center";
import { cn } from "@/lib/utils";

const money = (v: number) => `₺${nf.format(Math.round(v))}`;
const ratio = (v: number) => v.toLocaleString("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

type Override = { status?: AdCampaign["status"]; dailyBudget?: number; groups?: Record<string, "active" | "paused"> };
type LogEntry = { at: string; text: string; state: "bekliyor" | "gönderildi" };

function now() {
  return new Date().toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
}

function Stepper({ value, onChange, step = 50, min = 0 }: { value: number; onChange: (v: number) => void; step?: number; min?: number }) {
  return (
    <div className="inline-flex items-center rounded-xl border bg-background">
      <button type="button" onClick={() => onChange(Math.max(min, value - step))} className="grid size-9 place-items-center rounded-l-xl hover:bg-muted" aria-label="Azalt">
        <Minus className="size-4" />
      </button>
      <label className="flex items-center px-1 text-sm font-semibold tabular-nums">
        ₺
        <input
          type="number"
          value={value}
          min={min}
          step={step}
          onChange={(e) => onChange(Math.max(min, Number(e.target.value) || 0))}
          className="w-16 bg-transparent text-center outline-none"
          aria-label="Günlük bütçe"
        />
      </label>
      <button type="button" onClick={() => onChange(value + step)} className="grid size-9 place-items-center rounded-r-xl hover:bg-muted" aria-label="Artır">
        <Plus className="size-4" />
      </button>
    </div>
  );
}

type Cap = { cap: number; projected: number } | null;
const DAYS_LEFT = 23; // örnek veride ayın 8'i

/** Günlük bütçe değişikliğinin ay sonu tahminine etkisi; tavanı aşıyorsa uyarı metni döner. */
function capWarning(cap: Cap, deltaPerDay: number): string | null {
  if (!cap || deltaPerDay <= 0) return null;
  const next = cap.projected + deltaPerDay * DAYS_LEFT;
  if (next <= cap.cap) return null;
  return `Bu artışla ay sonu tahmini ${money(next)} olur; aylık tavan ${money(cap.cap)}. Onay için tavanı değiştirme yetkisi gerekir.`;
}

function CapNote({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <p className="mt-2 flex gap-1.5 rounded-lg bg-bad/10 p-2 text-xs text-bad">
      <TriangleAlert className="size-3.5 shrink-0" aria-hidden="true" /> {text}
    </p>
  );
}

function StatusPill({ status }: { status: AdCampaign["status"] }) {
  return <Pill tone={status === "active" ? "good" : status === "paused" ? "warn" : "muted"}>{status === "active" ? "Aktif" : status === "paused" ? "Durduruldu" : "Taslak"}</Pill>;
}

// ---------------------------------------------------------------------------
// Kampanyalar ve öneriler tek bileşende: bir öneriyi uygulamak kampanyanın durumunu da değiştirir.

export function AdsWorkspace({ platform, campaigns, proposals, brandName, initialProposal = null, cap = null }: { platform: AdPlatform; campaigns: AdCampaign[]; proposals: AdProposal[]; brandName: string; initialProposal?: string | null; cap?: { cap: number; projected: number } | null }) {
  const [over, setOver] = useState<Record<string, Override>>({});
  const [log, setLog] = useState<LogEntry[]>([]);
  const [openCampaign, setOpenCampaign] = useState<string | null>(null);
  const [openProposal, setOpenProposal] = useState<string | null>(initialProposal);
  const [decided, setDecided] = useState<Record<string, string>>({});
  const [wizard, setWizard] = useState(false);

  const view = (c: AdCampaign): AdCampaign => {
    const o = over[c.id] ?? {};
    return {
      ...c,
      status: o.status ?? c.status,
      dailyBudget: o.dailyBudget ?? c.dailyBudget,
      groups: c.groups.map((g) => ({ ...g, status: o.groups?.[g.name] ?? g.status })),
    };
  };
  const list = campaigns.map(view);
  const label = AD_PLATFORM_LABEL[platform];

  function change(id: string, patch: Override, text: string) {
    setOver((prev) => ({ ...prev, [id]: { ...prev[id], ...patch, groups: { ...prev[id]?.groups, ...patch.groups } } }));
    setLog((prev) => [{ at: now(), text, state: "bekliyor" }, ...prev]);
  }

  const pendingCount = log.filter((l) => l.state === "bekliyor").length;
  const campaign = list.find((c) => c.id === openCampaign) ?? null;
  const proposal = proposals.find((p) => p.id === openProposal) ?? null;
  const proposalCampaign = proposal ? list.find((c) => c.id === proposal.campaignId) ?? null : null;
  const open = proposals.filter((p) => !decided[p.id]);

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_400px]">
      <div className="grid content-start gap-4">
        <section className="rounded-2xl border bg-card">
          <header className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 pb-3">
            <div>
              <h2 className="text-sm font-semibold">{label} kampanyaları</h2>
              <p className="text-xs text-muted-foreground">Satıra tıklayın: ayrıntı, bütçe ve durum yönetimi.</p>
            </div>
            <button type="button" onClick={() => setWizard(true)} className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
              <Sparkles className="size-4" aria-hidden="true" /> Yeni kampanya
            </button>
          </header>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-y bg-muted/50 text-left text-xs text-muted-foreground">
                  <th className="px-5 py-2 font-medium">Kampanya</th>
                  <th className="px-3 py-2 font-medium">Durum</th>
                  <th className="px-3 py-2 text-right font-medium">Günlük bütçe</th>
                  <th className="px-3 py-2 text-right font-medium">Harcama (30 g)</th>
                  <th className="px-3 py-2 text-right font-medium">Dönüşüm</th>
                  <th className="px-3 py-2 text-right font-medium">Dönüşüm başı</th>
                  <th className="px-3 py-2 text-right font-medium">ROAS</th>
                  <th className="w-8" />
                </tr>
              </thead>
              <tbody className="divide-y">
                {list.map((c) => {
                  const roas = c.revenue / Math.max(c.spend, 1);
                  const changed = Boolean(over[c.id]);
                  const tips = open.filter((p) => p.campaignId === c.id).length;
                  return (
                    <tr key={c.id} onClick={() => setOpenCampaign(c.id)} className="cursor-pointer hover:bg-muted/50">
                      <td className="px-5 py-3">
                        <button type="button" className="text-left" onClick={() => setOpenCampaign(c.id)}>
                          <span className="block font-medium">{c.name}</span>
                          <span className="text-xs text-muted-foreground">
                            {c.type} · {c.bidStrategy}
                          </span>
                        </button>
                        {tips ? (
                          <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-primary/10 px-1.5 py-0.5 align-middle text-[10px] font-semibold text-primary">
                            <Sparkles className="size-3" aria-hidden="true" /> {tips} öneri
                          </span>
                        ) : null}
                      </td>
                      <td className="px-3 py-3">
                        <StatusPill status={c.status} />
                        {changed ? <span className="ml-1 text-[10px] text-warn-ink">değişti</span> : null}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">{money(c.dailyBudget)}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{money(c.spend)}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{nf.format(c.conversions)}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{money(c.spend / Math.max(c.conversions, 1))}</td>
                      <td className={cn("px-3 py-3 text-right font-semibold tabular-nums", roas >= 3 ? "text-good" : roas < 1.5 ? "text-bad" : "")}>{ratio(roas)}</td>
                      <td className="pr-4 text-muted-foreground">
                        <ChevronRight className="size-4" aria-hidden="true" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-2xl border bg-card p-5">
          <header className="mb-3 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">Değişiklik günlüğü</h2>
              <p className="text-xs text-muted-foreground">Yaptığınız her değişiklik önce burada birikir, sonra {label} hesabına gönderilir.</p>
            </div>
            <button
              type="button"
              disabled={!pendingCount}
              onClick={() => setLog((prev) => prev.map((l) => ({ ...l, state: "gönderildi" })))}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-sm font-medium hover:bg-muted disabled:opacity-40"
            >
              {pendingCount ? `${pendingCount} değişikliği ${label}'a gönder` : "Bekleyen değişiklik yok"}
            </button>
          </header>
          {log.length ? (
            <ul className="divide-y">
              {log.map((l, i) => (
                <li key={i} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span>
                    <span className="mr-2 text-xs text-muted-foreground tabular-nums">{l.at}</span>
                    {l.text}
                  </span>
                  <Pill tone={l.state === "bekliyor" ? "warn" : "good"}>{l.state === "bekliyor" ? "Gönderilmedi" : "Gönderildi (örnek)"}</Pill>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Henüz değişiklik yok.</p>
          )}
        </section>
      </div>

      <section className="grid content-start gap-3 rounded-2xl border bg-card p-5">
        <header>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Sparkles className="size-4 text-primary" aria-hidden="true" /> {label} için AI önerileri
          </h2>
          <p className="text-xs text-muted-foreground">Tıklayın: veriler, maliyet analizi ve uygulama seçenekleri açılır.</p>
        </header>
        {proposals.map((p) => {
          const c = list.find((x) => x.id === p.campaignId);
          const d = decided[p.id];
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setOpenProposal(p.id)}
              className={cn("group grid gap-1.5 rounded-xl border p-3.5 text-left transition hover:border-primary hover:shadow-sm", d && "opacity-60")}
            >
              <span className="flex flex-wrap items-center gap-1.5">
                <Pill tone="info">{p.kind}</Pill>
                <Pill tone={p.risk === "orta" ? "warn" : "good"}>risk {p.risk}</Pill>
                <span className="ml-auto text-xs text-muted-foreground tabular-nums">güven %{p.confidence}</span>
              </span>
              <span className="text-sm font-semibold">{p.title}</span>
              <span className="truncate text-xs text-muted-foreground">{c?.name}</span>
              <span className="flex items-center justify-between text-xs">
                <span className="text-good">{p.impact}</span>
                {d ? <Pill tone={d.startsWith("Red") ? "muted" : "good"}>{d}</Pill> : <ArrowRight className="size-4 shrink-0 text-muted-foreground group-hover:text-primary" aria-hidden="true" />}
              </span>
            </button>
          );
        })}
        {!proposals.length ? <p className="text-sm text-muted-foreground">Şu an öneri yok.</p> : null}
      </section>

      {campaign ? (
        <CampaignModal
          key={campaign.id}
          campaign={campaign}
          label={label}
          cap={cap}
          proposals={open.filter((p) => p.campaignId === campaign.id)}
          onClose={() => setOpenCampaign(null)}
          onOpenProposal={(id) => {
            setOpenCampaign(null);
            setOpenProposal(id);
          }}
          onChange={(patch, text) => change(campaign.id, patch, text)}
        />
      ) : null}

      {proposal && proposalCampaign ? (
        <ProposalModal
          key={proposal.id}
          proposal={proposal}
          campaign={proposalCampaign}
          label={label}
          cap={cap}
          onClose={() => setOpenProposal(null)}
          onDecide={(result, patch, text) => {
            setDecided((prev) => ({ ...prev, [proposal.id]: result }));
            if (patch) change(proposalCampaign.id, patch, text);
            setOpenProposal(null);
          }}
        />
      ) : null}

      <NewCampaignWizard open={wizard} onClose={() => setWizard(false)} platform={platform} brandName={brandName} onCreate={(text) => setLog((prev) => [{ at: now(), text, state: "bekliyor" }, ...prev])} />
    </div>
  );
}

// ---------------------------------------------------------------------------

function CampaignModal({
  campaign: c,
  label,
  cap,
  proposals,
  onClose,
  onOpenProposal,
  onChange,
}: {
  campaign: AdCampaign;
  label: string;
  cap: Cap;
  proposals: AdProposal[];
  onClose: () => void;
  onOpenProposal: (id: string) => void;
  onChange: (patch: Override, text: string) => void;
}) {
  const [budget, setBudget] = useState(c.dailyBudget);
  const cpa = c.spend / Math.max(c.conversions, 1);
  const roas = c.revenue / Math.max(c.spend, 1);
  const delta = budget - c.dailyBudget;
  return (
    <Modal
      open
      onClose={onClose}
      title={c.name}
      subtitle={
        <span className="inline-flex flex-wrap items-center gap-2">
          {label} · {c.type} · {c.objective} <StatusPill status={c.status} />
        </span>
      }
      footer={
        <>
          {c.status === "active" ? (
            <button type="button" onClick={() => onChange({ status: "paused" }, `${c.name}: kampanya durduruldu`)} className="mr-auto inline-flex h-9 items-center gap-1.5 rounded-xl border border-bad/40 px-3 text-sm font-medium text-bad hover:bg-bad/5">
              <Pause className="size-4" aria-hidden="true" /> Kampanyayı durdur
            </button>
          ) : (
            <button type="button" onClick={() => onChange({ status: "active" }, `${c.name}: kampanya yeniden başlatıldı`)} className="mr-auto inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-sm font-medium hover:bg-muted">
              <Play className="size-4" aria-hidden="true" /> Yeniden başlat
            </button>
          )}
          <button type="button" onClick={onClose} className="h-9 rounded-xl px-3 text-sm text-muted-foreground hover:bg-muted">
            Kapat
          </button>
          <button
            type="button"
            disabled={!delta}
            onClick={() => onChange({ dailyBudget: budget }, `${c.name}: günlük bütçe ${money(c.dailyBudget)} → ${money(budget)}`)}
            className="h-9 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-40"
          >
            Bütçeyi kaydet
          </button>
        </>
      }
    >
      <div className="grid gap-6 p-6 lg:grid-cols-[1fr_320px]">
        <div className="grid content-start gap-6">
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Harcama (30 g)", money(c.spend)],
              ["Gelir", money(c.revenue)],
              ["ROAS", ratio(roas)],
              ["Dönüşüm başı", money(cpa)],
              ["Tıklama", nf.format(c.clicks)],
              ["Gösterim", nf.format(c.impressions)],
              ["CTR", `%${ratio((c.clicks / c.impressions) * 100)}`],
              ["Dönüşüm", nf.format(c.conversions)],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-muted p-3">
                <dt className="text-xs text-muted-foreground">{k}</dt>
                <dd className="mt-0.5 font-bold tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
          <div>
            <h3 className="mb-2 text-xs font-semibold text-muted-foreground uppercase">Günlük harcama, son 30 gün</h3>
            <TrendChart points={c.daily} label="Günlük harcama" width={700} height={200} />
          </div>
          <div>
            <h3 className="mb-2 text-xs font-semibold text-muted-foreground uppercase">{c.type === "Arama" ? "Reklam grupları" : "Reklam setleri / reklamlar"}</h3>
            <ul className="divide-y rounded-xl border">
              {c.groups.map((g) => (
                <li key={g.name} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{g.name}</span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {money(g.spend)} · {g.conversions} dönüşüm · CTR %{ratio(g.ctr)}
                    </span>
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={g.status === "active"}
                    aria-label={`${g.name} açık/kapalı`}
                    onClick={() => onChange({ groups: { [g.name]: g.status === "active" ? "paused" : "active" } }, `${c.name} › ${g.name}: ${g.status === "active" ? "durduruldu" : "açıldı"}`)}
                    className={cn("relative h-6 w-11 shrink-0 rounded-full transition", g.status === "active" ? "bg-good" : "bg-muted-foreground/30")}
                  >
                    <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-all", g.status === "active" ? "left-[22px]" : "left-0.5")} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <aside className="grid content-start gap-4">
          <div className="rounded-xl border p-4">
            <h3 className="text-sm font-semibold">Günlük bütçe</h3>
            <div className="mt-3 flex items-center gap-3">
              <Stepper value={budget} onChange={setBudget} />
              {delta ? <span className={cn("text-xs font-semibold tabular-nums", delta > 0 ? "text-good" : "text-bad")}>{delta > 0 ? "+" : ""}{Math.round((delta / c.dailyBudget) * 100)}%</span> : null}
            </div>
            <div className="mt-3 flex gap-1.5">
              {[-20, -10, 10, 20].map((p) => (
                <button key={p} type="button" onClick={() => setBudget(Math.round((c.dailyBudget * (1 + p / 100)) / 10) * 10)} className="h-7 flex-1 rounded-lg border text-xs hover:bg-muted">
                  {p > 0 ? "+" : ""}
                  {p}%
                </button>
              ))}
            </div>
            {delta ? (
              <p className="mt-3 text-xs leading-5 text-muted-foreground">
                Aylık etki: <span className="font-semibold text-foreground">{delta > 0 ? "+" : ""}{money(delta * 30)}</span> harcama. Tahmini {delta > 0 ? "ek" : "kaybedilen"}{" "}
                <span className="font-semibold text-foreground">{Math.abs(Math.round((delta * 30) / (cpa * 1.25)))}</span> dönüşüm (azalan getiriyle).
              </p>
            ) : null}
            {Math.abs(delta) / c.dailyBudget > 0.2 ? (
              <p className="mt-2 flex gap-1.5 text-xs text-warn-ink">
                <TriangleAlert className="size-3.5 shrink-0" aria-hidden="true" /> %20&apos;den büyük değişiklik öğrenme sürecini sıfırlayabilir.
              </p>
            ) : null}
            <CapNote text={capWarning(cap, delta)} />
          </div>
          <div className="rounded-xl border p-4 text-sm">
            <h3 className="font-semibold">Ayarlar</h3>
            <dl className="mt-2 grid gap-1.5 text-xs">
              <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Teklif</dt><dd className="text-right">{c.bidStrategy}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Hedefleme</dt><dd className="text-right">{c.audience}</dd></div>
            </dl>
          </div>
          {proposals.length ? (
            <div className="grid gap-2 rounded-xl border border-primary/30 bg-primary/5 p-4">
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-primary">
                <Sparkles className="size-4" aria-hidden="true" /> Bu kampanya için öneriler
              </h3>
              {proposals.map((p) => (
                <button key={p.id} type="button" onClick={() => onOpenProposal(p.id)} className="flex items-center justify-between gap-2 rounded-lg bg-card px-3 py-2 text-left text-sm hover:shadow-sm">
                  {p.title}
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </button>
              ))}
            </div>
          ) : null}
        </aside>
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------------------

function ProposalModal({
  proposal: p,
  campaign: c,
  label,
  cap,
  onClose,
  onDecide,
}: {
  proposal: AdProposal;
  campaign: AdCampaign;
  label: string;
  cap: Cap;
  onClose: () => void;
  onDecide: (result: string, patch: Override | null, text: string) => void;
}) {
  const [budget, setBudget] = useState(p.budgetTo ?? c.dailyBudget);
  const [mode, setMode] = useState<"now" | "test" | "plan">("now");
  const [when, setWhen] = useState("2026-12-11T09:00");
  const [note, setNote] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("Marka stratejisine uymuyor");
  const [side, setSide] = useState<"apply" | "chat">("apply");
  const [confirming, setConfirming] = useState(false);
  const cpa = c.spend / Math.max(c.conversions, 1);
  const aov = c.revenue / Math.max(c.conversions, 1);
  const delta = budget - c.dailyBudget;
  const marginal = p.marginalCpa ?? cpa * 1.25;
  const extraConvMonth = (delta * 30) / marginal;
  const newCpa = (c.spend + delta * 30) / Math.max(c.conversions + extraConvMonth, 1);
  const newRoas = (c.revenue + extraConvMonth * aov) / Math.max(c.spend + delta * 30, 1);
  const pausedGroup = p.kind === "durdur" ? c.groups.find((g) => p.title.includes(g.name)) : undefined;
  const modeLabel = mode === "now" ? "hemen" : mode === "test" ? "7 günlük test olarak" : `${when.replace("T", " ")} tarihinde`;

  function apply() {
    if (p.kind === "bütçe") {
      const to = mode === "test" ? Math.round(c.dailyBudget + delta / 2) : budget;
      onDecide("Onaylandı", { dailyBudget: to }, `${c.name}: bütçe ${money(c.dailyBudget)} → ${money(to)} (${modeLabel})`);
    } else if (pausedGroup) {
      onDecide("Onaylandı", { groups: { [pausedGroup.name]: "paused" } }, `${c.name} › ${pausedGroup.name}: durduruldu (${modeLabel})`);
    } else {
      onDecide("Onaylandı", {}, `${c.name}: "${p.title}" uygulanacak (${modeLabel})${note ? ` · not: ${note}` : ""}`);
    }
  }

  const story = p.story ?? [{ title: "Ne gördük", text: p.why }];
  const summary =
    p.kind === "bütçe"
      ? `${c.name} günlük bütçesi ${money(c.dailyBudget)} → ${money(mode === "test" ? Math.round(c.dailyBudget + delta / 2) : budget)}`
      : pausedGroup
        ? `${c.name} › ${pausedGroup.name} durdurulacak`
        : `"${p.title}" uygulanacak`;

  function chatAnswer(q: string): AiReply {
    const t = q.toLocaleLowerCase("tr");
    const find = (k: string) => story.find((x) => x.title.toLocaleLowerCase("tr").includes(k))?.text;
    if (t.includes("risk")) return { text: find("risk") ?? `Risk seviyesi ${p.risk}. ${p.impact} 7 gün boyunca sonuçları izleyip sapma olursa size uyarı göndereceğim.` };
    if (t.includes("alternatif") || t.includes("başka")) return { text: find("alternatif") ?? "Bu değişikliği önce 7 günlük test olarak uygulayabiliriz; sonuç beklentinin altında kalırsa otomatik olarak eski haline döner.", actions: [{ label: "Test olarak ayarla", run: () => { setMode("test"); setSide("apply"); } }] };
    if (p.kind === "bütçe" && (t.includes("az") || t.includes("düşük") || t.includes("yarı") || t.includes("temkin"))) {
      const mid = Math.round((c.dailyBudget + (p.budgetTo ?? c.dailyBudget)) / 2 / 10) * 10;
      return { text: `Daha temkinli bir adım: ${money(mid)}. Ek dönüşüm yaklaşık yarıya iner ama öğrenme aşamasına girme riski neredeyse sıfır olur. Bir hafta sonra sonuçlara göre ikinci adımı öneririm.`, actions: [{ label: `Bütçeyi ${money(mid)} yap`, run: () => { setBudget(mid); setSide("apply"); } }] };
    }
    if (t.includes("müşteri")) return { text: "Uyguladığınızda değişiklik müşterinin Performans sayfasında \"Bu ay yaptıklarımız\" altında kısa bir açıklamayla görünür. Uzman notu yazarsanız o not da rapora eklenir." };
    if (t.includes("neden") || t.includes("emin")) return { text: `${story[0].text}\n\nGüvenim %${p.confidence}: son 30 günün verisi ve hesabın geçmiş benzer değişikliklerine dayanıyor.` };
    return { text: `Bu öneri ${c.name} kampanyası için. Kısaca: ${p.why} Beklenen etki: ${p.impact}\n\nBütçeyi, uygulama şeklini ya da zamanlamayı birlikte değiştirebiliriz.` };
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={p.title}
      subtitle={`${label} · ${c.name} · AI güveni %${p.confidence}`}
      footer={
        confirming ? (
          <>
            <p className="mr-auto text-sm">
              <span className="font-semibold">{summary}</span> <span className="text-muted-foreground">({modeLabel}). {label} hesabına gönderilsin mi?</span>
            </p>
            <button type="button" onClick={() => setConfirming(false)} className="h-9 rounded-xl px-3 text-sm text-muted-foreground hover:bg-muted">
              Geri dön
            </button>
            <button type="button" onClick={apply} className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
              <Check className="size-4" aria-hidden="true" /> Evet, gönder
            </button>
          </>
        ) : rejecting ? (
          <>
            <label className="mr-auto flex items-center gap-2 text-sm">
              Neden:
              <select value={reason} onChange={(e) => setReason(e.target.value)} className="h-9 rounded-lg border bg-background px-2 text-sm">
                <option>Marka stratejisine uymuyor</option>
                <option>Veri yetersiz, bekleyelim</option>
                <option>Müşteri onayı gerekiyor</option>
                <option>Başka bir yöntem deneyeceğiz</option>
              </select>
            </label>
            <button type="button" onClick={() => setRejecting(false)} className="h-9 rounded-xl px-3 text-sm text-muted-foreground hover:bg-muted">
              Vazgeç
            </button>
            <button type="button" onClick={() => onDecide(`Reddedildi · ${reason}`, null, "")} className="h-9 rounded-xl border px-4 text-sm font-semibold hover:bg-muted">
              Reddet
            </button>
          </>
        ) : (
          <>
            <button type="button" onClick={() => onDecide("Kampanya durduruldu", { status: "paused" }, `${c.name}: kampanya durduruldu (öneri üzerinden)`)} className="mr-auto inline-flex h-9 items-center gap-1.5 rounded-xl border border-bad/40 px-3 text-sm font-medium text-bad hover:bg-bad/5">
              <Pause className="size-4" aria-hidden="true" /> Kampanyayı tümden durdur
            </button>
            <button type="button" onClick={() => setRejecting(true)} className="h-9 rounded-xl px-3 text-sm text-muted-foreground hover:bg-muted">
              Reddet…
            </button>
            <button type="button" onClick={() => setConfirming(true)} className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
              <Check className="size-4" aria-hidden="true" /> {mode === "plan" ? "Planla" : mode === "test" ? "Test olarak uygula" : "Onayla ve uygula"}
            </button>
          </>
        )
      }
    >
      <div className="grid gap-6 p-6 lg:grid-cols-[1fr_360px]">
        <div className="grid content-start gap-6">
          <section className="grid gap-4">
            <h3 className="text-base font-semibold">Neden öneriyor</h3>
            <ol className="grid gap-4">
              {story.map((x, i) => (
                <li key={x.title} className="flex gap-3">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">{i + 1}</span>
                  <div>
                    <p className="text-sm font-semibold">{x.title}</p>
                    <p className="mt-0.5 text-sm leading-6 text-foreground/80">{x.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {p.evidence.map((e) => (
              <div key={e.label} className="rounded-xl bg-muted p-3">
                <dt className="text-xs leading-4 text-muted-foreground">{e.label}</dt>
                <dd className="mt-1 font-bold tabular-nums">{e.value}</dd>
              </div>
            ))}
          </dl>
          <section>
            <h3 className="mb-2 text-xs font-semibold text-muted-foreground uppercase">Kampanyanın şu anki durumu</h3>
            <div className="grid gap-3 rounded-xl border p-4 sm:grid-cols-4">
              {[
                ["Günlük bütçe", money(c.dailyBudget)],
                ["Harcama (30 g)", money(c.spend)],
                ["Dönüşüm başı", money(cpa)],
                ["ROAS", ratio(c.revenue / Math.max(c.spend, 1))],
              ].map(([k, v]) => (
                <div key={k}>
                  <p className="text-xs text-muted-foreground">{k}</p>
                  <p className="font-semibold tabular-nums">{v}</p>
                </div>
              ))}
            </div>
            <div className="mt-3">
              <TrendChart points={c.daily} label="Günlük harcama, son 30 gün" width={700} height={180} />
            </div>
          </section>
        </div>

        <aside className="flex min-h-0 flex-col gap-4">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
            {([["apply", "Uygula"], ["chat", "AI ile konuş"]] as const).map(([k, l]) => (
              <button key={k} type="button" onClick={() => setSide(k)} className={cn("inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-sm", side === k ? "bg-card font-semibold shadow-sm" : "text-muted-foreground")}>
                {k === "chat" ? <Sparkles className="size-3.5 text-primary" /> : null}
                {l}
              </button>
            ))}
          </div>
          {side === "chat" ? (
            <AiChat
              className="h-[520px] rounded-xl border"
              intro={{ text: `Bu öneriyi birlikte inceleyelim. Gerekçeyi, riskleri ya da alternatifleri sorabilirsin; istersen bütçeyi ve uygulama şeklini sohbetten değiştiririm.` }}
              quick={p.kind === "bütçe" ? ["Riskler neler?", "Daha temkinli artıralım", "Müşteri bunu görecek mi?"] : ["Riskler neler?", "Alternatif var mı?", "Neden eminsin?"]}
              answer={chatAnswer}
            />
          ) : (
          <div className="grid content-start gap-4">
          {p.kind === "bütçe" ? (
            <div className="rounded-xl border p-4">
              <h3 className="text-sm font-semibold">Yeni günlük bütçe</h3>
              <p className="text-xs text-muted-foreground">AI önerisi: {money(p.budgetTo ?? c.dailyBudget)}. İsterseniz değiştirin.</p>
              <div className="mt-3">
                <Stepper value={budget} onChange={setBudget} />
              </div>
              <CapNote text={capWarning(cap, delta)} />
            </div>
          ) : null}

          <div className="rounded-xl border border-primary/30 bg-primary/5 p-4">
            <h3 className="text-sm font-semibold text-primary">Maliyet analizi (30 gün)</h3>
            {p.kind === "bütçe" ? (
              <dl className="mt-2 grid gap-1.5 text-sm">
                <div className="flex justify-between"><dt>Ek harcama</dt><dd className="font-semibold tabular-nums">{delta >= 0 ? "+" : ""}{money(delta * 30)}</dd></div>
                <div className="flex justify-between"><dt>Beklenen ek dönüşüm</dt><dd className="font-semibold tabular-nums">{extraConvMonth >= 0 ? "+" : ""}{Math.round(extraConvMonth)}</dd></div>
                <div className="flex justify-between"><dt>Dönüşüm başı maliyet</dt><dd className="tabular-nums">{money(cpa)} → <span className="font-semibold">{money(newCpa)}</span></dd></div>
                <div className="flex justify-between"><dt>ROAS</dt><dd className="tabular-nums">{ratio(c.revenue / Math.max(c.spend, 1))} → <span className="font-semibold">{ratio(newRoas)}</span></dd></div>
              </dl>
            ) : pausedGroup ? (
              <dl className="mt-2 grid gap-1.5 text-sm">
                <div className="flex justify-between"><dt>Durdurulacak harcama</dt><dd className="font-semibold tabular-nums">{money(pausedGroup.spend)}</dd></div>
                <div className="flex justify-between"><dt>Kaybedilen dönüşüm</dt><dd className="tabular-nums">{pausedGroup.conversions}</dd></div>
                <div className="flex justify-between"><dt>Bu harcama diğer reklamlarda</dt><dd className="font-semibold text-good tabular-nums">~{Math.round(pausedGroup.spend / cpa)} dönüşüm</dd></div>
              </dl>
            ) : (
              <p className="mt-2 text-sm leading-6">{p.impact}</p>
            )}
            <p className="mt-2 text-xs text-muted-foreground">Tahmin; son 30 günün verisi ve azalan getiri varsayımıyla hesaplanır.</p>
          </div>

          <fieldset className="grid gap-2 rounded-xl border p-4">
            <legend className="px-1 text-sm font-semibold">Nasıl uygulansın</legend>
            {[
              ["now", "Hemen uygula"],
              ["test", p.kind === "bütçe" ? "Önce yarısı kadar artır, 7 gün izle" : "7 gün test et, sonra karar ver"],
              ["plan", "İleri bir tarihte uygula"],
            ].map(([k, l]) => (
              <label key={k} className="flex items-center gap-2 text-sm">
                <input type="radio" name="mode" checked={mode === k} onChange={() => setMode(k as typeof mode)} className="accent-[var(--primary)]" />
                {l}
              </label>
            ))}
            {mode === "plan" ? <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className="h-9 rounded-lg border bg-background px-2 text-sm" /> : null}
          </fieldset>

          <label className="grid gap-1 text-sm">
            <span className="text-xs font-semibold text-muted-foreground">Uzman notu (müşteri raporuna da düşer)</span>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} className="rounded-xl border bg-background px-3 py-2 text-sm" placeholder="Örn. hafta sonu kampanyası öncesi artırıyoruz" />
          </label>
          </div>
          )}
        </aside>
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Yeni kampanya sihirbazı: AI her adımda öneri sunar, uzman kabul eder ya da değiştirir.
// Sonuç reklam hesabında DURAKLATILMIŞ olarak açılır; yayına alma ayrı bir onaydır.

const STEPS = ["Amaç", "Bütçe", "Hedefleme", "Reklamlar", "Kontrol"] as const;

const TYPES: Record<AdPlatform, string[]> = {
  google: ["Arama", "Performance Max", "Video (YouTube)", "Alışveriş"],
  meta: ["Advantage+ alışveriş", "Manuel satış", "Potansiyel müşteri", "Erişim / bilinirlik"],
};
const BIDS: Record<AdPlatform, string[]> = {
  google: ["Dönüşümleri artır", "Hedef EBM", "Hedef ROAS", "Tıklamaları artır"],
  meta: ["En yüksek hacim", "Dönüşüm başı maliyet hedefi", "ROAS hedefi", "Teklif sınırı"],
};

function FieldLabel({ ai, children }: { ai: boolean; children: ReactNode }) {
  return (
    <span className="flex items-center text-sm font-medium">
      {children}
      {ai ? <span className="ml-1.5 rounded bg-primary/10 px-1 text-[10px] font-semibold text-primary">AI</span> : null}
    </span>
  );
}

function NewCampaignWizard({ open, onClose, platform, brandName, onCreate }: { open: boolean; onClose: () => void; platform: AdPlatform; brandName: string; onCreate: (text: string) => void }) {
  const blank = {
    name: `${brandName} · Yılbaşı satış`,
    objective: "Satış",
    type: TYPES[platform][0],
    budget: 400,
    start: "2026-12-15",
    end: "2026-12-31",
    bid: BIDS[platform][0],
    location: "Türkiye",
    ages: "18-65+",
    audience: "",
    exclude: "",
    headline: "",
    text: "",
    url: "https://nolimitra.com/kis-koleksiyonu/",
  };
  type Form = typeof blank;
  type Key = keyof Form;
  const [step, setStep] = useState(0);
  const [f, setF] = useState(blank);
  const [aiKeys, setAiKeys] = useState<Set<Key>>(new Set());
  const [checked, setChecked] = useState(false);
  const set = (k: Key, v: string | number) => {
    setF((prev) => ({ ...prev, [k]: v }));
    setAiKeys((prev) => {
      const n = new Set(prev);
      n.delete(k);
      return n;
    });
  };
  const fill = (patch: Partial<Form>) => {
    setF((prev) => ({ ...prev, ...patch }));
    setAiKeys((prev) => new Set([...prev, ...(Object.keys(patch) as Key[])]));
  };

  const draft: Partial<Form> = {
    objective: "Satış",
    type: TYPES[platform][platform === "google" ? 1 : 0],
    budget: 600,
    bid: BIDS[platform][0],
    location: "Türkiye · İstanbul, Ankara, İzmir +%20",
    ages: "25-44",
    audience: platform === "google" ? "kış montu, yün triko, kaban, yılbaşı hediye" : "Siteyi ziyaret edenler + benzer kitle %1",
    exclude: platform === "google" ? "ücretsiz, ikinci el, nasıl yapılır, dikiş, kalıp" : "Son 30 günde satın alanlar",
    headline: "Kışa Hazır: Yılbaşına Özel %20 İndirim",
    text: "Yeni sezon montlar ve trikolar, 24 saatte kargoda. Yılbaşına kadar %20 indirim.",
  };

  function answer(q: string): AiReply {
    const t = q.toLocaleLowerCase("tr");
    if (t.includes("taslak") || t.includes("doldur") || t.includes("hepsi")) {
      return {
        text: `Hesabın son 90 gününe göre bir taslak hazırladım:\n• ${draft.type}, satış amacı\n• Günlük ${money(600)}, ilk hafta hacim stratejisi\n• 25-44 yaş, üç büyük şehre %20 artış\n• Başlık ve metin önerisi\n\nForma işlersem adım adım kontrol edip ilerlersin; hiçbir şey hesaba gitmez.`,
        actions: [{ label: "Taslağı forma işle", run: () => { fill(draft); setStep(0); } }],
      };
    }
    if (t.includes("bütçe") || t.includes("ne kadar")) {
      return { text: "Öğrenme aşamasını geçmek için haftada ~50 dönüşüm gerekiyor. Dönüşüm başı ~₺290 ile günlük ₺600 öneriyorum; daha azı öğrenmeyi uzatır. İlk 7 gün hedef ROAS koymadan hacim stratejisiyle başlayalım.", actions: [{ label: "Bütçe ve teklifi forma işle", run: () => { fill({ budget: 600, bid: BIDS[platform][0] }); setStep(1); } }] };
    }
    if (t.includes("hedef") || t.includes("kitle") || t.includes("kim")) {
      return { text: "Satışların %71'i 25-44 yaştan, %58'i İstanbul, Ankara ve İzmir'den geliyor. Bu üç şehre %20 teklif artışı ve son 30 günde satın alanları hariç tutmayı öneriyorum.", actions: [{ label: "Hedeflemeyi forma işle", run: () => { fill({ ages: draft.ages, location: draft.location, audience: draft.audience, exclude: draft.exclude }); setStep(2); } }] };
    }
    if (t.includes("başlık") || t.includes("metin") || t.includes("reklam")) {
      return { text: "Başlık: \"Kışa Hazır: Yılbaşına Özel %20 İndirim\"\nMetin: \"Yeni sezon montlar ve trikolar, 24 saatte kargoda. Yılbaşına kadar %20 indirim.\"\n\nKreatif olarak Stüdyo'daki \"kış kombin\" carousel'ini öneririm; organikte en çok kaydedilen içerik.", actions: [{ label: "Metinleri forma işle", run: () => { fill({ headline: draft.headline, text: draft.text }); setStep(3); } }] };
    }
    if (t.includes("tür") || t.includes("amaç")) {
      return { text: `Son 90 günde ${draft.type} en düşük dönüşüm başı maliyeti verdi. Satış amacı için bu türü öneriyorum.`, actions: [{ label: "Türü forma işle", run: () => { fill({ objective: "Satış", type: draft.type }); setStep(0); } }] };
    }
    return { text: "Bunu not aldım. Bütçe, hedefleme, kampanya türü ya da reklam metni hakkında sorabilirsin; önerimi forma işleyebilirim, sen de kontrol edip ilerlersin." };
  }

  const checks = [
    { ok: true, text: platform === "google" ? "Google Ads dönüşüm etiketi aktif" : "Meta pikseli ve Conversions API aktif" },
    { ok: f.budget >= 500, text: f.budget >= 500 ? "Bütçe öğrenme için yeterli" : "Bütçe düşük: en az ₺500 önerilir" },
    { ok: Boolean(f.audience), text: f.audience ? "Hedefleme tanımlı" : "Hedefleme eksik" },
    { ok: Boolean(f.headline && f.text), text: f.headline && f.text ? "Başlık ve metin hazır" : "Başlık ve metin eksik" },
    { ok: !/garanti|en iyi|%100/i.test(f.text + f.headline), text: "Reklam politikası ön kontrolü" },
  ];
  const ready = checks.every((c) => c.ok) && checked;
  const quick = [["Taslağı sen doldur", "Kampanya türü ne olsun?"], ["Bütçe ne kadar olmalı?"], ["Kimi hedefleyelim?"], ["Başlık ve metin yaz"], ["Taslağı sen doldur"]][step];

  const input = (k: Key) => cn("h-10 w-full rounded-lg border bg-background px-3 text-sm", aiKeys.has(k) && "border-primary/50 bg-primary/5");
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Yeni ${AD_PLATFORM_LABEL[platform]} kampanyası`}
      subtitle="Kampanya hesapta duraklatılmış açılır."
      footer={
        <>
          <button type="button" onClick={() => (step ? setStep(step - 1) : onClose())} className="mr-auto h-9 rounded-xl px-3 text-sm text-muted-foreground hover:bg-muted">
            {step ? "Geri" : "Vazgeç"}
          </button>
          {step < STEPS.length - 1 ? (
            <button type="button" onClick={() => setStep(step + 1)} className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
              {STEPS[step + 1]} adımına geç <ArrowRight className="size-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              disabled={!ready}
              onClick={() => {
                onCreate(`Yeni kampanya "${f.name}" (${f.type}, günlük ${money(f.budget)}) duraklatılmış olarak oluşturulacak`);
                setStep(0);
                setChecked(false);
                onClose();
              }}
              className="h-9 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-40"
            >
              Duraklatılmış olarak oluştur
            </button>
          )}
        </>
      }
    >
      <div className="grid h-full min-h-0 lg:grid-cols-[360px_1fr]">
        <aside className="flex min-h-0 flex-col border-b bg-muted/30 lg:border-r lg:border-b-0">
          <p className="flex items-center gap-1.5 border-b px-4 py-3 text-sm font-semibold">
            <Sparkles className="size-4 text-primary" aria-hidden="true" /> AI ile kur
          </p>
          <AiChat
            className="min-h-0 flex-1"
            intro={{ text: `Merhaba. ${brandName} için ${AD_PLATFORM_LABEL[platform]} kampanyasını birlikte kuralım. İstersen hesabın verisine göre bütün formu ben doldurayım; sen her adımı kontrol edip ilerlersin.`, actions: [{ label: "Taslağı forma işle", run: () => { fill(draft); setStep(0); } }] }}
            quick={quick}
            answer={answer}
          />
        </aside>

        <div className="flex min-h-0 flex-col">
          <ol className="flex gap-1 overflow-x-auto border-b px-6 py-3">
            {STEPS.map((s, i) => (
              <li key={s} className="flex items-center">
                <button type="button" onClick={() => setStep(i)} className={cn("flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm whitespace-nowrap", i === step ? "bg-primary/10 font-semibold text-primary" : "text-muted-foreground hover:bg-muted")}>
                  <span className={cn("grid size-5 place-items-center rounded-full text-xs font-semibold", i < step ? "bg-good text-white" : i === step ? "bg-primary text-primary-foreground" : "bg-muted")}>{i < step ? <Check className="size-3" /> : i + 1}</span>
                  {s}
                </button>
                {i < STEPS.length - 1 ? <span className="mx-1 h-px w-4 bg-border" /> : null}
              </li>
            ))}
          </ol>
          <div className="grid flex-1 content-start gap-5 overflow-y-auto p-6">
            {aiKeys.size ? (
              <p className="rounded-lg bg-primary/5 px-3 py-2 text-sm text-primary">
                <span className="font-semibold">AI</span> etiketli alanları AI doldurdu. Kontrol et, gerekirse değiştir.
              </p>
            ) : null}
            {step === 0 ? (
              <>
                <label className="grid gap-1.5"><FieldLabel ai={aiKeys.has("name")}>Kampanya adı</FieldLabel><input className={input("name")} value={f.name} onChange={(e) => set("name", e.target.value)} /></label>
                <div className="grid gap-1.5">
                  <FieldLabel ai={aiKeys.has("objective")}>Amaç</FieldLabel>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {["Satış", "Potansiyel müşteri", "Trafik", "Bilinirlik"].map((o) => (
                      <button key={o} type="button" onClick={() => set("objective", o)} className={cn("rounded-xl border px-3 py-3 text-sm", f.objective === o ? "border-primary bg-primary/5 font-semibold text-primary" : "hover:bg-muted")}>
                        {o}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="grid gap-1.5">
                  <FieldLabel ai={aiKeys.has("type")}>Kampanya türü</FieldLabel>
                  <select className={input("type")} value={f.type} onChange={(e) => set("type", e.target.value)}>
                    {TYPES[platform].map((t) => <option key={t}>{t}</option>)}
                  </select>
                </label>
              </>
            ) : null}
            {step === 1 ? (
              <>
                <div className="grid gap-1.5">
                  <FieldLabel ai={aiKeys.has("budget")}>Günlük bütçe</FieldLabel>
                  <div className={cn("w-fit rounded-xl", aiKeys.has("budget") && "ring-2 ring-primary/30")}>
                    <Stepper value={f.budget} onChange={(v) => set("budget", v)} />
                  </div>
                  <span className="text-sm text-muted-foreground">Aylık en fazla ~{money(f.budget * 30.4)}</span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-1.5"><FieldLabel ai={aiKeys.has("start")}>Başlangıç</FieldLabel><input type="date" className={input("start")} value={f.start} onChange={(e) => set("start", e.target.value)} /></label>
                  <label className="grid gap-1.5"><FieldLabel ai={aiKeys.has("end")}>Bitiş</FieldLabel><input type="date" className={input("end")} value={f.end} onChange={(e) => set("end", e.target.value)} /></label>
                </div>
                <label className="grid gap-1.5">
                  <FieldLabel ai={aiKeys.has("bid")}>Teklif stratejisi</FieldLabel>
                  <select className={input("bid")} value={f.bid} onChange={(e) => set("bid", e.target.value)}>
                    {BIDS[platform].map((t) => <option key={t}>{t}</option>)}
                  </select>
                </label>
              </>
            ) : null}
            {step === 2 ? (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-1.5"><FieldLabel ai={aiKeys.has("location")}>Konum</FieldLabel><input className={input("location")} value={f.location} onChange={(e) => set("location", e.target.value)} /></label>
                  <label className="grid gap-1.5"><FieldLabel ai={aiKeys.has("ages")}>Yaş</FieldLabel><input className={input("ages")} value={f.ages} onChange={(e) => set("ages", e.target.value)} /></label>
                </div>
                <label className="grid gap-1.5"><FieldLabel ai={aiKeys.has("audience")}>{platform === "google" ? "Anahtar kelimeler" : "Kitle"}</FieldLabel><input className={input("audience")} value={f.audience} onChange={(e) => set("audience", e.target.value)} /></label>
                <label className="grid gap-1.5"><FieldLabel ai={aiKeys.has("exclude")}>{platform === "google" ? "Negatif anahtar kelimeler" : "Hariç tutulanlar"}</FieldLabel><input className={input("exclude")} value={f.exclude} onChange={(e) => set("exclude", e.target.value)} /></label>
              </>
            ) : null}
            {step === 3 ? (
              <>
                <div className="grid gap-1.5">
                  <span className="text-sm font-medium">Kreatifler</span>
                  <div className="flex gap-2">
                    {[30, 250, 160].map((h, i) => (
                      <span key={h} className="relative aspect-[4/5] w-20 rounded-lg" style={{ background: `linear-gradient(135deg, oklch(0.8 0.09 ${h}), oklch(0.56 0.14 ${(h + 40) % 360}))` }}>
                        <span className="absolute bottom-1 left-1 rounded bg-black/40 px-1 text-[9px] text-white">Stüdyo {i + 1}</span>
                      </span>
                    ))}
                    <span className="grid aspect-[4/5] w-20 place-items-center rounded-lg border border-dashed text-xs text-muted-foreground">+ Ekle</span>
                  </div>
                </div>
                <label className="grid gap-1.5"><FieldLabel ai={aiKeys.has("headline")}>Başlık</FieldLabel><input className={input("headline")} value={f.headline} onChange={(e) => set("headline", e.target.value)} placeholder="AI'dan isteyebilirsin" /></label>
                <label className="grid gap-1.5"><FieldLabel ai={aiKeys.has("text")}>Metin</FieldLabel><textarea className={cn(input("text"), "h-auto py-2")} rows={3} value={f.text} onChange={(e) => set("text", e.target.value)} /></label>
                <label className="grid gap-1.5"><FieldLabel ai={aiKeys.has("url")}>Hedef URL</FieldLabel><input className={input("url")} value={f.url} onChange={(e) => set("url", e.target.value)} /></label>
              </>
            ) : null}
            {step === 4 ? (
              <>
                <dl className="grid gap-3 rounded-xl border p-4 text-sm sm:grid-cols-2">
                  {(
                    [
                      ["Ad", f.name, 0],
                      ["Tür / amaç", `${f.type} · ${f.objective}`, 0],
                      ["Bütçe", `${money(f.budget)} / gün · ${f.start} – ${f.end}`, 1],
                      ["Teklif", f.bid, 1],
                      ["Hedefleme", `${f.location} · ${f.ages} · ${f.audience || "–"}`, 2],
                      ["Hariç", f.exclude || "–", 2],
                      ["Başlık", f.headline || "–", 3],
                      ["URL", f.url, 3],
                    ] as const
                  ).map(([k, v, st]) => (
                    <div key={k} className="flex items-start justify-between gap-2">
                      <div>
                        <dt className="text-xs text-muted-foreground">{k}</dt>
                        <dd className="font-medium">{v}</dd>
                      </div>
                      <button type="button" onClick={() => setStep(st)} className="text-xs text-primary hover:underline">Düzenle</button>
                    </div>
                  ))}
                </dl>
                <ul className="grid gap-1.5">
                  {checks.map((c) => (
                    <li key={c.text} className="flex items-center gap-2 text-sm">
                      {c.ok ? <Check className="size-4 text-good" aria-label="uygun" /> : <TriangleAlert className="size-4 text-bad" aria-label="eksik" />}
                      <span className={c.ok ? "" : "font-medium text-bad"}>{c.text}</span>
                    </li>
                  ))}
                </ul>
                <label className="flex items-center gap-2 rounded-xl border p-3 text-sm">
                  <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} className="size-4 accent-[var(--primary)]" />
                  Bütün adımları kontrol ettim. Kampanya duraklatılmış açılsın, yayına almayı ayrıca onaylayacağım.
                </label>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </Modal>
  );
}
