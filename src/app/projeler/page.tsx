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
          <Link key={card.id} href={`/projeler/${card.projectId}?kart=${card.id}`} className="flex flex-col justify-between gap-3 rounded-2xl border bg-card p-4 hover:border-copper">
            <span>
              <span className="text-xs text-muted-foreground">{card.projectName}</span>
              <span className="mt-1 block font-heading text-xl leading-tight">{card.title}</span>
            </span>
            <span className={card.overdue ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>{card.due ? shortDay(card.due) : "Tarih yok"}</span>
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
    <Link href={`/projeler/${project.id}`} className="flex flex-col overflow-hidden rounded-2xl border bg-card hover:border-copper">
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
