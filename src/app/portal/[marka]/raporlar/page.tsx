import { Download } from "lucide-react";
import { formatShort } from "@/components/portal/charts";
import { Card, PageHead, SampleNote } from "@/components/portal/ui";
import { loadBrand, type BrandParams } from "@/lib/portal/route";
import { reports, seoKpis, seoWork, socialKpis } from "@/lib/portal/sample";

export const instant = false;

const pct = (a: number, b: number) => `${a >= b ? "+" : "−"}%${Math.abs(Math.round(((a - b) / b) * 100))}`;

export default async function Reports({ params }: { params: BrandParams }) {
  const brand = await loadBrand(params);
  const seo = seoKpis(brand);
  const social = socialKpis(brand);
  const done = seoWork().filter((w) => w.status === "done" && w.date.startsWith("2026-11"));
  return (
    <div className="grid gap-6">
      <PageHead title="Raporlar" lead="Her ayın ilk iş günü hazırlanır; uzmanımızın notuyla birlikte." right={<SampleNote />} />
      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <Card title="Arşiv">
          <ul className="divide-y">
            {reports().map((r, i) => (
              <li key={r.month} className={`py-3 first:pt-0 last:pb-0 ${i === 0 ? "" : "opacity-80"}`}>
                <p className="text-sm font-medium">{r.title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{r.summary}</p>
              </li>
            ))}
          </ul>
        </Card>
        <article className="rounded-2xl border bg-card p-8 shadow-sm" aria-label="Kasım 2026 rapor önizlemesi">
          <header className="flex flex-wrap items-start justify-between gap-4 border-b pb-5">
            <div>
              <p className="text-xs text-muted-foreground">Nolimitra · Aylık rapor</p>
              <h2 className="mt-1 text-xl font-semibold">{brand.name} · Kasım 2026</h2>
            </div>
            <button type="button" disabled title="PDF Faz 2'de" className="inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-sm disabled:opacity-60">
              <Download className="size-4" aria-hidden="true" /> PDF indir
            </button>
          </header>
          <section className="mt-6 grid gap-2">
            <h3 className="text-sm font-semibold">Uzman notu</h3>
            <p className="text-sm leading-6 text-muted-foreground">
              Organik tıklamalar büyümeye devam ediyor; fiyat sayfasındaki düşüş için içerik güncellemesi Aralık önceliği. Instagram&apos;da reels formatı
              carousel&apos;in iki katı erişim alıyor, Aralık takviminde reels payını artırıyoruz.
            </p>
          </section>
          <section className="mt-6 grid gap-3 sm:grid-cols-4">
            {[seo[0], seo[2], social[0], social[1]].map((k) => (
              <div key={k.label} className="rounded-xl bg-muted/60 p-3">
                <p className="text-xs text-muted-foreground">{k.label}</p>
                <p className="mt-1 text-lg font-semibold tabular-nums">{k.unit === "pos" ? k.value.toLocaleString("tr-TR") : k.value.toLocaleString("tr-TR")}</p>
                <p className="text-xs text-muted-foreground tabular-nums">{k.unit === "pos" ? `önceki ${k.previous.toLocaleString("tr-TR")}` : pct(k.value, k.previous)}</p>
              </div>
            ))}
          </section>
          <section className="mt-6 grid gap-2">
            <h3 className="text-sm font-semibold">Bu ay yapılanlar</h3>
            <ul className="grid gap-1.5 text-sm">
              {done.map((w) => (
                <li key={w.title} className="flex justify-between gap-3">
                  <span>{w.title}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">{formatShort(w.date)}</span>
                </li>
              ))}
            </ul>
          </section>
        </article>
      </div>
    </div>
  );
}
