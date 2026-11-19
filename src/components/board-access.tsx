"use client";

import { startTransition, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { linkProject, removeProjectMember, saveInvite, setMemberRole, unlinkProject } from "@/app/actions";
import { warmHref } from "@/components/warm";

const ROLES = [
  { id: "admin", name: "Yönetici" },
  { id: "edit", name: "Yazma" },
  { id: "read", name: "Okuma" },
] as const;

type Section = "" | "yetki" | "bag";

export function BoardTitle({
  name,
  projectId,
  role,
  members,
  invites,
  links,
  choices,
}: {
  name: string;
  projectId: string;
  role: "admin" | "edit" | "read";
  members: { id: string; name: string; role: string }[];
  invites: { id: string; email: string; role: string; status: string }[];
  links: { id: string; name: string }[];
  choices: { id: string; name: string }[];
}) {
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);
  const [, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [section, setSection] = useState<Section>("");
  const [email, setEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("edit");
  const [other, setOther] = useState("");
  const [error, setError] = useState("");
  const admin = role === "admin";
  const writer = role === "admin" || role === "edit";
  const pending = invites.filter((invite) => invite.status === "pending");

  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("mousedown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function run(form: FormData) {
    setError("");
    start(async () => {
      const action = String(form.get("action"));
      const result =
        action === "role" ? await setMemberRole(form)
        : action === "remove" ? await removeProjectMember(form)
        : action === "invite" ? await saveInvite(form)
        : action === "link" ? await linkProject(form)
        : await unlinkProject(form);
      if (result.error) setError(result.error);
      else {
        if (action === "invite") setEmail("");
        startTransition(() => router.refresh());
      }
    });
  }

  return (
    <div ref={root} className="relative mt-1">
      <h1>
        <button
          type="button"
          aria-expanded={open}
          aria-haspopup="menu"
          onClick={() => {
            setOpen((value) => !value);
            setSection("");
          }}
          className="group inline-flex items-center gap-2 text-left font-heading text-4xl tracking-tight"
        >
          {name}
          <span className="text-lg text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">▾</span>
        </button>
      </h1>
      {open ? (
        <div className="absolute top-full left-0 z-30 mt-2 flex max-w-[calc(100vw-2rem)] flex-col items-start gap-2 sm:flex-row">
          <div role="menu" className="w-44 shrink-0 rounded-xl border bg-card p-1 shadow-xl">
            {admin ? (
              <MenuRow active={section === "yetki"} onClick={() => { setError(""); setSection("yetki"); }}>
                Yetki
              </MenuRow>
            ) : null}
            <MenuRow active={section === "bag"} onClick={() => { setError(""); setSection("bag"); }}>
              Bağlı panolar
            </MenuRow>
          </div>
          {section === "yetki" ? (
            <section className="w-80 max-w-full rounded-xl border bg-card p-3 shadow-xl">
              <ul className="grid gap-2">
                {members.map((member) => (
                  <li key={member.id} className="flex items-center justify-between gap-2 text-sm">
                    <span className="min-w-0 truncate">{member.name}</span>
                    <span className="flex shrink-0 items-center gap-2">
                      <form action={run}>
                        <input type="hidden" name="action" value="role" />
                        <input type="hidden" name="project_id" value={projectId} />
                        <input type="hidden" name="person_id" value={member.id} />
                        <select
                          name="role"
                          defaultValue={member.role}
                          aria-label={`${member.name} rolü`}
                          onChange={(event) => event.currentTarget.form?.requestSubmit()}
                          className="h-8 rounded-lg border bg-background px-2"
                        >
                          {ROLES.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name}
                            </option>
                          ))}
                        </select>
                      </form>
                      <form action={run}>
                        <input type="hidden" name="action" value="remove" />
                        <input type="hidden" name="project_id" value={projectId} />
                        <input type="hidden" name="person_id" value={member.id} />
                        <button type="submit" className="text-muted-foreground">
                          Çıkar
                        </button>
                      </form>
                    </span>
                  </li>
                ))}
              </ul>
              {pending.map((invite) => (
                <p key={invite.id} className="mt-2 text-sm text-muted-foreground">
                  {invite.email} · bekliyor
                </p>
              ))}
              <form action={run} className="mt-3 grid gap-2">
                <input type="hidden" name="action" value="invite" />
                <input type="hidden" name="project_id" value={projectId} />
                <input
                  name="email"
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="E-posta"
                  aria-label="E-posta"
                  className="h-9 rounded-lg border bg-background px-3 text-sm"
                />
                <div className="flex gap-2">
                  <select
                    name="role"
                    value={inviteRole}
                    onChange={(event) => setInviteRole(event.target.value)}
                    aria-label="Rol"
                    className="h-9 rounded-lg border bg-background px-2 text-sm"
                  >
                    {ROLES.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                  <button type="submit" className="h-9 rounded-lg bg-primary px-3 text-sm text-primary-foreground">
                    Kaydet
                  </button>
                </div>
              </form>
              {error ? <p className="mt-2 text-sm text-copper">{error}</p> : null}
            </section>
          ) : null}
          {section === "bag" ? (
            <section className="w-72 max-w-full rounded-xl border bg-card p-3 shadow-xl">
              {links.length === 0 ? <p className="text-sm text-muted-foreground">Bağlı pano yok.</p> : null}
              <ul className="grid gap-1">
                {links.map((link) => (
                  <li key={link.id} className="flex items-center justify-between gap-2 text-sm">
                    <Link
                      href={`/projeler/${link.id}`}
                      className="truncate hover:underline"
                      onMouseEnter={() => warmHref(`/projeler/${link.id}`, true)}
                    >
                      {link.name}
                    </Link>
                    {writer ? (
                      <form action={run}>
                        <input type="hidden" name="action" value="unlink" />
                        <input type="hidden" name="project_id" value={projectId} />
                        <input type="hidden" name="other_id" value={link.id} />
                        <button type="submit" className="text-muted-foreground" aria-label="Bağı kaldır">
                          ×
                        </button>
                      </form>
                    ) : null}
                  </li>
                ))}
              </ul>
              {writer ? (
                <form action={run} className="mt-3 grid gap-2">
                  <input type="hidden" name="action" value="link" />
                  <input type="hidden" name="project_id" value={projectId} />
                  <select
                    name="other_id"
                    value={other}
                    onChange={(event) => setOther(event.target.value)}
                    aria-label="Bağlanacak pano"
                    className="h-9 rounded-lg border bg-background px-2 text-sm"
                  >
                    <option value="">Pano seç</option>
                    {choices
                      .filter((choice) => choice.id !== projectId && !links.some((link) => link.id === choice.id))
                      .map((choice) => (
                        <option key={choice.id} value={choice.id}>
                          {choice.name}
                        </option>
                      ))}
                  </select>
                  <button type="submit" disabled={!other} className="justify-self-start text-sm underline disabled:opacity-40">
                    Bağla
                  </button>
                </form>
              ) : null}
              {error && section === "bag" ? <p className="mt-2 text-sm text-copper">{error}</p> : null}
            </section>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function MenuRow({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      role="menuitem"
      aria-current={active ? "true" : undefined}
      onClick={onClick}
      className={active ? "flex w-full rounded-lg bg-foreground px-2 py-1.5 text-left text-sm text-background" : "flex w-full rounded-lg px-2 py-1.5 text-left text-sm hover:bg-muted"}
    >
      {children}
    </button>
  );
}
