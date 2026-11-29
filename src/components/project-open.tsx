"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createProject, createWorkspace } from "@/app/actions";
import { Field, Select } from "@/components/fields";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { idleState } from "@/lib/action-state";

type Company = { id: string; name: string };
type Brand = { id: string; name: string; companyId: string };
type Person = { id: string; name: string };
type Seat = { id: string; name: string; role: string };
type Space = {
  id: string;
  name: string;
  mine: string;
  members: Seat[];
};

const WS_ROLES = [
  { id: "admin", name: "Yönetici" },
  { id: "member", name: "Üye" },
  { id: "guest", name: "Okuyucu" },
];

const BOARD_ROLES = [
  { id: "admin", name: "Yönetici" },
  { id: "edit", name: "Yazma" },
  { id: "read", name: "Okuma" },
];

export function WorkspaceOpen({
  companies,
  brands,
  people,
  selfId,
}: {
  companies: Company[];
  brands: Brand[];
  people: Person[];
  selfId: string;
}) {
  const [open, setOpen] = useState(false);
  const [company, setCompany] = useState("");
  const [state, action, pending] = useActionState(createWorkspace, idleState);
  const router = useRouter();
  const went = useRef(false);
  const visible = brands.filter((brand) => !company || brand.companyId === company);
  const others = people.filter((person) => person.id !== selfId);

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

  return (
    <>
      <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        Yeni çalışma alanı
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading text-2xl">Çalışma alanı</DialogTitle>
            <p className="text-sm text-muted-foreground">Panolar bu alanın altında durur. Üyeler havuza yazılır, posta gitmez.</p>
          </DialogHeader>
          <form action={action} className="grid gap-4">
            <Field label="Ad">
              <Input name="name" required autoFocus placeholder="Nora Kozmetik" aria-label="Çalışma alanı adı" />
            </Field>
            <Field label="Tanım">
              <Textarea name="description" placeholder="Bu alan hangi iş için" aria-label="Tanım" />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Firma">
                <Select name="company_id" value={company} onChange={(event) => setCompany(event.target.value)} aria-label="Firma">
                  <option value="">Ajansın kendi alanı</option>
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
            </div>
            <fieldset className="grid gap-2">
              <legend className="text-sm font-medium">İlk üyeler</legend>
              <p className="text-xs text-muted-foreground">Sen yönetici olarak yazılırın. Diğerleri havuza girer.</p>
              <ul className="grid max-h-48 gap-2 overflow-y-auto rounded-xl border p-2">
                {others.length === 0 ? <li className="text-sm text-muted-foreground">Ekipte başka kişi yok.</li> : null}
                {others.map((person) => (
                  <li key={person.id} className="grid grid-cols-[auto_1fr_auto] items-center gap-2 text-sm">
                    <input type="checkbox" name="member" value={person.id} aria-label={person.name} className="size-4" />
                    <span className="min-w-0 truncate">{person.name}</span>
                    <Select name={`role_${person.id}`} defaultValue="member" aria-label={`${person.name} rolü`} className="w-28">
                      {WS_ROLES.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                    </Select>
                  </li>
                ))}
              </ul>
            </fieldset>
            <div className="grid gap-3 sm:grid-cols-[1fr_9rem]">
              <Field label="Kayıtlı değilse e-posta">
                <Input name="email" type="email" placeholder="posta gitmez" aria-label="Davet e-postası" />
              </Field>
              <Field label="Rol">
                <Select name="invite_role" defaultValue="member" aria-label="Davet rolü">
                  {WS_ROLES.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            {state.error ? <p role="alert" className="text-sm text-destructive">{state.error}</p> : null}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Vazgeç
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? "Açılıyor…" : "Alanı aç"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function ProjectOpen({ spaces, selfId }: { spaces: Space[]; selfId: string }) {
  const openable = spaces.filter((space) => space.mine === "admin" || space.mine === "member");
  const [open, setOpen] = useState(false);
  const [spaceId, setSpaceId] = useState(openable[0]?.id ?? "");
  const [state, action, pending] = useActionState(createProject, idleState);
  const router = useRouter();
  const went = useRef(false);
  const space = openable.find((item) => item.id === spaceId) ?? openable[0];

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

  return (
    <>
      <Button type="button" onClick={() => setOpen(true)} disabled={openable.length === 0}>
        Yeni pano
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading text-2xl">Yeni pano</DialogTitle>
            <p className="text-sm text-muted-foreground">Alan seçilir. Üyeler o alanın havuzundan gelir.</p>
          </DialogHeader>
          {openable.length === 0 ? (
            <p className="text-sm text-muted-foreground">Pano açmak için üye olduğun bir çalışma alanı gerekir.</p>
          ) : (
            <form action={action} className="grid gap-4">
              <Field label="Çalışma alanı">
                <Select
                  name="workspace_id"
                  value={space?.id ?? ""}
                  onChange={(event) => setSpaceId(event.target.value)}
                  aria-label="Çalışma alanı"
                >
                  {openable.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Ad">
                <Input name="name" required placeholder="Marka çalışması" aria-label="Pano adı" />
              </Field>
              <Field label="Tanım">
                <Textarea name="description" placeholder="Bu panoda ne yürür" aria-label="Tanım" />
              </Field>
              <fieldset className="grid gap-2">
                <legend className="text-sm font-medium">Kim görür</legend>
                <label className="flex items-start gap-2 rounded-xl border p-3 text-sm">
                  <input type="radio" name="visibility" value="workspace" defaultChecked className="mt-1" />
                  <span>
                    <span className="block font-medium">Çalışma alanı</span>
                    <span className="text-muted-foreground">Üyeler görür. Okuyucular yalnız eklenirse görür.</span>
                  </span>
                </label>
                <label className="flex items-start gap-2 rounded-xl border p-3 text-sm">
                  <input type="radio" name="visibility" value="private" className="mt-1" />
                  <span>
                    <span className="block font-medium">Özel</span>
                    <span className="text-muted-foreground">Yalnız panodaki kişiler ve alan yöneticisi.</span>
                  </span>
                </label>
              </fieldset>
              <fieldset className="grid gap-2">
                <legend className="text-sm font-medium">Üyeler</legend>
                <ul className="grid max-h-48 gap-2 overflow-y-auto rounded-xl border p-2">
                  {(space?.members ?? []).filter((person) => person.id !== selfId).length === 0 ? (
                    <li className="text-sm text-muted-foreground">Havuzda senden başka kimse yok.</li>
                  ) : null}
                  {(space?.members ?? []).filter((person) => person.id !== selfId).map((person) => (
                    <li key={person.id} className="grid grid-cols-[auto_1fr_auto] items-center gap-2 text-sm">
                      <input type="checkbox" name="member" value={person.id} aria-label={person.name} className="size-4" />
                      <span className="min-w-0 truncate">
                        {person.name}
                        <span className="ml-1 text-xs text-muted-foreground">
                          {person.role === "admin" ? "yönetici" : person.role === "guest" ? "okuyucu" : "üye"}
                        </span>
                      </span>
                      <Select
                        name={`role_${person.id}`}
                        defaultValue={person.role === "guest" ? "read" : "edit"}
                        aria-label={`${person.name} pano rolü`}
                        className="w-28"
                        disabled={person.role === "guest"}
                      >
                        {(person.role === "guest" ? BOARD_ROLES.filter((item) => item.id === "read") : BOARD_ROLES).map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name}
                          </option>
                        ))}
                      </Select>
                    </li>
                  ))}
                </ul>
              </fieldset>
              {state.error ? <p role="alert" className="text-sm text-destructive">{state.error}</p> : null}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Vazgeç
                </Button>
                <Button type="submit" disabled={pending}>
                  {pending ? "Açılıyor…" : "Panoyu aç"}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
