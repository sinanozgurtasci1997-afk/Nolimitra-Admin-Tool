import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Gate, PageFallback } from "@/components/bits";
import { UndoButton } from "@/components/admin/small-actions";
import { Pill } from "@/components/portal/ui";
import { withDesk } from "@/lib/gate";
import { changeHistory, type Change } from "@/lib/portal/ops";
import { cn } from "@/lib/utils";

export const instant = false;
export const metadata = { title: "Değişiklik geçmişi" };

type Search = Promise<{ modul?: string; marka?: string }>;
const MODULES: Change["module"][] = ["Reklam", "SEO", "Sosyal", "Bağlantı", "Ayar"];

export default function Page({ searchParams }: { searchParams: Search }) {
  return (
    <div className="grid max-w-6xl gap-6">
      <div>
        <p className="text-[11px] tracking-[0.16em] text-muted-foreground uppercase">Yönetim</p>
        <h1 className="font-heading text-4xl tracking-tight">Değişiklik geçmişi</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Panelden reklam hesaplarına, sitelere ve sosyal hesaplara giden her değişiklik: kim, ne zaman, neyi neye çevirdi. Geri almak ters değişikliği onaya gönderir.
        </p>
      </div>
      <Suspense fallback={<PageFallback title="Geçmiş" head={false} />}>
        <History searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function History({ searchParams }: { searchParams: Search }) {
  await connection();
  const result = await withDesk(async () => true);
  if (!result.viewer) return <Gate />;
  const { modul, marka } = await searchParams;
  const all = changeHistory();
  const brands = [...new Set(all.map((c) => c.brand))];
  const rows = all.filter((c) => (!modul || c.module === modul) && (!marka || c.brand === marka));
  const href = (m?: string, b?: string) => {
    const p = new URLSearchParams();
    if (m) p.set("modul", m);
    if (b) p.set("marka", b);
    const s = p.toString();
    return `/gecmis${s ? `?${s}` : ""}`;
  };
  const chip = (on: boolean) => cn("rounded-full border px-3 py-1 text-xs", on ? "border-foreground bg-foreground text-background" : "bg-card hover:bg-muted");
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-1.5">
        <Link href={href(undefined, marka)} className={chip(!modul)}>Bütün modüller</Link>
        {MODULES.map((m) => (
          <Link key={m} href={href(m, marka)} className={chip(modul === m)}>{m}</Link>
        ))}
        <span className="mx-1 w-px bg-border" />
        <Link href={href(modul, undefined)} className={chip(!marka)}>Bütün markalar</Link>
        {brands.map((b) => (
          <Link key={b} href={href(modul, b)} className={chip(marka === b)}>{b}</Link>
        ))}
      </div>
      <section className="overflow-x-auto rounded-2xl border bg-card">
        <table className="w-full min-w-[900px] text-sm">
          <thead>
            <tr className="border-b bg-muted/50 text-left text-xs text-muted-foreground">
              <th className="px-5 py-2.5 font-medium">Zaman</th>
              <th className="px-3 py-2.5 font-medium">Kim</th>
              <th className="px-3 py-2.5 font-medium">Marka · yer</th>
              <th className="px-3 py-2.5 font-medium">Değişiklik</th>
              <th className="px-3 py-2.5 font-medium">Kaynak</th>
              <th className="px-5 py-2.5 text-right font-medium">İşlem</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((c) => (
              <tr key={c.id} className={cn(c.state === "geri alındı" && "opacity-60")}>
                <td className="px-5 py-3 text-xs whitespace-nowrap text-muted-foreground tabular-nums">{c.at}</td>
                <td className="px-3 py-3 whitespace-nowrap">{c.who}</td>
                <td className="px-3 py-3">
                  <p className="font-medium">{c.brand}</p>
                  <p className="text-xs text-muted-foreground">{c.module} · {c.platform}</p>
                </td>
                <td className="px-3 py-3">
                  <p>{c.what}</p>
                  <p className="mt-0.5 text-xs">
                    <span className="text-muted-foreground line-through">{c.before}</span>
                    <span className="mx-1.5 text-muted-foreground">→</span>
                    <span className="font-semibold">{c.after}</span>
                  </p>
                </td>
                <td className="px-3 py-3">
                  <Pill tone={c.source === "AI önerisi" ? "info" : c.source === "kural" ? "muted" : "warn"}>{c.source}</Pill>
                </td>
                <td className="px-5 py-3 text-right">{c.module === "Bağlantı" || c.who === "Sistem" ? <span className="text-xs text-muted-foreground">–</span> : <UndoButton initial={c.state} />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <p className="text-xs text-muted-foreground">Örnek veri · Faz 1&apos;de her kayıt veritabanına yazılır, reklam API&apos;lerinin dönüşüyle birlikte saklanır.</p>
    </div>
  );
}
