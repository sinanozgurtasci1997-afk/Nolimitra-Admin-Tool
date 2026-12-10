import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Gate, PageFallback } from "@/components/bits";
import { AlertFeed, AlertRecipients, AlertRules } from "@/components/admin/alerts";
import { BrandPicker } from "@/components/admin/brand-picker";
import { withDesk } from "@/lib/gate";
import { alertFeed, alertRules } from "@/lib/portal/ops";
import { BRANDS } from "@/lib/portal/sample";
import { cn } from "@/lib/utils";

export const instant = false;
export const metadata = { title: "Uyarılar" };

type Search = Promise<{ sekme?: string; marka?: string }>;
const TABS = [
  { key: "son", label: "Son uyarılar" },
  { key: "kurallar", label: "Kurallar" },
  { key: "alicilar", label: "Alıcılar" },
] as const;

export default function Page({ searchParams }: { searchParams: Search }) {
  return (
    <div className="grid max-w-5xl gap-6">
      <div>
        <h1 className="font-heading text-4xl tracking-tight">Uyarılar</h1>
        <p className="mt-1 text-sm text-muted-foreground">ROAS düşüşü, bütçe tavanı, kopan bağlantı gibi durumlar e-posta, Slack ya da panelden bildirilir.</p>
      </div>
      <Suspense fallback={<PageFallback title="Uyarılar" head={false} />}>
        <Alerts searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Alerts({ searchParams }: { searchParams: Search }) {
  await connection();
  const result = await withDesk(async () => true);
  if (!result.viewer) return <Gate />;
  const { sekme = "son", marka } = await searchParams;
  const feed = alertFeed();
  const href = (t: string, m?: string) => `/uyarilar?sekme=${t}${m ? `&marka=${m}` : ""}`;
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <nav className="flex gap-1 rounded-xl border bg-card p-1" aria-label="Bölüm">
          {TABS.map((t) => (
            <Link key={t.key} href={href(t.key, marka)} aria-current={sekme === t.key ? "page" : undefined} className={cn("rounded-lg px-4 py-2 text-sm", sekme === t.key ? "bg-primary/10 font-semibold text-primary" : "text-muted-foreground hover:bg-muted")}>
              {t.label}
              {t.key === "son" ? <span className="ml-1.5 tabular-nums opacity-70">{feed.filter((a) => !a.read).length}</span> : null}
            </Link>
          ))}
        </nav>
        {sekme === "son" ? (
          <BrandPicker
            brands={BRANDS.map((b) => ({ slug: b.slug, name: b.name, sub: b.company, badge: feed.filter((a) => a.slug === b.slug && !a.read).length || undefined, href: href("son", b.slug) }))}
            current={marka ?? null}
            all={{ label: "Bütün markalar", href: href("son") }}
          />
        ) : null}
      </div>
      {sekme === "kurallar" ? (
        <AlertRules initial={alertRules()} brands={BRANDS.map((b) => ({ slug: b.slug, name: b.name }))} />
      ) : sekme === "alicilar" ? (
        <AlertRecipients />
      ) : (
        <AlertFeed key={marka ?? "all"} initial={feed.filter((a) => !marka || a.slug === marka)} />
      )}
    </div>
  );
}
