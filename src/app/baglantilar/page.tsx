import { Suspense } from "react";
import { connection } from "next/server";
import { ExternalLink, Gate, PageFallback, ServicePill } from "@/components/bits";
import { JobDialog, SyncLive } from "@/components/forms";
import { connectorFlags } from "@/lib/connectors";
import { withDesk } from "@/lib/gate";
import { istanbulToday } from "@/lib/dates";
import { CREDENTIAL_KIND_LABEL, JOB_KIND_LABEL, JOB_STATUS_LABEL, PLATFORM_LABEL, PROVIDER_LABEL } from "@/lib/labels";
import { credentialCounts, listBrands, listCompanies, listJobs, listStores, listTasks } from "@/lib/queries";

export const instant = false;
export const metadata = { title: "Bağlantılar" };

export default function Page() {
  return (
    <Suspense fallback={<PageFallback title="Bağlantılar" />}>
      <ConnectionsPage />
    </Suspense>
  );
}

function Flag({ on, label }: { on: boolean; label: string }) {
  return (
    <div className="rounded-2xl border bg-card px-4 py-3">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 font-medium">{on ? "Anahtar bağlı" : "Örnek veri"}</p>
    </div>
  );
}

async function ConnectionsPage() {
  await connection();
  const today = istanbulToday();
  const month = today.slice(0, 7);
  const result = await withDesk(async () => {
    const [stores, jobs, counts, companies, brands, tasks] = await Promise.all([
      listStores(),
      listJobs(),
      credentialCounts(),
      listCompanies(today),
      listBrands(),
      listTasks({}, today),
    ]);
    return { stores, jobs, counts, companies, brands, tasks, flags: connectorFlags() };
  });
  if (!result.viewer) return <Gate />;
  const { stores, jobs, counts, companies, brands, tasks, flags } = result.data;
  return (
    <div className="grid gap-8">
      <div>
        <h1 className="font-heading text-4xl tracking-tight">Bağlantılar</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          Shopify, GA4 ve Meta anahtarı yokken örnek kayıtlar durur. Anahtar bağlanınca çekilen kampanya ve oturum
          aynı iş kartına yazılır. Model taslak üretir, reklam hesabına bir şey göndermez.
        </p>
      </div>
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Flag on={flags.shopify} label="Shopify Partner" />
        <Flag on={flags.ga4} label="GA4" />
        <Flag on={flags.meta} label="Meta Ads" />
        <Flag on={flags.claude} label="Claude" />
        <Flag on={flags.grok} label="Grok" />
      </section>
      <section className="grid gap-3">
        <h2 className="font-heading text-2xl">Canlı çekim</h2>
        <SyncLive period={month} />
        <p className="text-sm text-muted-foreground">
          GA4 mülk numarası ve Meta hesap numarası firmanın panel kaydında durur. Shopify için partner paneli ayrıca açılır.
        </p>
        <ExternalLink href="https://partners.shopify.com/">Shopify Partner paneli</ExternalLink>
      </section>
      <section className="grid gap-3">
        <h2 className="font-heading text-2xl">Mağazalar ve uygulamalar</h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {stores.map((store) => (
            <li key={store.id} className="rounded-2xl border bg-card px-4 py-3">
              <p className="font-medium">{store.name}</p>
              <p className="text-sm text-muted-foreground">
                {store.domain || store.planName} · {store.companyName || "Firmaya bağlanmadı"} · {store.source === "live" ? "canlı" : "örnek"}
              </p>
            </li>
          ))}
        </ul>
      </section>
      <section className="grid gap-3">
        <h2 className="font-heading text-2xl">Saklanan paneller</h2>
        <ul className="flex flex-wrap gap-2">
          {counts.map((item) => (
            <li key={item.kind} className="rounded-full border bg-card px-3 py-1 text-sm">
              {CREDENTIAL_KIND_LABEL[item.kind as keyof typeof CREDENTIAL_KIND_LABEL] ?? item.kind}: {item.count}
            </li>
          ))}
        </ul>
      </section>
      <section className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-2xl">Model taslakları</h2>
          <JobDialog
            companies={companies.map((item) => ({ id: item.id, name: item.name }))}
            brands={brands.map((item) => ({ id: item.id, name: item.name, companyId: item.companyId }))}
            tasks={tasks.filter((task) => task.column !== "done").map((task) => ({ id: task.id, name: task.title }))}
          />
        </div>
        <ul className="grid gap-3">
          {jobs.map((job) => (
            <li key={job.id} className="rounded-2xl border bg-card p-4">
              <div className="flex flex-wrap items-center gap-2">
                <ServicePill service={job.service} />
                <p className="font-medium">
                  {PROVIDER_LABEL[job.provider as keyof typeof PROVIDER_LABEL] ?? job.provider} · {JOB_KIND_LABEL[job.kind as keyof typeof JOB_KIND_LABEL] ?? job.kind}
                </p>
                <span className="text-xs text-muted-foreground">{JOB_STATUS_LABEL[job.status] ?? job.status}</span>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                {job.companyName}
                {job.taskTitle ? ` · ${job.taskTitle}` : ""} · {job.createdAt}
              </p>
              {job.result ? <p className="mt-3 text-sm whitespace-pre-wrap">{job.result}</p> : null}
            </li>
          ))}
        </ul>
      </section>
      <p className="text-xs text-muted-foreground">
        Platform etiketleri: {Object.values(PLATFORM_LABEL).join(", ")}. Çift yön bu tabloda: görev kampanyaya, kampanya göreve bağlanır.
      </p>
    </div>
  );
}
