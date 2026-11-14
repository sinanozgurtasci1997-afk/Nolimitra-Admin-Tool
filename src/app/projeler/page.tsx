import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { ProjectOpen } from "@/components/project-open";
import { EmptyState, Gate, PageFallback } from "@/components/bits";
import { withDesk } from "@/lib/gate";
import { first } from "@/lib/format";
import { istanbulToday } from "@/lib/dates";
import { listBrands, listCompanies, listProjects } from "@/lib/queries";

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
  const result = await withDesk(async () => {
    const today = istanbulToday();
    const [projects, companies, brands] = await Promise.all([
      listProjects(firma),
      listCompanies(today),
      listBrands(),
    ]);
    return { projects, companies, brands };
  });
  if (!result.viewer) return <Gate />;
  const { projects, companies, brands } = result.data;
  const company = companies.find((item) => item.id === firma);
  return (
    <div className="grid gap-6">
      <div>
        <h1 className="font-heading text-4xl tracking-tight">Projeler</h1>
        <p className="mt-1 max-w-xl text-sm text-muted-foreground">
          Adı yazıp Enter. Pano SEO, web tasarım, performans pazarlama ve analiz listeleriyle açılır.
        </p>
      </div>
      <ProjectOpen
        companies={companies.map((item) => ({ id: item.id, name: item.name }))}
        brands={brands.map((item) => ({ id: item.id, name: item.name, companyId: item.companyId }))}
        companyId={company?.id ?? ""}
      />
      {company ? (
        <p className="text-sm text-muted-foreground">
          {company.name} projeleri. <Link href="/projeler" className="underline">Tümünü gör</Link>
        </p>
      ) : null}
      {projects.length === 0 ? (
        <EmptyState title="Proje yok" body="Üstteki satıra bir ad yazın. Listeler kendiliğinden gelir." />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <Link key={project.id} href={`/projeler/${project.id}`} className="rounded-2xl border bg-card p-4 hover:border-copper">
              <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                {project.companyName || "Firmasız"}
                {project.brandName ? ` · ${project.brandName}` : ""}
              </p>
              <h2 className="mt-1 font-heading text-2xl tracking-tight">{project.name}</h2>
              <p className="mt-3 text-sm text-muted-foreground">
                {project.openCount} açık kart · {project.listCount} liste
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
