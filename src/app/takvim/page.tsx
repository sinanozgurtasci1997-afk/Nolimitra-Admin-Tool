import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Gate, MonthSwitch, PageFallback } from "@/components/bits";
import { withDesk } from "@/lib/gate";
import { first } from "@/lib/format";
import { isPeriod, istanbulToday, lastDay, monthBounds, weekday } from "@/lib/dates";
import { calendarMarks, syncDesk, type CalendarMark } from "@/lib/queries";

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
    <Suspense fallback={<PageFallback title="Takvim" />}>
      <CalendarPage searchParams={searchParams} />
    </Suspense>
  );
}

async function CalendarPage({ searchParams }: { searchParams: Search }) {
  await connection();
  const params = await searchParams;
  const today = istanbulToday();
  const requested = first(params.ay);
  const month = isPeriod(requested) ? requested : today.slice(0, 7);
  const result = await withDesk(async () => {
    await syncDesk(today);
    return calendarMarks(month, today);
  });
  if (!result.viewer) return <Gate />;
  const marks = result.data;
  const { start } = monthBounds(month);
  const offset = weekday(start);
  const count = lastDay(Number(month.slice(0, 4)), Number(month.slice(5, 7)));
  const cells = [...Array.from({ length: offset }, () => ""), ...Array.from({ length: count }, (_, index) => `${month}-${String(index + 1).padStart(2, "0")}`)];
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-4xl tracking-tight">Takvim</h1>
          <p className="text-sm text-muted-foreground">Kartlar, fatura günleri, yenilemeler ve plan.</p>
        </div>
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
                <p className={day === today ? "text-sm font-semibold text-copper" : "text-sm"}>{Number(day.slice(8))}</p>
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
    </div>
  );
}

