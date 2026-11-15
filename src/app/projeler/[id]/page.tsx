import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { PageTitle } from "@/components/page-title";
import { ProjectBoard } from "@/components/project-board";
import { Gate, PageFallback } from "@/components/bits";
import { resolveActor } from "@/lib/access";
import { withDesk } from "@/lib/gate";
import { first } from "@/lib/format";
import { istanbulToday } from "@/lib/dates";
import { isId } from "@/lib/validators";
import { getProject, listCampaigns, listCheckNotes, listChecks, listComments, listPeople, listProjectActivity } from "@/lib/queries";

export const instant = false;
export const metadata = { title: "Proje" };

type Search = Promise<Record<string, string | string[] | undefined>>;

export default function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Search }) {
  return (
    <Suspense fallback={<PageFallback title="Proje" />}>
      <BoardPage params={params} searchParams={searchParams} />
    </Suspense>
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
    const project = await getProject(id, today);
    if (!project) return null;
    const actor = await resolveActor(viewer);
    const [people, checks, notes, comments, campaigns, activity] = await Promise.all([
      listPeople(today),
      listChecks(project.id),
      listCheckNotes(project.id),
      listComments(project.id),
      listCampaigns(project.companyId ? { companyId: project.companyId } : {}),
      listProjectActivity(project.id),
    ]);
    return { project, people, checks, notes, comments, campaigns, activity, self: { id: actor.personId ?? "", name: actor.name } };
  });
  if (!result.viewer) return <Gate />;
  if (!result.data) notFound();
  const { project, people, checks, notes, comments, campaigns, activity, self } = result.data;
  return (
    <div className="grid gap-4">
      <div>
        <PageTitle title={project.name} />
        <Link href={project.companyId ? `/projeler?firma=${project.companyId}` : "/projeler"} className="text-sm text-muted-foreground underline">
          Projeler
        </Link>
        <h1 className="mt-1 font-heading text-4xl tracking-tight">{project.name}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {[project.companyName, project.brandName].filter(Boolean).join(" · ") || "Firmaya bağlı değil"}
        </p>
      </div>
      <ProjectBoard
        projectId={project.id}
        lists={project.lists.map((list) => ({ id: list.id, name: list.name }))}
        labels={project.labels}
        projectMembers={project.members}
        people={people.map((person) => ({ id: person.id, name: person.name }))}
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
        company={{ id: project.companyId, name: project.companyName, brand: project.brandName }}
      />
    </div>
  );
}
