"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { linkProject, removeProjectMember, saveInvite, setMemberRole, unlinkProject } from "@/app/actions";

const ROLES = [
  { id: "admin", name: "Yönetici" },
  { id: "edit", name: "Yazma" },
  { id: "read", name: "Okuma" },
] as const;

export function BoardAccess({
  projectId,
  role,
  members,
  invites,
  links,
  choices,
}: {
  projectId: string;
  role: "admin" | "edit" | "read";
  members: { id: string; name: string; role: string }[];
  invites: { id: string; email: string; role: string; status: string }[];
  links: { id: string; name: string }[];
  choices: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [, start] = useTransition();
  const [email, setEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("edit");
  const [other, setOther] = useState("");
  const [error, setError] = useState("");
  const admin = role === "admin";
  const writer = role === "admin" || role === "edit";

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
      else router.refresh();
    });
  }

  return (
    <div className="grid gap-4">
      {links.length || writer ? (
        <div className="flex flex-wrap items-center gap-2">
          {links.map((link) => (
            <span key={link.id} className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-sm">
              <a href={`/projeler/${link.id}`} className="hover:underline">{link.name}</a>
              {writer ? (
                <form action={run}>
                  <input type="hidden" name="action" value="unlink" />
                  <input type="hidden" name="project_id" value={projectId} />
                  <input type="hidden" name="other_id" value={link.id} />
                  <button type="submit" className="text-muted-foreground" aria-label="Bağı kaldır">×</button>
                </form>
              ) : null}
            </span>
          ))}
          {writer ? (
            <form action={run} className="flex gap-2">
              <input type="hidden" name="action" value="link" />
              <input type="hidden" name="project_id" value={projectId} />
              <select name="other_id" value={other} onChange={(event) => setOther(event.target.value)} className="h-8 rounded-full border bg-background px-2 text-sm">
                <option value="">Bağlı pano</option>
                {choices.filter((choice) => choice.id !== projectId && !links.some((link) => link.id === choice.id)).map((choice) => (
                  <option key={choice.id} value={choice.id}>{choice.name}</option>
                ))}
              </select>
              <button type="submit" disabled={!other} className="text-sm underline disabled:opacity-40">Bağla</button>
            </form>
          ) : null}
        </div>
      ) : null}
      {admin ? (
        <div className="rounded-2xl border bg-card p-4">
          <p className="text-sm font-medium">Üyeler</p>
          <ul className="mt-2 divide-y">
            {members.map((member) => (
              <li key={member.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                <span>{member.name}</span>
                <span className="flex items-center gap-2">
                  <form action={run}>
                    <input type="hidden" name="action" value="role" />
                    <input type="hidden" name="project_id" value={projectId} />
                    <input type="hidden" name="person_id" value={member.id} />
                    <select name="role" defaultValue={member.role} onChange={(event) => event.currentTarget.form?.requestSubmit()} className="h-8 rounded-full border bg-background px-2">
                      {ROLES.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                    </select>
                  </form>
                  <form action={run}>
                    <input type="hidden" name="action" value="remove" />
                    <input type="hidden" name="project_id" value={projectId} />
                    <input type="hidden" name="person_id" value={member.id} />
                    <button type="submit" className="text-muted-foreground">Çıkar</button>
                  </form>
                </span>
              </li>
            ))}
          </ul>
          {invites.filter((invite) => invite.status === "pending").map((invite) => (
            <p key={invite.id} className="mt-1 text-sm text-muted-foreground">{invite.email} · bekliyor</p>
          ))}
          <form action={run} className="mt-3 flex flex-wrap gap-2">
            <input type="hidden" name="action" value="invite" />
            <input type="hidden" name="project_id" value={projectId} />
            <input name="email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="E-posta" className="h-9 rounded-full border bg-background px-3 text-sm" />
            <select name="role" value={inviteRole} onChange={(event) => setInviteRole(event.target.value)} className="h-9 rounded-full border bg-background px-2 text-sm">
              {ROLES.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
            <button type="submit" className="h-9 rounded-full bg-primary px-3 text-sm text-primary-foreground">Kaydet</button>
          </form>
          {error ? <p className="mt-2 text-sm text-copper">{error}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
