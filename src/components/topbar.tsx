import { headers } from "next/headers";
import { connection } from "next/server";
import { PageLabel } from "@/components/page-title";
import { resolveActor } from "@/lib/access";
import { runInStage, sql } from "@/lib/db";
import { ROLE_LABEL } from "@/lib/labels";
import { ensureReady } from "@/lib/seed";
import { getIdentity } from "../../cursor/identity";

export async function TopBar() {
  await connection();
  const identity = await getIdentity(await headers());
  if (!identity.verified) {
    return (
      <header className="flex h-16 items-center border-b bg-card px-4 text-sm text-muted-foreground md:px-8">
        Oturum yok
      </header>
    );
  }
  const actor = await runInStage(identity.stage, async () => {
    await ensureReady();
    return resolveActor({
      name: identity.name,
      email: identity.email,
      subject: identity.sub,
      kind: identity.kind,
      simulated: identity.simulated,
      stage: identity.stage,
    });
  });
  let title = "";
  if (actor.personId) {
    const rows = await runInStage(identity.stage, async () => sql<{ title: string }>("select title from people where id = $1", [actor.personId]));
    title = rows[0]?.title ?? "";
  }
  const role = actor.role ? ROLE_LABEL[actor.role as keyof typeof ROLE_LABEL] ?? "" : "";
  const name = identity.kind === "key" ? `Anahtar · ${identity.name || "adsız"}` : actor.name || identity.name || "Ekip";
  return (
    <header className="flex h-16 items-center justify-between gap-4 border-b bg-card px-4 md:px-8">
      <PageLabel />
      <div className="min-w-0 text-right">
        <p className="truncate text-sm font-medium">{name}</p>
        <p className="truncate text-xs text-muted-foreground">{title || role || identity.email}</p>
      </div>
    </header>
  );
}
