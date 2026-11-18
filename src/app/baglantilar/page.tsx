import { Suspense } from "react";
import { connection } from "next/server";
import { Gate } from "@/components/bits";
import { ConnectionBoard } from "@/components/connection-board";
import { withDesk } from "@/lib/gate";
import { listConnectionBoard } from "@/lib/queries";

export const instant = false;
export const metadata = { title: "Bağlantılar" };

export default function Page() {
  return (
    <div className="grid gap-6">
      <div>
        <h1 className="font-heading text-4xl tracking-tight">Bağlantılar</h1>
        <p className="mt-1 text-sm text-muted-foreground">Firma, sonra marka. Her markanın GA4, Meta ve diğer panelleri ayrı.</p>
      </div>
      <Suspense fallback={<div className="h-40 rounded-2xl bg-muted" aria-busy="true" />}>
        <ConnectionsPage />
      </Suspense>
    </div>
  );
}

async function ConnectionsPage() {
  await connection();
  const result = await withDesk(async () => listConnectionBoard());
  if (!result.viewer) return <Gate />;
  return <ConnectionBoard companies={result.data.companies} brands={result.data.brands} links={result.data.links} />;
}
