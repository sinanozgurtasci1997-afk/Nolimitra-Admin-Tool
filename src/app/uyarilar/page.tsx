import { Suspense } from "react";
import { connection } from "next/server";
import { Gate, PageFallback } from "@/components/bits";
import { AlertFeed, AlertRules } from "@/components/admin/alerts";
import { withDesk } from "@/lib/gate";
import { alertFeed, alertRules } from "@/lib/portal/ops";

export const metadata = { title: "Uyarılar" };

export default function Page() {
  return (
    <div className="grid max-w-6xl gap-6">
      <div>
        <p className="text-[11px] tracking-[0.16em] text-muted-foreground uppercase">Yönetim</p>
        <h1 className="font-heading text-4xl tracking-tight">Uyarılar</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          ROAS düşüşü, bütçe tavanı, kopan bağlantı ya da bekleyen onay gibi durumlarda e-posta, Slack ya da panel bildirimi gider. Kuralları ve kanalları buradan yönetirsin.
        </p>
      </div>
      <Suspense fallback={<PageFallback title="Uyarılar" head={false} />}>
        <Alerts />
      </Suspense>
    </div>
  );
}

async function Alerts() {
  await connection();
  const result = await withDesk(async () => true);
  if (!result.viewer) return <Gate />;
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1.5fr_1fr]">
      <AlertRules initial={alertRules()} />
      <AlertFeed initial={alertFeed()} />
    </div>
  );
}
