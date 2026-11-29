import "server-only";

import { sql } from "@/lib/db";

export type BoardRole = "admin" | "edit" | "read";

export function isBoardRole(value: string): value is BoardRole {
  return value === "admin" || value === "edit" || value === "read";
}

export type WorkspaceRole = "admin" | "member" | "guest";

export function isWorkspaceRole(value: string): value is WorkspaceRole {
  return value === "admin" || value === "member" || value === "guest";
}

export async function boardRole(
  personId: string | null,
  _studioRole: string | null,
  projectId: string,
): Promise<BoardRole | null> {
  if (!personId) return null;
  const rows = await sql<{ board_role: string | null; visibility: string; ws_role: string | null }>(
    `select pm.role as board_role, p.visibility, wm.role as ws_role
     from projects p
     left join project_members pm on pm.project_id = p.id and pm.person_id = $1
     left join workspace_members wm on wm.workspace_id = p.workspace_id and wm.person_id = $1
     where p.id = $2`,
    [personId, projectId],
  );
  const row = rows[0];
  if (!row) return null;
  if (row.board_role && isBoardRole(row.board_role)) return row.board_role;
  if (row.ws_role === "admin") return "admin";
  if (row.visibility === "workspace" && row.ws_role === "member") return "read";
  return null;
}

export function canWrite(role: BoardRole | null): boolean {
  return role === "admin" || role === "edit";
}

export function visibleProjectSql(personParam: string, _roleParam: string): string {
  return `(
    $${_roleParam}::text is not distinct from $${_roleParam}::text
    and exists (
      select 1 from project_members pm
      where pm.project_id = p.id and pm.person_id = $${personParam}
    )
    or exists (
      select 1 from workspace_members wm
      where wm.workspace_id = p.workspace_id
        and wm.person_id = $${personParam}
        and wm.role = 'admin'
    )
    or (
      p.visibility = 'workspace'
      and exists (
        select 1 from workspace_members wm
        where wm.workspace_id = p.workspace_id
          and wm.person_id = $${personParam}
          and wm.role = 'member'
      )
    )
  )`;
}
