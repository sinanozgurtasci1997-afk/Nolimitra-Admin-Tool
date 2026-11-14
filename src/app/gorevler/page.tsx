import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { DeskBoard } from "@/components/desk-board";
import { Gate, PageFallback } from "@/components/bits";
import { withDesk } from "@/lib/gate";
import { resolveActor } from "@/lib/access";
import { first } from "@/lib/format";
import { istanbulToday } from "@/lib/dates";
import { BOARDS } from "@/lib/labels";
import { listCampaigns, listChecks, listComments, listCompanies, listMembers, listPeople, listTasks, syncDesk } from "@/lib/queries";

export const instant = false;
export const metadata = { title: "Panolar" };

type Search = Promise<Record<string, string | string[] | undefined>>;

const TITLES: Record<string, string> = {
  ajans: "Ajans",
  seo: "SEO",
  software: "Yazılım",
  performance: "Performans",
};

export default function Page({ searchParams }: { searchParams: Search }) {
  return (
    <Suspense fallback={<PageFallback title="Panolar" />}>
      <TasksPage searchParams={searchParams} />
    </Suspense>
  );
}

async function TasksPage({ searchParams }: { searchParams: Search }) {
  await connection();
  const params = await searchParams;
  const today = istanbulToday();
  const pano = first(params.pano) || "ajans";
  const firma = first(params.firma);
  const result = await withDesk(async (viewer) => {
    await syncDesk(today);
    const actor = await resolveActor(viewer);
    const filter =
      pano === "seo" || pano === "software" || pano === "performance"
        ? { service: pano }
        : pano === "firma"
          ? { companyId: firma }
          : { boardId: "b_ajans" };
    const [tasks, people, companies, checks, comments, members, campaigns] = await Promise.all([
      listTasks(filter, today),
      listPeople(today),
      listCompanies(today),
      listChecks(),
      listComments(),
      listMembers(),
      listCampaigns({}),
    ]);
    return { tasks, people, companies, checks, comments, members, campaigns, actor };
  });
  if (!result.viewer) return <Gate />;
  const data = result.data;
  const title = pano === "firma" ? data.companies.find((item) => item.id === firma)?.name ?? "Firma" : TITLES[pano] ?? "Ajans";
  const boardId = pano === "seo" || pano === "software" || pano === "performance" ? `b_${pano}` : pano === "firma" ? `b_${firma}` : "b_ajans";
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-4xl tracking-tight">{title}</h1>
          <p className="text-sm text-muted-foreground">Kartı sürükleyin. Üst satırdan yeni kart açılır.</p>
        </div>
      </div>
      <div className="flex gap-2 overflow-x-auto">
        {BOARDS.map((board) => (
          <Link
            key={board.id}
            href={`/gorevler?pano=${board.id.replace("b_", "")}`}
            className={pano === board.id.replace("b_", "") ? "rounded-full bg-foreground px-3 py-1 text-sm text-background" : "rounded-full border bg-card px-3 py-1 text-sm"}
          >
            {board.label}
          </Link>
        ))}
        {data.companies.slice(0, 8).map((company) => (
          <Link
            key={company.id}
            href={`/gorevler?pano=firma&firma=${company.id}`}
            className={pano === "firma" && firma === company.id ? "rounded-full bg-foreground px-3 py-1 text-sm text-background" : "rounded-full border bg-card px-3 py-1 text-sm"}
          >
            {company.name}
          </Link>
        ))}
      </div>
      <DeskBoard
        cards={data.tasks.map((task) => ({
          id: task.id,
          title: task.title,
          description: task.description,
          companyId: task.companyId,
          companyName: task.companyName,
          brandName: task.brandName,
          service: task.service,
          column: task.column,
          assigneeName: task.assigneeName,
          due: task.due,
          overdue: task.overdue,
          campaignId: task.campaignId,
        }))}
        people={data.people.map((person) => ({ id: person.id, name: person.name }))}
        checks={data.checks}
        comments={data.comments}
        members={data.members}
        works={data.campaigns.map((item) => ({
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
        today={today}
        boardId={boardId}
        service={pano === "seo" || pano === "software" || pano === "performance" ? pano : ""}
        companyId={pano === "firma" ? firma : ""}
      />
    </div>
  );
}
