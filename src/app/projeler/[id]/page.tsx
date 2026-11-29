import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { BoardTitle } from "@/components/board-access";
import { PageTitle } from "@/components/page-title";
import { ProjectBoard } from "@/components/project-board";
import { Gate } from "@/components/bits";
import { resolveActor } from "@/lib/access";
import { withDesk } from "@/lib/gate";
import { first } from "@/lib/format";
import { istanbulToday } from "@/lib/dates";
import { isId } from "@/lib/validators";
import { getProject, listCampaigns, listCheckNotes, listChecks, listComments, listProjectActivity, listProjects } from "@/lib/queries";

export const instant = false;
export const metadata = { title: "Proje" };

type Search = Promise<Record<string, string | string[] | undefined>>;

export default function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Search }) {
  return (
    <Suspense fallback={<BoardFrame />}>
      <BoardPage params={params} searchParams={searchParams} />
    </Suspense>
  );
}

function BoardFrame() {
  return (
    <div className="flex flex-col gap-3 md:-mx-8 md:-my-8 md:h-[calc(100dvh-3.5rem)] md:px-6 md:pt-4 md:pb-3" aria-busy="true">
      <div className="h-10 w-64 rounded-lg bg-muted" />
      <div className="flex min-h-0 flex-1 gap-3 overflow-hidden">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-[68dvh] w-72 shrink-0 rounded-xl bg-muted md:h-full" />
        ))}
      </div>
    </div>
  );
}

async function BoardPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Search }) {
  await connection();
  const { id } = await params;
  if (!isId(id)) notFound();
  const query = await searchParams;
  const kart = first(query.kart);
  const today = istanbulToday();
  const result = await withDesk(async (viewer) => {
    const actor = await resolveActor(viewer);
    const access = { personId: actor.personId, role: actor.role };
    const [project, checks, notes, comments, activity, visible] = await Promise.all([
      getProject(id, today, access),
      listChecks(id),
      listCheckNotes(id),
      listComments(id),
      listProjectActivity(id),
      listProjects("", access),
    ]);
    if (!project) return null;
    const campaigns = await listCampaigns(project.companyId ? { companyId: project.companyId } : {});
    return { project, checks, notes, comments, campaigns, activity, visible, self: { id: actor.personId ?? "", name: actor.name } };
  });
  if (!result.viewer) return <Gate />;
  if (!result.data) notFound();
  const { project, checks, notes, comments, campaigns, activity, visible, self } = result.data;
  const members = project.members.map((person) => ({ id: person.id, name: person.name }));
  return (
    <div className="flex flex-col gap-3 md:-mx-8 md:-my-8 md:h-[calc(100dvh-3.5rem)] md:px-6 md:pt-4 md:pb-3">
      <div className="shrink-0">
        <PageTitle title={project.name} />
        <Link href={project.workspaceId ? `/calisma/${project.workspaceId}` : "/projeler"} className="text-sm text-muted-foreground underline">
          {project.workspaceName || "Panolar"}
        </Link>
        <BoardTitle
          name={project.name}
          projectId={project.id}
          role={project.role}
          visibility={project.visibility}
          members={project.members}
          pool={project.pool}
          invites={project.invites}
          links={project.links}
          choices={visible.map((item) => ({ id: item.id, name: item.name }))}
        />
        <p className="mt-1 text-sm text-muted-foreground">
          {project.visibility === "private" ? "Özel" : "Çalışma alanı"}
          {project.companyName ? ` · ${[project.companyName, project.brandName].filter(Boolean).join(" · ")}` : ""}
        </p>
        {project.description ? <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{project.description}</p> : null}
      </div>
      <ProjectBoard
        projectId={project.id}
        lists={project.lists.map((list) => ({ id: list.id, name: list.name }))}
        labels={project.labels}
        projectMembers={members}
        people={members}
        cards={project.cards}
        checks={checks}
        notes={notes}
        comments={comments.map((comment) => ({
          id: comment.id,
          taskId: comment.taskId,
          author: comment.author,
          mentioned: comment.mentioned,
          body: comment.body,
          at: comment.at,
        }))}
        works={campaigns.map((item) => ({
          id: item.id,
          name: item.name,
          service: item.service,
          platform: item.platform,
          period: item.period,
          budget: item.budget,
          spend: item.spend,
          resultLabel: item.resultLabel,
          resultValue: item.resultValue,
        }))}
        activity={activity}
        today={today}
        initialCardId={kart}
        self={self}
        canWrite={project.role === "admin" || project.role === "edit"}
        company={{ id: project.companyId, name: project.companyName, brand: project.brandName }}
      />
    </div>
  );
}
