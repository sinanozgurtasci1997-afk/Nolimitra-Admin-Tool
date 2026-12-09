import { Suspense } from "react";
import { connection } from "next/server";
import { Gate, PageFallback } from "@/components/bits";
import { ApprovalQueue, type QueueItem } from "@/components/admin/approval-queue";
import { withDesk } from "@/lib/gate";
import { BRANDS, metaRows } from "@/lib/portal/sample";

export const instant = false;
export const metadata = { title: "Onaylar" };

const KIND = { missing: "Eksik meta başlık", long: "Uzun meta başlık", duplicate: "Kopya meta başlık" } as const;

export default function Page() {
  return (
    <div className="grid max-w-4xl gap-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Müşteri portalı</p>
        <h1 className="font-heading text-4xl tracking-tight">SEO onayları</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          AI&apos;ın yazdığı meta başlık, açıklama ve alt metin önerileri siteye gitmeden önce burada uzman onayından geçer. Sosyal postları müşteri kendisi onaylar.
        </p>
      </div>
      <Suspense fallback={<PageFallback title="Onaylar" head={false} />}>
        <Queue />
      </Suspense>
    </div>
  );
}

async function Queue() {
  await connection();
  const result = await withDesk(async () => true);
  if (!result.viewer) return <Gate />;
  const brand = BRANDS[0];
  const items: QueueItem[] = metaRows()
    .filter((r) => r.status === "pending")
    .map((r) => ({ id: r.id, brand: brand.name, path: r.path, kind: KIND[r.issue], current: r.current, suggestion: r.suggestion }));
  return <ApprovalQueue items={items} />;
}
