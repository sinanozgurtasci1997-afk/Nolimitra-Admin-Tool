import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Gate, MonthSwitch, PageFallback } from "@/components/bits";
import { withDesk } from "@/lib/gate";
import { first } from "@/lib/format";
import { isPeriod, istanbulToday, lastDay, monthBounds, weekday } from "@/lib/dates";
import { resolveActor } from "@/lib/access";
import { calendarMarks, listDayCards, syncDesk, type CalendarMark } from "@/lib/queries";

export const instant = false;
export const metadata = { title: "Takvim" };

type Search = Promise<Record<string, string | string[] | undefined>>;

const KIND: Record<CalendarMark["kind"], string> = {
  task: "Kart",
  bill: "Fatura",
  renewal: "Yenileme",
  plan: "Plan",
};

export default function Page({ searchParams }: { searchParams: Search }) {
  return (
    <div className="grid gap-5">
      <div>
        <h1 className="font-heading text-4xl tracking-tight">Takvim</h1>
        <p className="text-sm text-muted-foreground">Kartlar, fatura günleri, yenilemeler ve plan.</p>
      </div>
      <Suspense fallback={<PageFallback title="Takvim" head={false} />}>
        <CalendarPage searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function CalendarPage({ searchParams }: { searchParams: Search }) {
  await connection();
  const params = await searchParams;
  const today = istanbulToday();
  const requested = first(params.ay);
  const month = isPeriod(requested) ? requested : today.slice(0, 7);
  const gun = first(params.gun);
  const result = await withDesk(async (viewer) => {
    await syncDesk(today);
    const actor = await resolveActor(viewer);
    const access = { personId: actor.personId, role: actor.role };
    const marks = await calendarMarks(month, today, access);
    const day = gun && gun.startsWith(month) ? gun : "";
    const cards = day ? await listDayCards(day, access) : [];
    return { marks, cards, day };
  });
  if (!result.viewer) return <Gate />;
  const { marks, cards, day } = result.data;
  const { start } = monthBounds(month);
  const offset = weekday(start);
  const count = lastDay(Number(month.slice(0, 4)), Number(month.slice(5, 7)));
  const cells = [...Array.from({ length: offset }, () => ""), ...Array.from({ length: count }, (_, index) => `${month}-${String(index + 1).padStart(2, "0")}`)];
  return (
    <div className="grid gap-5">
      <div className="flex justify-end">
        <MonthSwitch path="/takvim" month={month} />
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
        {["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"].map((day) => (
          <div key={day}>{day}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((day, index) => (
          <div key={`${day}-${index}`} className={day ? "min-h-24 rounded-xl border bg-card p-1.5" : "min-h-24"}>
            {day ? (
              <>
                <Link href={`/takvim?ay=${month}&gun=${day}`} className={day === today ? "text-sm font-semibold text-copper" : "text-sm"}>
                  {Number(day.slice(8))}
                </Link>
                <ul className="mt-1 grid gap-1">
                  {marks
                    .filter((mark) => mark.day === day)
                    .slice(0, 3)
                    .map((mark) => (
                      <li key={`${mark.kind}-${mark.href}-${mark.day}`}>
                        <Link href={mark.href} className="block truncate rounded bg-muted px-1 text-[11px] leading-5 hover:bg-secondary">
                          {KIND[mark.kind]} · {mark.title}
                        </Link>
                      </li>
                    ))}
                </ul>
              </>
            ) : null}
          </div>
        ))}
      </div>
      {day ? (
        <section className="grid gap-2">
          <h2 className="font-heading text-2xl">{Number(day.slice(8))} {["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"][Number(day.slice(5, 7)) - 1]}</h2>
          {cards.length === 0 ? <p className="text-sm text-muted-foreground">Bu günde kart yok.</p> : null}
          <ul className="divide-y rounded-2xl border bg-card">
            {cards.map((card) => (
              <li key={card.id}>
                <Link href={`/projeler/${card.projectId}?kart=${card.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-muted/60">
                  <span>
                    <span className="block font-medium">{card.title}</span>
                    <span className="text-sm text-muted-foreground">{card.projectName}</span>
                  </span>
                  <span className="text-right text-sm">
                    <span className="block">{card.edge}</span>
                    <span className="text-muted-foreground">{card.assignee || "Atanan yok"}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

