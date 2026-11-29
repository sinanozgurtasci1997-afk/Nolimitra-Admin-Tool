"use client";

import { startTransition, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  addWorkspaceMember,
  removeWorkspaceMember,
  saveWorkspaceInvite,
  setWorkspaceRole,
} from "@/app/actions";

const ROLES = [
  { id: "admin", name: "Yönetici" },
  { id: "member", name: "Üye" },
  { id: "guest", name: "Okuyucu" },
];

export function WorkspacePool({
  workspaceId,
  mine,
  members,
  invites,
  people,
}: {
  workspaceId: string;
  mine: string;
  members: { id: string; name: string; email: string; role: string }[];
  invites: { id: string; email: string; role: string; status: string }[];
  people: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [, start] = useTransition();
  const admin = mine === "admin";
  const outside = people.filter((person) => !members.some((member) => member.id === person.id));

  function run(form: FormData) {
    setError("");
    start(async () => {
      const action = String(form.get("action"));
      const result =
        action === "role" ? await setWorkspaceRole(form)
        : action === "remove" ? await removeWorkspaceMember(form)
        : action === "add" ? await addWorkspaceMember(form)
        : await saveWorkspaceInvite(form);
      if (result.error) setError(result.error);
      else {
        if (action === "invite") setEmail("");
        startTransition(() => router.refresh());
      }
    });
  }

  return (
    <div className="grid gap-6">
      <section className="grid gap-3 rounded-2xl border bg-card p-4">
        <h2 className="font-heading text-2xl">Havuz</h2>
        <ul className="grid gap-3">
          {members.map((member) => (
            <li key={member.id} className="flex flex-col gap-2 border-b pb-3 last:border-0 sm:flex-row sm:items-center sm:justify-between">
              <span className="min-w-0">
                <span className="block font-medium">{member.name}</span>
                <span className="block truncate text-sm text-muted-foreground">{member.email}</span>
              </span>
              {admin ? (
                <span className="flex items-center gap-2">
                  <form action={run} className="flex items-center gap-2">
                    <input type="hidden" name="action" value="role" />
                    <input type="hidden" name="workspace_id" value={workspaceId} />
                    <input type="hidden" name="person_id" value={member.id} />
                    <select
                      name="role"
                      defaultValue={member.role}
                      aria-label={`${member.name} rolü`}
                      onChange={(event) => event.currentTarget.form?.requestSubmit()}
                      className="h-10 rounded-lg border bg-background px-2 text-sm"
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
                    <input type="hidden" name="workspace_id" value={workspaceId} />
                    <input type="hidden" name="person_id" value={member.id} />
                    <button type="submit" className="h-10 px-2 text-sm text-muted-foreground">
                      Çıkar
                    </button>
                  </form>
                </span>
              ) : (
                <span className="text-sm text-muted-foreground">
                  {ROLES.find((item) => item.id === member.role)?.name ?? member.role}
                </span>
              )}
            </li>
          ))}
        </ul>
        {invites.map((invite) => (
          <p key={invite.id} className="text-sm text-muted-foreground">
            {invite.email} · bekliyor · posta gitmedi
          </p>
        ))}
      </section>
      {admin ? (
        <section className="grid gap-4 rounded-2xl border bg-card p-4">
          <h2 className="font-heading text-xl">Havuza al</h2>
          <form action={run} className="grid gap-3 sm:grid-cols-[1fr_9rem_auto] sm:items-end">
            <input type="hidden" name="action" value="add" />
            <input type="hidden" name="workspace_id" value={workspaceId} />
            <label className="grid gap-1.5 text-sm">
              <span className="font-medium">Ekip</span>
              <select name="person_id" required aria-label="Kişi" className="h-10 rounded-lg border bg-background px-2">
                <option value="">Seç</option>
                {outside.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1.5 text-sm">
              <span className="font-medium">Rol</span>
              <select name="role" defaultValue="member" aria-label="Rol" className="h-10 rounded-lg border bg-background px-2">
                {ROLES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="h-10 rounded-lg bg-primary px-3 text-sm text-primary-foreground">
              Kaydet
            </button>
          </form>
          <form action={run} className="grid gap-3 sm:grid-cols-[1fr_9rem_auto] sm:items-end">
            <input type="hidden" name="action" value="invite" />
            <input type="hidden" name="workspace_id" value={workspaceId} />
            <label className="grid gap-1.5 text-sm">
              <span className="font-medium">E-posta kaydı</span>
              <input
                name="email"
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Posta gitmez"
                aria-label="E-posta"
                className="h-10 rounded-lg border bg-background px-3 text-sm"
              />
            </label>
            <label className="grid gap-1.5 text-sm">
              <span className="font-medium">Rol</span>
              <select name="role" defaultValue="member" aria-label="Davet rolü" className="h-10 rounded-lg border bg-background px-2">
                {ROLES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="h-10 rounded-lg bg-primary px-3 text-sm text-primary-foreground">
              Kaydet
            </button>
          </form>
          {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
        </section>
      ) : (
        <p className="text-sm text-muted-foreground">Havuzu yönetici düzenler.</p>
      )}
    </div>
  );
}
