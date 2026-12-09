import { Mail, MessageSquare } from "lucide-react";
import { Card, PageHead } from "@/components/portal/ui";
import { loadBrand, type BrandParams } from "@/lib/portal/route";

export const instant = false;

export default async function Support({ params }: { params: BrandParams }) {
  await loadBrand(params);
  return (
    <div className="grid max-w-3xl gap-6">
      <PageHead title="Destek" lead="Sorunuz ya da isteğiniz için temsilcinize yazın. Talepleriniz ekibimizin panosuna kart olarak düşer." />
      <Card title="Temsilciniz">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-full bg-primary/10 text-sm font-semibold text-primary">NT</span>
          <div>
            <p className="text-sm font-medium">Nolimitra temsilcisi</p>
            <p className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Mail className="size-3.5" aria-hidden="true" /> Faz 1&apos;de gerçek temsilci bilgisi gelecek
            </p>
          </div>
        </div>
      </Card>
      <Card title="Yeni talep">
        <form className="grid gap-3">
          <label className="grid gap-1.5 text-sm">
            <span className="text-xs text-muted-foreground">Konu</span>
            <input disabled placeholder="Örn. yeni kampanya için görsel" className="h-10 rounded-xl border bg-background px-3 text-sm" />
          </label>
          <label className="grid gap-1.5 text-sm">
            <span className="text-xs text-muted-foreground">Mesaj</span>
            <textarea disabled rows={4} className="rounded-xl border bg-background px-3 py-2 text-sm" />
          </label>
          <button type="button" disabled className="inline-flex h-10 w-fit items-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-60">
            <MessageSquare className="size-4" aria-hidden="true" /> Gönder
          </button>
          <p className="text-xs text-muted-foreground">Örnek ekran · Talep gönderimi Faz 1&apos;de açılacak.</p>
        </form>
      </Card>
    </div>
  );
}
