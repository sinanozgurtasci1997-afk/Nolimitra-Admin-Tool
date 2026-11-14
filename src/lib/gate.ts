import "server-only";

import { headers } from "next/headers";
import { getIdentity } from "../../cursor/identity";
import { runInStage } from "@/lib/db";
import { ensureReady } from "@/lib/seed";

export type Viewer = {
  name: string;
  email: string;
  subject: string;
  kind: "person" | "key";
  simulated: boolean;
  stage: "production" | "preview";
};

export async function withDesk<T>(
  fn: (viewer: Viewer) => Promise<T>,
): Promise<{ viewer: Viewer; data: T } | { viewer: null }> {
  const identity = await getIdentity(await headers());
  if (!identity.verified) return { viewer: null };
  const viewer: Viewer = {
    name:
      identity.name ||
      (identity.kind === "person" ? identity.email : "") ||
      (identity.kind === "key" ? "API anahtarı" : "Ekip"),
    email: identity.email,
    subject: identity.sub,
    kind: identity.kind,
    simulated: identity.simulated,
    stage: identity.stage,
  };
  const data = await runInStage(identity.stage, async () => {
    await ensureReady();
    return fn(viewer);
  });
  return { viewer, data };
}

export function actorName(viewer: Viewer): string {
  const name = viewer.name.trim() || "Ekip";
  return viewer.kind === "key" ? `Anahtar ${name}` : name;
}
