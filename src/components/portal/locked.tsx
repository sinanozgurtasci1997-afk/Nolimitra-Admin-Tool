import { Lock } from "lucide-react";

export function LockedModule({ name }: { name: string }) {
  return (
    <section className="mx-auto grid max-w-md justify-items-center gap-3 rounded-2xl border bg-card px-6 py-12 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-muted text-muted-foreground">
        <Lock className="size-5" aria-hidden="true" />
      </span>
      <h1 className="text-lg font-semibold">{name} bu marka için kapalı</h1>
      <p className="text-sm leading-6 text-muted-foreground">Bu hizmeti açmak için Nolimitra temsilcinize yazın. Açıldığında verileriniz buraya gelir.</p>
    </section>
  );
}
