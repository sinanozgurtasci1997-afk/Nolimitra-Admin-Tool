"use client";

import { Fragment, useState } from "react";
import { Check } from "lucide-react";
import { PERMISSIONS, ROLE_PRESETS, TEAM_ROLES, type PermissionKey } from "@/lib/portal/ops";
import { cn } from "@/lib/utils";

/** Rol → yetki matrisi ve kişilere rol atama. Kayıt Faz 1'de mevcut ekip/yetki tablolarına bağlanır. */
export function RolesMatrix() {
  const [roles, setRoles] = useState(ROLE_PRESETS.map((r) => ({ ...r, perms: [...r.perms] as PermissionKey[] })));
  const [people, setPeople] = useState(TEAM_ROLES);
  const [dirty, setDirty] = useState(false);
  const groups = [...new Set(PERMISSIONS.map((p) => p.group))];

  function toggle(role: string, perm: PermissionKey) {
    if (role === "yonetici") return;
    setRoles((prev) => prev.map((r) => (r.key !== role ? r : { ...r, perms: r.perms.includes(perm) ? r.perms.filter((p) => p !== perm) : [...r.perms, perm] })));
    setDirty(true);
  }

  return (
    <div className="grid gap-6">
      <section className="overflow-x-auto rounded-2xl border bg-card">
        <table className="w-full min-w-[820px] text-sm">
          <thead>
            <tr className="border-b bg-muted/50 text-xs text-muted-foreground">
              <th className="px-5 py-2.5 text-left font-medium">Yetki</th>
              {roles.map((r) => (
                <th key={r.key} className="px-3 py-2.5 text-center font-medium">{r.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => (
              <Fragment key={g}>
                <tr className="bg-muted/20">
                  <td colSpan={roles.length + 1} className="px-5 pt-3 pb-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">{g}</td>
                </tr>
                {PERMISSIONS.filter((p) => p.group === g).map((p) => (
                  <tr key={p.key} className="border-t">
                    <td className="px-5 py-2.5">{p.label}</td>
                    {roles.map((r) => {
                      const on = r.perms.includes(p.key);
                      return (
                        <td key={r.key} className="px-3 py-2.5 text-center">
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={on}
                            aria-label={`${r.label}: ${p.label}`}
                            disabled={r.key === "yonetici"}
                            onClick={() => toggle(r.key, p.key)}
                            className={cn("mx-auto grid size-6 place-items-center rounded-md border transition", on ? "border-primary bg-primary text-primary-foreground" : "hover:border-primary", r.key === "yonetici" && "opacity-70")}
                          >
                            {on ? <Check className="size-4" /> : null}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </section>

      <section className="rounded-2xl border bg-card p-5">
        <h2 className="mb-3 text-sm font-semibold">Ekip ve roller</h2>
        <ul className="divide-y">
          {people.map((p, i) => (
            <li key={p.name} className="flex flex-wrap items-center gap-3 py-2.5">
              <span className="grid size-9 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                {p.name.split(" ").map((x) => x[0]).join("")}
              </span>
              <div className="min-w-40 flex-1">
                <p className="text-sm font-medium">{p.name}</p>
                <p className="text-xs text-muted-foreground">{p.title} · markalar: {p.brands}</p>
              </div>
              <select
                value={p.role}
                onChange={(e) => {
                  setPeople(people.map((x, j) => (j === i ? { ...x, role: e.target.value } : x)));
                  setDirty(true);
                }}
                className="h-9 rounded-lg border bg-background px-2 text-sm"
                aria-label={`${p.name} rolü`}
              >
                {roles.map((r) => (
                  <option key={r.key} value={r.key}>{r.label}</option>
                ))}
              </select>
            </li>
          ))}
        </ul>
      </section>
      <div className="flex items-center gap-3">
        <button type="button" disabled={!dirty} onClick={() => setDirty(false)} className="h-9 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-40">
          Kaydet
        </button>
        <span className="text-xs text-muted-foreground">Ajans yöneticisinin yetkileri kısıtlanamaz. Her rol değişikliği geçmişe yazılır.</span>
      </div>
    </div>
  );
}
