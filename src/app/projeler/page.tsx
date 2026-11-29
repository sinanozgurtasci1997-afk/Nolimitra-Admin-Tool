import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { ProjectOpen, WorkspaceOpen } from "@/components/project-open";
import { Gate } from "@/components/bits";
import { resolveActor } from "@/lib/access";
import { withDesk } from "@/lib/gate";
import { first } from "@/lib/format";
import { istanbulToday } from "@/lib/dates";
import { listBrands, listCompanies, listMyCards, listPeople, listProjects, listWorkspaces } from "@/lib/queries";

export const instant = false;
export const metadata = { title: "Projeler" };

type Search = Promise<Record<string, string | string[] | undefined>>;

export default function Page({ searchParams }: { searchParams: Search }) {
  return (
    <div className="grid gap-8">
      <h1 className="font-heading text-4xl tracking-tight">Panolar</h1>
      <Suspense fallback={<ProjectsFrame />}>
        <ProjectsPage searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ProjectsPage({ searchParams }: { searchParams: Search }) {
  await connection();
  const params = await searchParams;
  const firma = first(params.firma);
  const result = await withDesk(async (viewer) => {
    const today = istanbulToday();
    const actor = await resolveActor(viewer);
    const access = { personId: actor.personId, role: actor.role };
    const [projects, mine, companies, brands, spaces, people] = await Promise.all([
      listProjects(firma, access),
      listMyCards(access, today),
      listCompanies(today),
      listBrands(),
      listWorkspaces(actor.personId ?? ""),
      listPeople(today),
    ]);
    return { projects, mine, companies, brands, spaces, people, selfId: actor.personId ?? "" };
  });
  if (!result.viewer) return <Gate />;
  const { projects, mine, companies, brands, spaces, people, selfId } = result.data;
  const company = companies.find((item) => item.id === firma);
  const grouped = spaces.map((space) => ({
    space,
    boards: projects.filter((project) => project.workspaceId === space.id),
  }));
  const loose = projects.filter((project) => !grouped.some((group) => group.boards.some((board) => board.id === project.id)));
  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
        {company ? (
          <p className="text-sm text-muted-foreground">
            {company.name}. <Link href="/projeler" className="underline">Tümü</Link>
          </p>
        ) : <span />}
        <div className="flex flex-wrap gap-2">
          <WorkspaceOpen
            companies={companies.map((item) => ({ id: item.id, name: item.name }))}
            brands={brands.map((item) => ({ id: item.id, name: item.name, companyId: item.companyId }))}
            people={people.filter((person) => person.active).map((person) => ({ id: person.id, name: person.name }))}
            selfId={selfId}
          />
          <ProjectOpen
            selfId={selfId}
            spaces={spaces.map((space) => ({ id: space.id, name: space.name, mine: space.mine, members: space.members }))}
          />
        </div>
      </div>
      <section className="grid gap-3">
        <div>
          <h2 className="font-heading text-2xl">Sana düşenler</h2>
          <p className="mt-1 text-sm text-muted-foreground">Açık kart. Sana yazılmış, ya da bir maddesi sana yazılmış.</p>
        </div>
        {mine.length === 0 ? (
          <p className="text-sm text-muted-foreground">Sana açık kart yok.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {mine.map((card) => (
              <Link key={card.id} href={`/projeler/${card.projectId}?kart=${card.id}`} prefetch className="flex flex-col justify-between gap-3 rounded-2xl border bg-card p-4 hover:border-copper">
                <span>
                  <span className="text-xs text-muted-foreground">{card.projectName}</span>
                  <span className="mt-1 block font-heading text-xl leading-tight">{card.title}</span>
                </span>
                <span className="flex items-center justify-between text-sm">
                  <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{card.reason}</span>
                  <span className={card.overdue ? "text-destructive" : "text-muted-foreground"}>{card.due ? shortDay(card.due) : "Tarih yok"}</span>
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
      {grouped.length === 0 ? (
        <p className="text-sm text-muted-foreground">Çalışma alanın yok. Önce bir alan aç, panolar onun altında durur.</p>
      ) : null}
      <div className="grid gap-8">
        {grouped.map(({ space, boards }) => (
          <section key={space.id} className="grid gap-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="font-heading text-2xl">{space.name}</h2>
                <p className="text-sm text-muted-foreground">{[space.companyName, space.brandName].filter(Boolean).join(" · ") || "Ajans alanı"}</p>
                {space.description ? <p className="max-w-xl text-sm text-muted-foreground">{space.description}</p> : null}
              </div>
              <Link href={`/calisma/${space.id}`} className="text-sm underline">
                Havuz · {space.memberCount}
              </Link>
            </div>
            {boards.length === 0 ? (
              <p className="text-sm text-muted-foreground">Bu alanda sana açık pano yok.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {boards.map((project) => (
                  <ProjectCardLink key={project.id} project={project} />
                ))}
              </div>
            )}
          </section>
        ))}
        {loose.length > 0 ? (
          <section className="grid gap-3">
            <h2 className="font-heading text-2xl">Alansız</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {loose.map((project) => (
                <ProjectCardLink key={project.id} project={project} />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </>
  );
}

function ProjectsFrame() {
  return (
    <div className="grid gap-8" aria-busy="true">
      <div className="h-9 w-28 justify-self-end rounded-full bg-muted" />
      <section className="grid gap-3">
        <h2 className="font-heading text-2xl">Sana düşenler</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="h-28 rounded-2xl bg-muted" />
          <div className="h-28 rounded-2xl bg-muted" />
        </div>
      </section>
      <section className="grid gap-3">
        <div className="h-8 w-40 rounded-lg bg-muted" />
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="h-40 rounded-2xl bg-muted" />
          <div className="h-40 rounded-2xl bg-muted" />
        </div>
      </section>
    </div>
  );
}

function ProjectCardLink({
  project,
}: {
  project: {
    id: string;
    name: string;
    description: string;
    companyName: string;
    brandName: string;
    visibility: string;
    lists: string[];
    openCount: number;
  };
}) {
  const place = project.visibility === "private" ? "Özel" : "Çalışma alanı";
  return (
    <Link href={`/projeler/${project.id}`} prefetch className="flex flex-col overflow-hidden rounded-2xl border bg-card hover:border-copper">
      <span className={project.companyName ? "h-1.5 bg-copper" : "h-1.5 bg-pine"} />
      <span className="flex flex-1 flex-col gap-3 p-4">
        <span>
          <span className="text-xs text-muted-foreground">{place}</span>
          <span className="mt-1 block font-heading text-xl leading-tight">{project.name}</span>
          {project.description ? <span className="mt-2 line-clamp-2 block text-sm text-muted-foreground">{project.description}</span> : null}
        </span>
        {project.lists.length > 0 ? (
          <span className="flex flex-wrap gap-1">
            {project.lists.slice(0, 4).map((name) => (
              <span key={name} className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                {name}
              </span>
            ))}
          </span>
        ) : null}
        <span className="mt-auto text-sm text-muted-foreground">{project.openCount} açık kart</span>
      </span>
    </Link>
  );
}

function shortDay(iso: string) {
  const months = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  return `${Number(iso.slice(8, 10))} ${months[Number(iso.slice(5, 7)) - 1] ?? ""}`;
}
