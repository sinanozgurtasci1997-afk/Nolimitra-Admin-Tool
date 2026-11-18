import "server-only";

import { sql } from "@/lib/db";

export type BoardRole = "admin" | "edit" | "read";

export function isBoardRole(value: string): value is BoardRole {
  return value === "admin" || value === "edit" || value === "read";
}

export async function boardRole(
  personId: string | null,
  studioRole: string | null,
  projectId: string,
): Promise<BoardRole | null> {
  if (personId) {
    const rows = await sql<{ role: string }>(
      "select role from project_members where project_id = $1 and person_id = $2",
      [projectId, personId],
    );
    if (rows[0] && isBoardRole(rows[0].role)) return rows[0].role;
  }
  if (studioRole === "lead") return "read";
  return null;
}

export function canWrite(role: BoardRole | null): boolean {
  return role === "admin" || role === "edit";
}

export function visibleProjectSql(personParam: string, roleParam: string): string {
  return `(
    $${roleParam} = 'lead'
    or exists (
      select 1 from project_members pm
      where pm.project_id = p.id and pm.person_id = $${personParam}
    )
  )`;
}
