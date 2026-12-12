import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { ArrowRight, Clock, Image as Instagram, Megaphone, Search } from "lucide-react";
import { Gate, PageFallback } from "@/components/bits";
import { ApprovalQueue, type QueueItem } from "@/components/admin/approval-queue";
import { RemindButton } from "@/components/admin/small-actions";
import { BrandPicker } from "@/components/admin/brand-picker";
import { withDesk } from "@/lib/gate";
import { approvals, type ApprovalKind } from "@/lib/portal/ops";
import { BRANDS, metaRows } from "@/lib/portal/sample";
import { cn } from "@/lib/utils";

export const instant = false;
export const metadata = { title: "Onaylar" };

const KIND = { missing: "Eksik meta başlık", long: "Uzun meta başlık", duplicate: "Kopya meta başlık" } as const;
const TABS: { key: "tumu" | ApprovalKind; label: string }[] = [
  { key: "tumu", label: "Tümü" },
  { key: "reklam", label: "Reklam" },
  { key: "seo", label: "SEO" },
  { key: "sosyal", label: "Sosyal" },
];
const KIND_LABEL: Record<ApprovalKind, string> = { seo: "SEO", sosyal: "Sosyal", reklam: "Reklam" };
const KIND_STYLE: Record<ApprovalKind, { bar: string; soft: string; icon: typeof Megaphone }> = {
  reklam: { bar: "bg-violet-500", soft: "bg-violet-500/10 text-violet-600", icon: Megaphone },
  seo: { bar: "bg-emerald-500", soft: "bg-emerald-500/10 text-emerald-700", icon: Search },
  sosyal: { bar: "bg-pink-500", soft: "bg-pink-500/10 text-pink-600", icon: Instagram },
};

type Search = Promise<{ tur?: string; marka?: string }>;

export default function Page({ searchParams }: { searchParams: Search }) {
  return (
    <div className="grid max-w-5xl gap-6">
      <div>
        <h1 className="font-heading text-4xl tracking-tight">Onaylar</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Bütün markalarda onay bekleyen her şey tek kuyrukta.
        </p>
      </div>
      <Suspense fallback={<PageFallback title="Onaylar" head={false} />}>
        <Queue searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function hours(h: number) {
  return h >= 24 ? `${Math.floor(h / 24)} gün ${h % 24} sa` : `${h} sa`;
}

async function Queue({ searchParams }: { searchParams: Search }) {
  await connection();
  const result = await withDesk(async () => true);
  if (!result.viewer) return <Gate />;
  const { tur = "tumu", marka } = await searchParams;
  const all = approvals();
  const items = all.filter((a) => (tur === "tumu" || a.kind === tur) && (!marka || a.brand.slug === marka));
  const late = all.filter((a) => a.hours >= 48).length;
  const q = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const t = "tur" in patch ? patch.tur : tur;
    const m = "marka" in patch ? patch.marka : marka;
    if (t && t !== "tumu") p.set("tur", t);
    if (m) p.set("marka", m);
    const s = p.toString();
    return `/onaylar${s ? `?${s}` : ""}`;
  };
  const seoItems: QueueItem[] = metaRows()
    .filter((r) => r.status === "pending")
    .map((r) => ({ id: r.id, brand: BRANDS[0].name, path: r.path, kind: KIND[r.issue], current: r.current, suggestion: r.suggestion }));

  return (
    <div className="grid gap-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Toplam bekleyen", all.length, ""],
          ["Uzman onayında", all.filter((a) => a.waitingOn === "uzman").length, ""],
          ["Müşteri onayında", all.filter((a) => a.waitingOn === "müşteri").length, ""],
          ["48 saati geçen", late, late ? "text-bad" : ""],
        ].map(([k, v, tone]) => (
          <div key={k as string} className="rounded-2xl border bg-card p-4">
            <p className="text-xs text-muted-foreground">{k}</p>
            <p className={cn("mt-1 text-2xl font-bold tabular-nums", tone as string)}>{v}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <nav className="flex gap-1 rounded-xl border bg-card p-1" aria-label="Tür">
          {TABS.map((t) => {
            const n = t.key === "tumu" ? all.length : all.filter((a) => a.kind === t.key).length;
            return (
              <Link key={t.key} href={q({ tur: t.key })} aria-current={tur === t.key ? "page" : undefined} className={cn("rounded-lg px-3 py-1.5 text-sm", tur === t.key ? "bg-primary/10 font-semibold text-primary" : "text-muted-foreground hover:bg-muted")}>
                {t.key !== "tumu" ? <span className={cn("mr-1.5 inline-block size-2 rounded-full", KIND_STYLE[t.key].bar)} /> : null}
                {t.label} <span className="tabular-nums opacity-70">{n}</span>
              </Link>
            );
          })}
        </nav>
        <BrandPicker
          brands={BRANDS.map((b) => ({ slug: b.slug, name: b.name, sub: b.company, badge: all.filter((x) => x.brand.slug === b.slug).length || undefined, href: q({ marka: b.slug }) }))}
          current={marka ?? null}
          all={{ label: "Bütün markalar", href: q({ marka: undefined }) }}
        />
      </div>

      {tur === "seo" ? (
        <ApprovalQueue items={seoItems} />
      ) : (
        <ul className="grid gap-2.5">
          {items.map((a) => {
            const K = KIND_STYLE[a.kind];
            const late = a.hours >= 48;
            return (
              <li key={a.id} className="relative flex flex-wrap items-center gap-4 overflow-hidden rounded-2xl border bg-card py-4 pr-4 pl-5 transition hover:shadow-sm">
                <span className={cn("absolute inset-y-0 left-0 w-1.5", K.bar)} aria-hidden="true" />
                <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", K.soft)}>
                  <K.icon className="size-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{a.title}</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">{a.brand.name}</span>
                    <span>·</span>
                    <span>{a.kind === "reklam" && a.platform ? a.platform : KIND_LABEL[a.kind]}</span>
                  </p>
                </div>
                <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium tabular-nums", late ? "bg-bad/10 text-bad" : "bg-muted text-muted-foreground")}>
                  <Clock className="size-3.5" aria-hidden="true" /> {hours(a.hours)}
                </span>
                <span className={cn("rounded-full px-2.5 py-1 text-xs font-medium", a.waitingOn === "müşteri" ? "bg-warn/20 text-warn-ink" : "bg-primary/10 text-primary")}>
                  {a.waitingOn === "müşteri" ? "Müşteride" : "Uzmanda"}
                </span>
                {a.waitingOn === "müşteri" ? <RemindButton /> : null}
                <Link href={a.href} className="inline-flex h-9 items-center gap-1 rounded-xl bg-primary px-3.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
                  {a.kind === "reklam" ? "İncele" : a.kind === "seo" ? "Karar ver" : "Aç"} <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
          {!items.length ? <li className="rounded-2xl border border-dashed bg-card p-8 text-center text-sm text-muted-foreground">Bu filtrede bekleyen onay yok.</li> : null}
        </ul>
      )}
    </div>
  );
}
