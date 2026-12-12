import { Bookmark, Eye, Heart, MessageCircle, Share2 } from "lucide-react";
import { compact, formatShort, nf } from "@/components/portal/charts";
import { MediaTile } from "@/components/portal/media";
import { PageHead, SampleNote } from "@/components/portal/ui";
import { loadBrand, type BrandParams } from "@/lib/portal/route";
import { posts } from "@/lib/portal/sample";

export const instant = false;

export default async function SocialPosts({ params }: { params: BrandParams }) {
  const brand = await loadBrand(params);
  const list = posts();
  const top = [...list].sort((a, b) => b.views - a.views).slice(0, 3).map((p) => p.id);
  return (
    <div className="grid gap-6">
      <PageHead title="Postlar" lead={`${brand.instagram} hesabındaki son ${list.length} post ve metrikleri. Vurgulananlar en çok görüntülenen üç post.`} right={<SampleNote />} />
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {list.map((p) => (
          <li key={p.id} className={`grid gap-3 rounded-2xl border bg-card p-3 ${top.includes(p.id) ? "ring-2 ring-primary/40" : ""}`}>
            <MediaTile hue={p.hue} type={p.type} caption={p.caption} ai={p.ai} />
            <div className="grid grid-cols-5 gap-1 text-xs text-muted-foreground tabular-nums">
              <span className="inline-flex items-center gap-1" title="Görüntülenme"><Eye className="size-3.5" aria-label="Görüntülenme" />{compact(p.views)}</span>
              <span className="inline-flex items-center gap-1" title="Beğeni"><Heart className="size-3.5" aria-label="Beğeni" />{nf.format(p.likes)}</span>
              <span className="inline-flex items-center gap-1" title="Yorum"><MessageCircle className="size-3.5" aria-label="Yorum" />{nf.format(p.comments)}</span>
              <span className="inline-flex items-center gap-1" title="Kaydetme"><Bookmark className="size-3.5" aria-label="Kaydetme" />{nf.format(p.saves)}</span>
              <span className="inline-flex items-center gap-1" title="Paylaşım"><Share2 className="size-3.5" aria-label="Paylaşım" />{nf.format(p.shares)}</span>
            </div>
            <p className="text-xs text-muted-foreground tabular-nums">{formatShort(p.date)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
