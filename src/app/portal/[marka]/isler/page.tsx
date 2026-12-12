import { BrandBoard } from "@/components/board/brand-board";
import { PageHead } from "@/components/portal/ui";
import { brandBoard } from "@/lib/portal/board";
import { loadBrand, type BrandParams } from "@/lib/portal/route";

export const instant = false;

export default async function Works({ params }: { params: BrandParams }) {
  const brand = await loadBrand(params);
  return (
    <div className="grid gap-6">
      <PageHead title="İşlerimiz" lead="Sizin için yürüttüğümüz işler, kimin üzerinde olduğu ve sizden beklenenler." />
      <BrandBoard initial={brandBoard(brand)} mode="client" brandName={brand.name} />
    </div>
  );
}
