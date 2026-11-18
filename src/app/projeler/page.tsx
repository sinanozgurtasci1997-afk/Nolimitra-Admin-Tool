import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { ProjectOpen } from "@/components/project-open";
import { Gate } from "@/components/bits";
import { resolveActor } from "@/lib/access";
import { withDesk } from "@/lib/gate";
import { first } from "@/lib/format";
import { istanbulToday } from "@/lib/dates";
import { listBrands, listCompanies, listMyCards, listProjects } from "@/lib/queries";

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
    const [projects, mine, companies, brands] = await Promise.all([
      listProjects(firma, access),
      listMyCards(access, today),
      listCompanies(today),
      listBrands(),
    ]);
    return { projects, mine, companies, brands };
  });
  if (!result.viewer) return <Gate />;
  const { projects, mine, companies, brands } = result.data;
  const company = companies.find((item) => item.id === firma);
  const brandsWork = projects.filter((project) => project.companyId);
  const agencyWork = projects.filter((project) => !project.companyId);
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        {company ? (
          <p className="text-sm text-muted-foreground">
            {company.name}. <Link href="/projeler" className="underline">Tümü</Link>
          </p>
        ) : <span />}
        <ProjectOpen
          companies={companies.map((item) => ({ id: item.id, name: item.name }))}
          brands={brands.map((item) => ({ id: item.id, name: item.name, companyId: item.companyId }))}
          companyId={company?.id ?? ""}
        />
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
      <div className="grid gap-8 lg:grid-cols-2">
        <ProjectSection title="Marka" tone="brand" empty="Marka panosu yok.">
          {brandsWork.map((project) => (
            <ProjectCardLink key={project.id} project={project} />
          ))}
        </ProjectSection>
        <ProjectSection title="Ajans" tone="agency" empty="Ajans panosu yok.">
          {agencyWork.map((project) => (
            <ProjectCardLink key={project.id} project={project} />
          ))}
        </ProjectSection>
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
      <div className="grid gap-8 lg:grid-cols-2">
        <section className="grid gap-3">
          <h2 className="font-heading text-2xl">Marka</h2>
          <div className="h-40 rounded-2xl bg-muted" />
        </section>
        <section className="grid gap-3">
          <h2 className="font-heading text-2xl">Ajans</h2>
          <div className="h-40 rounded-2xl bg-muted" />
        </section>
      </div>
    </div>
  );
}

function ProjectSection({ title, tone, empty, children }: { title: string; tone: "brand" | "agency"; empty: string; children: ReactNode }) {
  const items = Array.isArray(children) ? children.filter(Boolean) : children ? [children] : [];
  return (
    <section className="grid content-start gap-3">
      <h2 className="flex items-center gap-2 font-heading text-2xl">
        <span className={tone === "brand" ? "h-4 w-1.5 rounded-full bg-copper" : "h-4 w-1.5 rounded-full bg-pine"} />
        {title}
      </h2>
      {items.length === 0 ? <p className="text-sm text-muted-foreground">{empty}</p> : <div className="grid gap-3">{children}</div>}
    </section>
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
    lists: string[];
    openCount: number;
  };
}) {
  const place = [project.companyName || "Ajans", project.brandName].filter(Boolean).join(" · ");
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
