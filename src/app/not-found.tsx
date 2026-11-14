import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto max-w-lg rounded-3xl border bg-card px-6 py-10">
      <h1 className="font-heading text-4xl tracking-tight">Bu kayıt yok</h1>
      <p className="mt-3 text-sm text-muted-foreground">Silinmiş ya da hiç açılmamış olabilir.</p>
      <Link href="/" className="mt-5 inline-block text-sm underline">
        Özete dön
      </Link>
    </section>
  );
}
