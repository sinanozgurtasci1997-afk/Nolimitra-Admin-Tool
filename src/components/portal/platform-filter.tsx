import Link from "next/link";
import { PlatformMark } from "@/components/portal/media";
import type { SocialPlatform } from "@/lib/portal/sample";
import { cn } from "@/lib/utils";

const OPTIONS: { key: SocialPlatform; label: string }[] = [
  { key: "tumu", label: "Tümü" },
  { key: "instagram", label: "Instagram" },
  { key: "facebook", label: "Facebook" },
];

export function parsePlatform(v: string | string[] | undefined): SocialPlatform {
  const one = Array.isArray(v) ? v[0] : v;
  return one === "facebook" || one === "tumu" ? one : "instagram";
}

/** Sosyal panolarda platform seçimi; dönem filtresini korur. */
export function PlatformFilter({ base, current, query }: { base: string; current: SocialPlatform; query: Record<string, string> }) {
  return (
    <div className="flex rounded-xl bg-muted p-1" role="group" aria-label="Platform">
      {OPTIONS.map((o) => {
        const qs = new URLSearchParams({ ...query, platform: o.key }).toString();
        return (
          <Link
            key={o.key}
            href={`${base}?${qs}`}
            scroll={false}
            aria-current={current === o.key ? "true" : undefined}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium",
              current === o.key ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {o.key === "tumu" ? null : <PlatformMark platform={o.key} className="size-4 text-[8px]" />}
            {o.label}
          </Link>
        );
      })}
    </div>
  );
}
