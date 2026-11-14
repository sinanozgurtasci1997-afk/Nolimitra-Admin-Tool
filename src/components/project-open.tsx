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
    <form action={action} className="grid gap-2 rounded-2xl border bg-card p-3 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_auto] md:items-center">
      <Input name="name" placeholder="Proje adı, örneğin Marka Çalışması" aria-label="Proje adı" required autoFocus />
      <Select name="company_id" value={company} onChange={(event) => setCompany(event.target.value)} aria-label="Firma">
        <option value="">Firma yok</option>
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
      <Button type="submit" disabled={pending}>
        {pending ? "Açılıyor…" : "Aç"}
      </Button>
      {state.error ? (
        <p role="alert" className="text-sm text-destructive md:col-span-4">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
