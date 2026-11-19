"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createProject } from "@/app/actions";
import { Field, Select } from "@/components/fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { idleState } from "@/lib/action-state";

type Company = { id: string; name: string };
type Brand = { id: string; name: string; companyId: string };

export function ProjectOpen({
  companies,
  brands,
  companyId = "",
}: {
  companies: Company[];
  brands: Brand[];
  companyId?: string;
}) {
  const router = useRouter();
  const went = useRef(false);
  const [open, setOpen] = useState(false);
  const [company, setCompany] = useState(companyId);
  const [state, action, pending] = useActionState(createProject, idleState);
  const visible = brands.filter((brand) => !company || brand.companyId === company);

  useEffect(() => {
    if (pending) {
      went.current = true;
      return;
    }
    if (!went.current || !state.done || !state.go) return;
    went.current = false;
    const next = state.go;
    startTransition(() => router.push(next));
  }, [pending, router, state.done, state.go]);

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="h-9 rounded-full bg-primary px-4 text-sm text-primary-foreground">
        Yeni pano
      </button>
    );
  }

  return (
    <form action={action} className="grid w-full gap-3 rounded-2xl border bg-card p-4 sm:grid-cols-2">
      <div className="flex items-center justify-between sm:col-span-2">
        <h2 className="font-heading text-xl">Yeni pano</h2>
        <button type="button" onClick={() => setOpen(false)} className="text-sm text-muted-foreground">
          Vazgeç
        </button>
      </div>
      <Field label="Ad">
        <Input name="name" placeholder="Marka çalışması" aria-label="Pano adı" required autoFocus />
      </Field>
      <Field label="Tanım">
        <Input name="description" placeholder="Ne için açılıyor" aria-label="Tanım" />
      </Field>
      <Field label="Firma">
        <Select name="company_id" value={company} onChange={(event) => setCompany(event.target.value)} aria-label="Firma">
          <option value="">Ajans işi</option>
          {companies.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Marka">
        <Select key={company} name="brand_id" defaultValue="" aria-label="Marka">
          <option value="">Yok</option>
          {visible.map((brand) => (
            <option key={brand.id} value={brand.id}>
              {brand.name}
            </option>
          ))}
        </Select>
      </Field>
      <div className="flex items-center gap-3 sm:col-span-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Açılıyor…" : "Aç"}
        </Button>
        {state.error ? (
          <p role="alert" className="text-sm text-destructive">
            {state.error}
          </p>
        ) : null}
      </div>
    </form>
  );
}
