import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Gate, PageFallback } from "@/components/bits";
import { PersonDialog } from "@/components/forms";
import { withDesk } from "@/lib/gate";
import { initials } from "@/lib/format";
import { istanbulToday } from "@/lib/dates";
import { ROLE_LABEL } from "@/lib/labels";
import { listPeople } from "@/lib/queries";

export const instant = false;
export const metadata = { title: "Ekip" };

export default function Page() {
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-4xl tracking-tight">Ekip</h1>
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">
            Kişi panosu, atanan ve atadığı işleri ayırır. E-postayı Cursor hesabıyla eşleştirirseniz özet sizi tanır.
          </p>
        </div>
        <PersonDialog />
      </div>
      <Suspense fallback={<PageFallback title="Ekip" head={false} />}>
        <TeamPage />
      </Suspense>
    </div>
  );
}

async function TeamPage() {
  await connection();
  const today = istanbulToday();
  const result = await withDesk(async (viewer) => ({
    people: await listPeople(today),
    email: viewer.email,
  }));
  if (!result.viewer) return <Gate />;
  const { people, email } = result.data;
  return (
    <div className="grid gap-6">
      <div className="grid gap-3 sm:grid-cols-2">
        {people.map((person) => {
          const mine = email && person.email.toLowerCase() === email.toLowerCase();
          return (
            <Link key={person.id} href={`/ekip/${person.id}`} className="flex gap-4 rounded-2xl border bg-card p-4 hover:border-copper">
              <span className="flex size-12 items-center justify-center rounded-full bg-pine text-sm text-paper">
                {initials(person.name)}
              </span>
              <span>
                <span className="block font-medium">
                  {person.name}
                  {mine ? " · siz" : ""}
                </span>
                <span className="block text-sm text-muted-foreground">
                  {ROLE_LABEL[person.role as keyof typeof ROLE_LABEL] ?? person.role}
                  {person.title ? ` · ${person.title}` : ""}
                </span>
                <span className="mt-1 block text-sm">
                  {person.openCount} açık{person.overdueCount ? `, ${person.overdueCount} gecikti` : ""}
                </span>
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
