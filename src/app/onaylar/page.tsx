import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { ArrowRight, Clock } from "lucide-react";
import { Gate, PageFallback } from "@/components/bits";
import { ApprovalQueue, type QueueItem } from "@/components/admin/approval-queue";
import { RemindButton } from "@/components/admin/small-actions";
import { Pill } from "@/components/portal/ui";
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

type Search = Promise<{ tur?: string; marka?: string }>;

export default function Page({ searchParams }: { searchParams: Search }) {
  return (
    <div className="grid max-w-5xl gap-6">
      <div>
        <p className="text-[11px] tracking-[0.16em] text-muted-foreground uppercase">Müşteri markaları</p>
        <h1 className="font-heading text-4xl tracking-tight">Onaylar</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Bütün markalarda onay bekleyen her şey tek kuyrukta: reklam önerileri ve SEO değişiklikleri uzman onayında, sosyal gönderiler müşteri onayında. 48 saati geçenler kırmızı.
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
                {t.label} <span className="tabular-nums opacity-70">{n}</span>
              </Link>
            );
          })}
        </nav>
        <div className="flex flex-wrap gap-1.5">
          <Link href={q({ marka: undefined })} className={cn("rounded-full border px-3 py-1 text-xs", !marka ? "border-foreground bg-foreground text-background" : "bg-card hover:bg-muted")}>
            Bütün markalar
          </Link>
          {BRANDS.map((b) => (
            <Link key={b.slug} href={q({ marka: b.slug })} className={cn("rounded-full border px-3 py-1 text-xs", marka === b.slug ? "border-foreground bg-foreground text-background" : "bg-card hover:bg-muted")}>
              {b.name}
            </Link>
          ))}
        </div>
      </div>

      {tur === "seo" ? (
        <ApprovalQueue items={seoItems} />
      ) : (
        <ul className="grid gap-2.5">
          {items.map((a) => (
            <li key={a.id} className={cn("flex flex-wrap items-center gap-4 rounded-2xl border bg-card p-4", a.hours >= 48 && "border-bad/30")}>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Pill tone="info">{KIND_LABEL[a.kind]}</Pill>
                  {a.platform && a.kind === "reklam" ? <Pill>{a.platform}</Pill> : null}
                  <span className="text-xs font-medium">{a.brand.name}</span>
                  <span className={cn("ml-1 inline-flex items-center gap-1 text-xs tabular-nums", a.hours >= 48 ? "font-semibold text-bad" : "text-muted-foreground")}>
                    <Clock className="size-3" aria-hidden="true" /> {hours(a.hours)}
                  </span>
                </div>
                <p className="mt-1 truncate text-sm font-semibold">{a.title}</p>
                <p className="truncate text-xs text-muted-foreground">{a.detail}</p>
              </div>
              <span className="text-xs text-muted-foreground">{a.waitingOn === "müşteri" ? "Müşteri onayında" : "Uzman onayında"}</span>
              {a.waitingOn === "müşteri" ? <RemindButton /> : null}
              <Link href={a.href} className="inline-flex h-8 items-center gap-1 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90">
                {a.kind === "reklam" ? "İncele" : a.kind === "seo" ? "Karar ver" : "Aç"} <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </li>
          ))}
          {!items.length ? <li className="rounded-2xl border border-dashed bg-card p-8 text-center text-sm text-muted-foreground">Bu filtrede bekleyen onay yok.</li> : null}
        </ul>
      )}
    </div>
  );
}
