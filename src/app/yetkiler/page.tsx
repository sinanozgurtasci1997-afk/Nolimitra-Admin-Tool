import { Suspense } from "react";
import { connection } from "next/server";
import { Gate, PageFallback } from "@/components/bits";
import { RolesMatrix } from "@/components/admin/roles-matrix";
import { withDesk } from "@/lib/gate";

export const instant = false;
export const metadata = { title: "Roller ve yetkiler" };

export default function Page() {
  return (
    <div className="grid max-w-6xl gap-6">
      <div>
        <p className="text-[11px] tracking-[0.16em] text-muted-foreground uppercase">Yönetim</p>
        <h1 className="font-heading text-4xl tracking-tight">Roller ve yetkiler</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Kim reklamı yayına alabilir, kim bütçe değiştirebilir, kim yalnızca öneri görür. Yetkisi olmayan kişi değişikliği hazırlar, yetkili kişi onaylar.
        </p>
      </div>
      <Suspense fallback={<PageFallback title="Yetkiler" head={false} />}>
        <Body />
      </Suspense>
    </div>
  );
}

async function Body() {
  await connection();
  const result = await withDesk(async () => true);
  if (!result.viewer) return <Gate />;
  return <RolesMatrix />;
}
