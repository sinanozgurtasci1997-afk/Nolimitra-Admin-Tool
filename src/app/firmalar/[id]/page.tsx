import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { ExternalLink, Gate, PageFallback, QuarterStrip, ServicePill } from "@/components/bits";
import {
  BrandDialog,
  BrandEdit,
  CampaignDialog,
  CompanyEdit,
  ContractDialog,
  CredentialDialog,
  CredentialEdit,
  DeleteCredential,
  SecretReveal,
  TaskDialog,
} from "@/components/forms";
import { withDesk } from "@/lib/gate";
import { formatDay, formatMoney } from "@/lib/format";
import { dueLabel, istanbulToday } from "@/lib/dates";
import { cardHref, CREDENTIAL_KIND_LABEL, PHASE_LABEL } from "@/lib/labels";
import { isId } from "@/lib/validators";
import { resolveActor } from "@/lib/access";
import { getCompany, listPeople, listProjects, outlookMonths } from "@/lib/queries";

export const instant = false;
export const metadata = { title: "Firma" };

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageFallback title="Firma" />}>
      <CompanyPage params={params} />
    </Suspense>
  );
}

async function CompanyPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  if (!isId(id)) notFound();
  const today = istanbulToday();
  const month = today.slice(0, 7);
  const result = await withDesk(async (viewer) => {
    const actor = await resolveActor(viewer);
    const company = await getCompany(id, today);
    if (!company) return null;
    const [people, quarter, projects] = await Promise.all([
      listPeople(today),
      outlookMonths(month, 3, id),
      listProjects(id, { personId: actor.personId, role: actor.role }),
    ]);
    return { ...company, people, quarter, projects, money: actor.money };
  });
  if (!result.viewer) return <Gate />;
  if (!result.data) notFound();
  const { company, brands, contracts, credentials, tasks, campaigns, people, quarter, projects, money } = result.data;
  const openTasks = tasks.filter((task) => task.column !== "done");
  const choices = [{ id: company.id, name: company.name }];
  const brandChoices = brands.map((brand) => ({ id: brand.id, name: brand.name, companyId: company.id }));
  return (
    <div className="grid gap-8">
      <div>
        <Link href="/firmalar" className="text-sm text-muted-foreground underline">
          Firmalara dön
        </Link>
        <h1 className="mt-2 font-heading text-4xl tracking-tight">{company.name}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {[company.sector, company.contactName, company.email].filter(Boolean).join(" · ")}
        </p>
      </div>
      <section className="grid gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-heading text-2xl">Projeler</h2>
          <Link href={`/projeler?firma=${company.id}`} className="text-sm underline">
            Yeni proje
          </Link>
        </div>
        {projects.length === 0 ? (
          <p className="text-sm text-muted-foreground">Bu firmanın panosu yok. Ad yazınca listeler açılır.</p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {projects.map((project) => (
              <li key={project.id}>
                <Link href={`/projeler/${project.id}`} className="block rounded-2xl border bg-card px-4 py-3 hover:border-copper">
                  <p className="font-medium">{project.name}</p>
                  <p className="text-sm text-muted-foreground">{project.openCount} açık kart</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="grid gap-3 sm:grid-cols-3">
        {["seo", "software", "performance"].map((service) => {
          const rows = contracts.filter((item) => item.service === service && item.status === "active");
          const total = rows.reduce((sum, item) => sum + (item.currency === "TRY" ? item.monthlyFee : 0), 0);
          return (
            <Link key={service} href={`/hizmet/${service}`} className="rounded-2xl border bg-card p-4">
              <ServicePill service={service} />
              <p className="mt-3 text-2xl font-semibold tabular-nums">{money ? formatMoney(total) : "—"}</p>
              <p className="text-sm text-muted-foreground">{rows.length} sözleşme</p>
            </Link>
          );
        })}
      </section>
      <section className="grid gap-3">
        <h2 className="font-heading text-2xl">Üç ay</h2>
        {money ? <QuarterStrip months={quarter} /> : <p className="text-sm text-muted-foreground">Tutarları yürütme ve finans görür.</p>}
      </section>
      <section className="grid gap-3">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-2xl">Markalar</h2>
          <BrandDialog companyId={company.id} />
        </div>
        {brands.length === 0 ? <p className="text-sm text-muted-foreground">Henüz marka yok.</p> : null}
        <ul className="grid gap-2 sm:grid-cols-2">
          {brands.map((brand) => (
            <li key={brand.id} className="rounded-2xl border bg-card px-4 py-3">
              <p className="font-medium">{brand.name}</p>
              {brand.website ? <ExternalLink href={brand.website}>{brand.website.replace(/^https?:\/\//, "")}</ExternalLink> : null}
              <details className="mt-3">
                <summary className="cursor-pointer text-sm text-muted-foreground">Düzenle</summary>
                <div className="mt-3">
                  <BrandEdit companyId={company.id} brand={brand} />
                </div>
              </details>
            </li>
          ))}
        </ul>
      </section>
      <section className="grid gap-3">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-2xl">Sözleşmeler</h2>
          <ContractDialog companies={choices} brands={brandChoices} companyId={company.id} />
        </div>
        <ul className="divide-y rounded-2xl border bg-card">
          {contracts.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div>
                <Link href={`/sozlesmeler/${item.id}`} className="font-medium underline">
                  {item.title}
                </Link>
                <p className="text-sm text-muted-foreground">
                  {item.brandName || "Firma geneli"} · fatura günü {item.billingDay} · {formatDay(item.endDate)}
                </p>
              </div>
              <div className="text-right">
                <ServicePill service={item.service} />
                <p className="mt-1 tabular-nums">{money ? formatMoney(item.monthlyFee, item.currency) : item.phase}</p>
                <p className="text-xs text-muted-foreground">{PHASE_LABEL[item.phase]}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-2xl">Paneller</h2>
          <CredentialDialog companyId={company.id} brands={brandChoices} />
        </div>
        <p className="text-sm text-muted-foreground">Kasa ekipte ortaktır. Gizli alan sayfada açık durmaz.</p>
        <ul className="grid gap-3">
          {credentials.map((item) => (
            <li key={item.id} className="grid gap-3 rounded-2xl border bg-card p-4 md:grid-cols-[1fr_auto]">
              <div>
                <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
                  {CREDENTIAL_KIND_LABEL[item.kind as keyof typeof CREDENTIAL_KIND_LABEL] ?? item.kind}
                  {item.brandName ? ` · ${item.brandName}` : ""}
                </p>
                <p className="font-medium">{item.label}</p>
                <p className="text-sm text-muted-foreground">{item.username}</p>
                {item.url ? <ExternalLink href={item.url}>Paneli aç</ExternalLink> : null}
                {item.externalRef ? <p className="text-sm">Dış numara: {item.externalRef}</p> : null}
                {item.renewsOn ? (
                  <p className={item.renewsOn < today ? "text-sm text-destructive" : "text-sm"}>
                    Yenileme {formatDay(item.renewsOn)} · {dueLabel(today, item.renewsOn)}
                  </p>
                ) : null}
                {item.notes ? <p className="text-sm text-muted-foreground">{item.notes}</p> : null}
                <details className="mt-2">
                  <summary className="cursor-pointer text-sm text-muted-foreground">Düzenle</summary>
                  <div className="mt-3">
                    <CredentialEdit
                      companyId={company.id}
                      brands={brandChoices}
                      record={{
                        id: item.id,
                        kind: item.kind,
                        label: item.label,
                        brandId: item.brandId,
                        url: item.url,
                        username: item.username,
                        externalRef: item.externalRef,
                        notes: item.notes,
                        renewsOn: item.renewsOn,
                        hasSecret: item.hasSecret,
                      }}
                    />
                  </div>
                </details>
              </div>
              <div className="grid content-start gap-2">
                {money ? <SecretReveal id={item.id} hasSecret={item.hasSecret} /> : <span className="text-xs text-muted-foreground">Kasa kapalı</span>}
                <DeleteCredential id={item.id} />
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-2xl">Açık görevler</h2>
          <TaskDialog
            companies={choices}
            brands={brandChoices}
            people={people.map((person) => ({ id: person.id, name: person.name }))}
            campaigns={campaigns.map((item) => ({ id: item.id, name: item.name, companyId: company.id }))}
            companyId={company.id}
          />
        </div>
        <ul className="divide-y rounded-2xl border bg-card">
          {openTasks.map((task) => (
            <li key={task.id}>
              <Link href={cardHref(task.id, task.projectId)} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-muted/60">
                <span>{task.title}</span>
                <span className="text-sm text-muted-foreground">{task.assigneeName}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="grid gap-3">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-2xl">Kampanya ve SEO işleri</h2>
          <CampaignDialog companies={choices} brands={brandChoices} period={month} companyId={company.id} />
        </div>
        <ul className="grid gap-2">
          {campaigns.map((item) => (
            <li key={item.id} className="rounded-2xl border bg-card px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <ServicePill service={item.service} />
                <p className="font-medium">{item.name}</p>
              </div>
              <p className="text-sm text-muted-foreground">
                {item.resultLabel} {item.resultValue} · {item.taskCount} görev · {item.source === "live" ? "canlı" : item.source === "sample" ? "örnek" : "elle"}
              </p>
            </li>
          ))}
        </ul>
      </section>
      <section className="grid gap-3">
        <h2 className="font-heading text-2xl">Firma kartı</h2>
        <CompanyEdit company={company} />
      </section>
    </div>
  );
}
