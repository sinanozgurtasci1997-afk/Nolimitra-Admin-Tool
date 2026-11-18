import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { ProjectOpen } from "@/components/project-open";
import { Gate, PageFallback } from "@/components/bits";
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
    <Suspense fallback={<PageFallback title="Projeler" />}>
      <ProjectsPage searchParams={searchParams} />
    </Suspense>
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
    <div className="grid gap-8">
      <div>
        <h1 className="font-heading text-4xl tracking-tight">Projeler</h1>
        <p className="mt-1 text-sm text-muted-foreground">Marka panosu firmaya bağlıdır. Ajans panosunda firma boş kalır.</p>
      </div>
      <ProjectOpen
        companies={companies.map((item) => ({ id: item.id, name: item.name }))}
        brands={brands.map((item) => ({ id: item.id, name: item.name, companyId: item.companyId }))}
        companyId={company?.id ?? ""}
      />
      {company ? (
        <p className="text-sm text-muted-foreground">
          {company.name}. <Link href="/projeler" className="underline">Tümü</Link>
        </p>
      ) : null}
      <ProjectSection title="Bana atananlar" empty="Sana açık kart yok.">
        {mine.map((card) => (
          <Link key={card.id} href={`/projeler/${card.projectId}?kart=${card.id}`} className="rounded-2xl border bg-card p-4 hover:border-copper">
            <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">{card.projectName}</p>
            <h2 className="mt-1 font-heading text-2xl tracking-tight">{card.title}</h2>
            <p className="mt-3 text-sm text-muted-foreground">{card.due ? card.due : "Tarih yok"}</p>
          </Link>
        ))}
      </ProjectSection>
      <ProjectSection title="Marka işleri" empty="Marka panosu yok.">
        {brandsWork.map((project) => (
          <ProjectCardLink key={project.id} project={project} />
        ))}
      </ProjectSection>
      <ProjectSection title="Ajans işleri" empty="Ajans panosu yok.">
        {agencyWork.map((project) => (
          <ProjectCardLink key={project.id} project={project} />
        ))}
      </ProjectSection>
    </div>
  );
}

function ProjectSection({ title, empty, children }: { title: string; empty: string; children: ReactNode }) {
  const items = Array.isArray(children) ? children.filter(Boolean) : children ? [children] : [];
  return (
    <section className="grid gap-3">
      <h2 className="font-heading text-2xl">{title}</h2>
      {items.length === 0 ? <p className="text-sm text-muted-foreground">{empty}</p> : <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{children}</div>}
    </section>
  );
}

function ProjectCardLink({ project }: { project: { id: string; name: string; companyName: string; brandName: string; openCount: number; listCount: number } }) {
  return (
    <Link href={`/projeler/${project.id}`} className="rounded-2xl border bg-card p-4 hover:border-copper">
      <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
        {project.companyName || "Ajans"}
        {project.brandName ? ` · ${project.brandName}` : ""}
      </p>
      <h2 className="mt-1 font-heading text-2xl tracking-tight">{project.name}</h2>
      <p className="mt-3 text-sm text-muted-foreground">
        {project.openCount} açık kart · {project.listCount} liste
      </p>
    </Link>
  );
}
