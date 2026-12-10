import { Film, ImageIcon, Layers, Sparkles } from "lucide-react";
import type { PostType } from "@/lib/portal/sample";
import { cn } from "@/lib/utils";

const typeIcon = { reels: Film, carousel: Layers, image: ImageIcon, video: Film } as const;
export const TYPE_LABEL = { reels: "Reels", carousel: "Carousel", image: "Görsel", video: "Video" } as const;

/** Gerçek görsel gelene kadar post yerine renkli bir kare. */
export function MediaTile({ hue, type, caption, ai, className }: { hue: number; type: PostType | "video"; caption?: string; ai?: boolean; className?: string }) {
  const Icon = typeIcon[type];
  return (
    <div
      className={cn("relative aspect-square overflow-hidden rounded-xl", className)}
      style={{ background: `linear-gradient(135deg, oklch(0.78 0.09 ${hue}), oklch(0.58 0.13 ${(hue + 40) % 360}))` }}
      role="img"
      aria-label={caption ? `${TYPE_LABEL[type]}: ${caption}` : TYPE_LABEL[type]}
    >
      <Icon className="absolute top-2.5 right-2.5 size-4 text-white drop-shadow" aria-hidden="true" />
      {ai ? (
        <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-black/35 px-1.5 py-0.5 text-[10px] font-medium text-white">
          <Sparkles className="size-3" aria-hidden="true" /> AI
        </span>
      ) : null}
      {caption ? <p className="absolute inset-x-0 bottom-0 line-clamp-2 bg-gradient-to-t from-black/55 to-transparent p-2.5 pt-6 text-xs leading-4 font-medium text-white">{caption}</p> : null}
    </div>
  );
}

/** Marka ikonu yerine sade rozet: lucide marka ikonlarını taşımıyor. */
export function PlatformMark({ platform, className }: { platform: "instagram" | "facebook"; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-5 shrink-0 place-items-center rounded-md text-[10px] font-bold text-white",
        platform === "instagram" ? "bg-[linear-gradient(135deg,#f58529,#dd2a7b_50%,#8134af)]" : "bg-[#1877f2]",
        className,
      )}
    >
      {platform === "instagram" ? "IG" : "f"}
    </span>
  );
}

