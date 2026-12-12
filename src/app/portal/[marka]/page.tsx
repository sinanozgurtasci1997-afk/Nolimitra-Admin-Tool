import Link from "next/link";
import { notFound } from "next/navigation";
import { Lock } from "lucide-react";
import { TILES, type Tile } from "@/lib/portal/modules";
import { brandBySlug, type Brand } from "@/lib/portal/sample";
import { cn } from "@/lib/utils";

function badgeFor(tile: Tile, brand: Brand): { kind: "count"; value: number; label: string } | { kind: "dot"; label: string } | null {
  if (tile.key === "baglantilar") {
    const broken = brand.connections.filter((c) => c.state === "error" || c.state === "expiring").length;
    return broken ? { kind: "dot", label: `${broken} bağlantı ilgi bekliyor` } : null;
  }
  if (tile.key === "sosyal" && brand.modules.social) return { kind: "count", value: 3, label: "3 taslak onayınızı bekliyor" };
  if (tile.key === "isler") return { kind: "count", value: 2, label: "2 soru yanıtınızı bekliyor" };
  if (tile.key === "raporlar") return { kind: "count", value: 1, label: "1 yeni rapor" };
  return null;
}

// Örnek veriyle statik üretilir; parametre zaten generateStaticParams ile biliniyor.
export const instant = false;

export default async function PortalHome({ params }: { params: Promise<{ marka: string }> }) {
  const { marka } = await params;
  const brand = brandBySlug(marka);
  if (!brand) notFound();
  return (
    <div className="grid gap-12 py-6 md:py-12">
      <div className="text-center">
        <p className="text-sm text-muted-foreground">Hoş geldiniz</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight md:text-4xl">{brand.name} için hangi alana bakıyoruz?</h1>
      </div>

      <ul className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-7">
        {TILES.map((tile) => {
          const locked = tile.module ? !brand.modules[tile.module] : false;
          const badge = locked ? null : badgeFor(tile, brand);
          const Icon = tile.icon;
          return (
            <li key={tile.key}>
              <Link
                href={`/portal/${brand.slug}/${tile.href}`}
                className="group grid justify-items-center gap-3 text-center outline-none"
                title={locked ? "Bu hizmeti açmak için temsilcinize yazın" : undefined}
              >
                <span
                  className={cn(
                    "relative grid aspect-square w-full max-w-[150px] place-items-center rounded-2xl border bg-card shadow-[0_1px_3px_rgb(0_0_0/0.06)] transition",
                    locked ? "opacity-55" : "group-hover:-translate-y-0.5 group-hover:shadow-md group-focus-visible:ring-2 group-focus-visible:ring-ring",
                  )}
                >
                  <Icon className={cn("size-12", locked ? "text-muted-foreground" : tile.tone)} strokeWidth={1.6} aria-hidden="true" />
                  {locked ? (
                    <span className="absolute top-2.5 right-2.5 grid size-7 place-items-center rounded-full bg-muted text-muted-foreground">
                      <Lock className="size-3.5" aria-label="Kapalı" />
                    </span>
                  ) : null}
                  {badge?.kind === "count" ? (
                    <span className="absolute -top-2 -right-2 grid h-7 min-w-7 place-items-center rounded-full bg-primary px-2 text-xs font-semibold text-primary-foreground" aria-label={badge.label} title={badge.label}>
                      {badge.value}
                    </span>
                  ) : null}
                  {badge?.kind === "dot" ? (
                    <span className="absolute -top-1 -right-1 size-4 rounded-full border-2 border-card bg-bad" aria-label={badge.label} title={badge.label} />
                  ) : null}
                </span>
                <span className={cn("text-sm font-medium", locked && "text-muted-foreground")}>{tile.label}</span>
                {locked ? <span className="-mt-2 text-xs text-muted-foreground">Temsilcinize yazın</span> : null}
              </Link>
            </li>
          );
        })}
      </ul>

    </div>
  );
}
