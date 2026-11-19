import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { EmptyState, Gate, MoneyLock, MonthSwitch, PageFallback, QuarterStrip, ServicePill, Stat } from "@/components/bits";
import { Binder, SampleTools } from "@/components/forms";
import { resolveActor } from "@/lib/access";
import { withDesk } from "@/lib/gate";
import { formatDay, formatMoney, first } from "@/lib/format";
import { dueLabel, isPeriod, istanbulToday } from "@/lib/dates";
import { cardHref, SERVICE_LABEL, SERVICES } from "@/lib/labels";
import {
  listContracts,
  listExpenses,
  listPeople,
  listRenewals,
  listRevenue,
  listMentions,
  listTasks,
  outlookMonths,
  sampleCompanyCount,
  syncDesk,
} from "@/lib/queries";

export const instant = false;

type Search = Promise<Record<string, string | string[] | undefined>>;

export default function Page({ searchParams }: { searchParams: Search }) {
  return (
    <div className="grid gap-8">
      <div>
        <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Ajans masası</p>
        <h1 className="font-heading text-4xl tracking-tight">Özet</h1>
      </div>
      <Suspense fallback={<PageFallback title="Özet" head={false} />}>
        <Dashboard searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Dashboard({ searchParams }: { searchParams: Search }) {
  await connection();
  const params = await searchParams;
  const today = istanbulToday();
  const requested = first(params.ay);
  const month = isPeriod(requested) ? requested : today.slice(0, 7);
  const result = await withDesk(async (viewer) => {
    await syncDesk(today);
    const actor = await resolveActor(viewer);
    const [revenue, expenses, contracts, tasks, people, quarter, renewals, samples, mentions] = await Promise.all([
      listRevenue(month),
      listExpenses(month),
      listContracts(today),
      listTasks({}, today),
      listPeople(today),
      outlookMonths(month, 3),
      listRenewals(today),
      sampleCompanyCount(),
      listMentions(actor.personId ?? ""),
    ]);
    return { revenue, expenses, contracts, tasks, people, quarter, renewals, samples, mentions, actor };
  });
  if (!result.viewer) return <Gate />;
  const { revenue, expenses, contracts, tasks, people, quarter, renewals, samples, mentions, actor } = result.data;
  const viewer = result.viewer;
  const money = actor.money;
  const book = revenue.filter((row) => row.currency === "TRY");
  const expected = book.reduce((sum, row) => sum + row.expected, 0);
  const invoiced = book.reduce((sum, row) => sum + row.invoiced, 0);
  const collected = book.reduce((sum, row) => sum + row.collected, 0);
  const outlookTry = quarter[0]?.total ?? 0;
  const ops = expenses
    .filter((row) => row.currency === "TRY" && row.category !== "reklam_aktarma")
    .reduce((sum, row) => sum + row.amount, 0);
  const passthrough = expenses
    .filter((row) => row.currency === "TRY" && row.category === "reklam_aktarma")
    .reduce((sum, row) => sum + row.amount, 0);
  const kesilecek = book.length ? expected : outlookTry;
  const mine = people.find((person) => person.email && person.email.toLowerCase() === viewer.email.toLowerCase());
  const ending = contracts.filter((item) => item.phase === "ending" || item.phase === "expired").slice(0, 6);
  const overdue = tasks.filter((task) => task.overdue).slice(0, 6);
  const maxService = Math.max(1, ...SERVICES.map((service) => quarter[0]?.lines.find((line) => line.service === service)?.amount ?? 0));

  return (
    <div className="grid gap-8">
      <div className="flex justify-end">
        <MonthSwitch path="/" month={month} />
      </div>
      {money ? <SampleTools count={samples} /> : null}
      {actor.personId ? null : <Binder people={people.map((person) => ({ id: person.id, name: person.name, role: person.role }))} />}
      {mentions.length > 0 ? (
        <section className="grid gap-2">
          <h2 className="font-heading text-2xl">Sana yazılanlar</h2>
          <ul className="divide-y rounded-2xl border bg-card">
            {mentions.map((comment) => (
              <li key={comment.id} className="px-4 py-3 text-sm">
                <p>{comment.body}</p>
                <p className="text-xs text-muted-foreground">{comment.author} · {comment.at}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {money ? <>
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label={book.length ? "Defterde kesilecek" : "Sözleşmeye göre kesilecek"}
          value={formatMoney(kesilecek)}
          hint={book.length ? `Sözleşmeler ${formatMoney(outlookTry)} diyor` : "Defter henüz açılmadı"}
        />
        <Stat label="Faturalanan" value={formatMoney(invoiced)} hint={`${book.length} satır`} />
        <Stat label="Tahsil edilen" value={formatMoney(collected)} />
        <Stat label="Tahsil eksi işletme gideri" value={formatMoney(collected - ops)} hint={`İşletme gideri ${formatMoney(ops)}`} />
      </section>
      {passthrough > 0 ? (
        <p className="text-sm text-muted-foreground">
          Müşteri adına reklam aktarımı {formatMoney(passthrough)}. Bu tutar ajans giderine katılmadı.
        </p>
      ) : null}
      <section className="grid gap-3 lg:grid-cols-3">
        {SERVICES.map((service) => {
          const amount = quarter[0]?.lines.find((line) => line.service === service)?.amount ?? 0;
          return (
            <Link key={service} href={`/hizmet/${service}?ay=${month}`} className="rounded-2xl border bg-card p-4 hover:border-copper">
              <ServicePill service={service} />
              <p className="mt-3 text-2xl font-semibold tabular-nums">{formatMoney(amount)}</p>
              <div className="mt-3 h-1.5 rounded-full bg-muted">
                <div className="h-1.5 rounded-full bg-copper" style={{ width: `${Math.round((amount / maxService) * 100)}%` }} />
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{SERVICE_LABEL[service]} hattı</p>
            </Link>
          );
        })}
      </section>
      <section className="grid gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-heading text-2xl">Önümüzdeki üç ay</h2>
          <Link href={`/aylik?ay=${month}`} className="text-sm underline">
            Deftere geç
          </Link>
        </div>
        <QuarterStrip months={quarter} />
      </section>
      </> : <MoneyLock />}
      <section className="grid gap-3">
        <h2 className="font-heading text-2xl">Yenilenecek kayıtlar</h2>
        {renewals.length === 0 ? (
          <EmptyState title="Yakın yenileme yok" body="Alan adı ve hosting kartına bitiş tarihi yazın. 120 gün içindekiler burada durur." />
        ) : (
          <ul className="divide-y rounded-2xl border bg-card">
            {renewals.slice(0, 6).map((item) => (
              <li key={item.id}>
                <Link href={`/firmalar/${item.companyId}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-muted/60">
                  <span>
                    <span className="block font-medium">{item.label}</span>
                    <span className="text-sm text-muted-foreground">{item.companyName}</span>
                  </span>
                  <span className={item.daysLeft < 0 ? "text-sm text-destructive" : "text-sm"}>
                    {formatDay(item.renewsOn)} · {dueLabel(today, item.renewsOn)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="grid gap-3">
          <h2 className="font-heading text-2xl">Biten sözleşmeler</h2>
          {ending.length === 0 ? <EmptyState title="Yakın bitiş yok" body="45 gün içinde bitecek ya da süresi dolmuş sözleşme görünmüyor." /> : null}
          <ul className="divide-y rounded-2xl border bg-card">
            {ending.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div>
                  <p className="font-medium">{item.companyName}</p>
                  <p className="text-sm text-muted-foreground">{item.title}</p>
                </div>
                <div className="text-right">
                  <ServicePill service={item.service} />
                  <p className="mt-1 text-sm tabular-nums">{formatDay(item.endDate)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
        <section className="grid gap-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-heading text-2xl">Geciken işler</h2>
            <Link href="/projeler" className="text-sm underline">
              Projeler
            </Link>
          </div>
          {overdue.length === 0 ? <EmptyState title="Gecikme yok" body="Termini geçmiş açık görev kalmadı." /> : null}
          <ul className="divide-y rounded-2xl border bg-card">
            {overdue.map((task) => (
              <li key={task.id}>
                <Link href={cardHref(task.id, task.projectId)} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-muted/60">
                  <span>
                    <span className="block font-medium">{task.title}</span>
                    <span className="text-sm text-muted-foreground">{task.assigneeName || "Atanmadı"}</span>
                  </span>
                  <span className="text-sm text-destructive">{dueLabel(today, task.due)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <section className="grid gap-3">
        <h2 className="font-heading text-2xl">{mine ? `${mine.name} ve ekip` : "Ekip yükü"}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {people.map((person) => (
            <Link key={person.id} href={`/ekip/${person.id}`} className="rounded-2xl border bg-card px-4 py-3 hover:border-copper">
              <p className="font-medium">{person.name}</p>
              <p className="text-sm text-muted-foreground">{person.openCount} açık</p>
              {person.overdueCount > 0 ? <p className="text-sm text-destructive">{person.overdueCount} gecikti</p> : null}
              {mine?.id === person.id ? <p className="mt-1 text-xs text-copper">Sizin masa</p> : null}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
