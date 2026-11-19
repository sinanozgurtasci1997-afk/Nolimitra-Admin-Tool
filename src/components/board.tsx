"use client";

import { startTransition, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { moveTask } from "@/app/actions";
import { ServicePill } from "@/components/bits";
import { Select } from "@/components/fields";
import { COLUMN_LABEL, COLUMNS } from "@/lib/labels";
import { dueLabel } from "@/lib/dates";

export type BoardTask = {
  id: string;
  title: string;
  companyName: string;
  brandName: string;
  service: string;
  column: string;
  priority: string;
  assigneeName: string;
  due: string;
  overdue: boolean;
  campaignName: string;
};

export function Board({ tasks, today }: { tasks: BoardTask[]; today: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function move(id: string, column: string) {
    start(async () => {
      const result = await moveTask(id, column);
      if (result.error) setError(result.error);
      else {
        setError("");
        startTransition(() => router.refresh());
      }
    });
  }

  return (
    <div className="grid gap-3">
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <div className="flex gap-3 overflow-x-auto pb-2">
        {COLUMNS.map((column) => {
          const cards = tasks.filter((task) => task.column === column);
          return (
            <section
              key={column}
              className="flex w-72 shrink-0 flex-col rounded-2xl border bg-card/80"
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                const id = event.dataTransfer.getData("text/plain");
                if (id) move(id, column);
              }}
            >
              <header className="flex items-center justify-between px-3 py-3">
                <h2 className="text-sm font-medium">{COLUMN_LABEL[column]}</h2>
                <span className="text-xs tabular-nums text-muted-foreground">{cards.length}</span>
              </header>
              <div className="grid gap-2 px-2 pb-3">
                {cards.length === 0 ? <p className="px-2 pb-2 text-xs text-muted-foreground">Boş</p> : null}
                {cards.map((task) => (
                  <article
                    key={task.id}
                    draggable
                    onDragStart={(event) => event.dataTransfer.setData("text/plain", task.id)}
                    className="grid gap-2 rounded-xl border bg-background p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <Link href={`/gorevler/${task.id}`} className="font-medium leading-5 hover:underline">
                        {task.title}
                      </Link>
                      {task.priority === "urgent" || task.priority === "high" ? (
                        <span className="text-[10px] uppercase tracking-wide text-performance">
                          {task.priority === "urgent" ? "Acil" : "Yüksek"}
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {[task.companyName, task.brandName].filter(Boolean).join(" · ") || "Firmasız"}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <ServicePill service={task.service} />
                      {task.assigneeName ? (
                        <span className="text-xs">{task.assigneeName.split(" ")[0]}</span>
                      ) : null}
                      {task.due ? (
                        <span className={task.overdue ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
                          {dueLabel(today, task.due)}
                        </span>
                      ) : null}
                    </div>
                    {task.campaignName ? (
                      <p className="text-xs text-muted-foreground">Bağlı: {task.campaignName}</p>
                    ) : null}
                    <Select
                      aria-label="Sütuna taşı"
                      key={`${task.id}-${task.column}`}
                      defaultValue={task.column}
                      disabled={pending}
                      onChange={(event) => move(task.id, event.target.value)}
                    >
                      {COLUMNS.map((item) => (
                        <option key={item} value={item}>
                          {COLUMN_LABEL[item]}
                        </option>
                      ))}
                    </Select>
                  </article>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
