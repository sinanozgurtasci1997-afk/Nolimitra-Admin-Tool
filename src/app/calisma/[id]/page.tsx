import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { Gate, PageFallback } from "@/components/bits";
import { PageTitle } from "@/components/page-title";
import { WorkspacePool } from "@/components/workspace-pool";
import { resolveActor } from "@/lib/access";
import { withDesk } from "@/lib/gate";
import { istanbulToday } from "@/lib/dates";
import { isId } from "@/lib/validators";
import { getWorkspace, listPeople } from "@/lib/queries";

export const instant = false;
export const metadata = { title: "Çalışma alanı" };

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageFallback title="Çalışma alanı" />}>
      <WorkspacePage params={params} />
    </Suspense>
  );
}

async function WorkspacePage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  if (!isId(id)) notFound();
  const today = istanbulToday();
  const result = await withDesk(async (viewer) => {
    const actor = await resolveActor(viewer);
    const workspace = await getWorkspace(id, actor.personId ?? "");
    if (!workspace) return null;
    const people = await listPeople(today);
    return { workspace, people: people.filter((person) => person.active).map((person) => ({ id: person.id, name: person.name })) };
  });
  if (!result.viewer) return <Gate />;
  if (!result.data) notFound();
  const { workspace, people } = result.data;
  const place = [workspace.companyName, workspace.brandName].filter(Boolean).join(" · ");
  return (
    <div className="grid gap-6">
      <PageTitle title={workspace.name} />
      <div>
        <Link href="/projeler" className="text-sm text-muted-foreground underline">
          Panolar
        </Link>
        <h1 className="mt-1 font-heading text-4xl tracking-tight">{workspace.name}</h1>
        {place ? <p className="mt-1 text-sm text-muted-foreground">{place}</p> : null}
        {workspace.description ? <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{workspace.description}</p> : null}
      </div>
      <section className="grid gap-2">
        <h2 className="font-heading text-2xl">Panolar</h2>
        {workspace.boards.length === 0 ? <p className="text-sm text-muted-foreground">Bu alanda açık pano yok.</p> : null}
        <ul className="grid gap-2 sm:grid-cols-2">
          {workspace.boards.map((board) => (
            <li key={board.id}>
              <Link href={`/projeler/${board.id}`} className="block rounded-2xl border bg-card p-4 hover:border-copper">
                <span className="text-xs text-muted-foreground">{board.visibility === "private" ? "Özel" : "Çalışma alanı"}</span>
                <span className="mt-1 block font-heading text-xl">{board.name}</span>
                <span className="mt-2 block text-sm text-muted-foreground">{board.openCount} açık kart</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <WorkspacePool
        workspaceId={workspace.id}
        mine={workspace.mine}
        members={workspace.members}
        invites={workspace.invites}
        people={people}
      />
    </div>
  );
}
