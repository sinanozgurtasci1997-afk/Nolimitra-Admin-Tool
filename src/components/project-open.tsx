"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createProject } from "@/app/actions";
import { Select } from "@/components/fields";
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
    router.push(state.go);
  }, [pending, router, state.done, state.go]);

  return (
    <form action={action} className="grid gap-3 rounded-2xl border bg-card p-4">
      <div>
        <h2 className="font-heading text-xl">Yeni pano</h2>
        <p className="mt-1 text-sm text-muted-foreground">Ad ve kısa tanım. Listeler pano açılınca gelir.</p>
      </div>
      <Input name="name" placeholder="Pano adı" aria-label="Pano adı" required />
      <textarea
        name="description"
        rows={2}
        placeholder="Bu pano ne için?"
        aria-label="Tanım"
        className="w-full resize-none rounded-lg border bg-background px-3 py-2 text-sm outline-none"
      />
      <div className="grid gap-2 sm:grid-cols-2">
        <Select name="company_id" value={company} onChange={(event) => setCompany(event.target.value)} aria-label="Firma">
          <option value="">Ajans içi</option>
          {companies.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </Select>
        <Select key={company} name="brand_id" defaultValue="" aria-label="Marka">
          <option value="">Marka yok</option>
          {visible.map((brand) => (
            <option key={brand.id} value={brand.id}>
              {brand.name}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Açılıyor…" : "Panoyu aç"}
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
