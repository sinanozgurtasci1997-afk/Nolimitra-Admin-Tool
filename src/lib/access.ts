import "server-only";

import { cache } from "react";
import { sql } from "@/lib/db";
import type { Viewer } from "@/lib/gate";

export type Actor = {
  personId: string | null;
  name: string;
  role: string | null;
  money: boolean;
};

type PersonHit = { id: string; name: string; role: string };

export function viewerKey(viewer: Viewer): string {
  const email = viewer.email.trim().toLowerCase();
  if (email) return `email:${email}`;
  return `sub:${viewer.subject}`;
}

export function canSeeMoney(role: string | null): boolean {
  return role === "lead" || role === "finance";
}

const actorFor = cache(async (email: string, name: string, subject: string): Promise<Actor> => {
  if (email) {
    const byEmail = await sql<PersonHit>(
      "select id, name, role from people where lower(email) = $1 and active = true limit 1",
      [email],
    );
    if (byEmail[0]) return actorFrom(byEmail[0]);
  }
  const linked = await sql<PersonHit>(
    `select p.id, p.name, p.role
     from viewer_links v
     join people p on p.id = v.person_id
     where v.viewer_key = $1 and p.active = true
     limit 1`,
    [email ? `email:${email}` : `sub:${subject}`],
  );
  if (linked[0]) return actorFrom(linked[0]);
  return { personId: null, name, role: null, money: false };
});

export async function resolveActor(viewer: Viewer): Promise<Actor> {
  return actorFor(viewer.email.trim().toLowerCase(), viewer.name, viewer.subject);
}

function actorFrom(person: PersonHit): Actor {
  return {
    personId: person.id,
    name: person.name,
    role: person.role,
    money: canSeeMoney(person.role),
  };
}

export async function bindActor(viewer: Viewer, personId: string): Promise<boolean> {
  const people = await sql("select id from people where id = $1 and active = true", [personId]);
  if (!people.length) return false;
  await sql(
    `insert into viewer_links (viewer_key, person_id) values ($1, $2)
     on conflict (viewer_key) do update set person_id = excluded.person_id`,
    [viewerKey(viewer), personId],
  );
  return true;
}
