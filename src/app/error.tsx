"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <section className="mx-auto max-w-lg rounded-3xl border bg-card px-6 py-10">
      <h1 className="font-heading text-4xl tracking-tight">Masa açılamadı</h1>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">
        Kayıtlar okunurken bir sorun oldu. Yeniden deneyin.
      </p>
      <Button className="mt-5" type="button" onClick={() => reset()}>
        Yeniden dene
      </Button>
    </section>
  );
}
