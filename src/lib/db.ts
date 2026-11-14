import "server-only";

import { AsyncLocalStorage } from "node:async_hooks";
import { readdir, readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";

const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";
const stageStore = new AsyncLocalStorage<"production" | "preview">();

let pool: pg.Pool | undefined;
let local: Promise<PGlite> | undefined;

export function runInStage<T>(stage: "production" | "preview", fn: () => Promise<T>): Promise<T> {
  return stageStore.run(stage, fn);
}

export function isProductionDatabase(): boolean {
  return databaseUrl !== "" && stageStore.getStore() === "production";
}

function productionPool(): boolean {
  return isProductionDatabase();
}

export async function sql<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  const stage = stageStore.getStore();
  if (databaseUrl !== "" && stage === undefined) {
    throw new Error("Veri katmanı oturum aşaması olmadan çağrılamaz.");
  }
  if (productionPool()) {
    pool ??= new pg.Pool({ connectionString: databaseUrl, max: 5 });
    return (await pool.query(text, params)).rows as T[];
  }
  local ??= startLocal().catch((error: unknown) => {
    local = undefined;
    throw error;
  });
  return (await (await local).query<T>(text, params)).rows;
}

async function startLocal(): Promise<PGlite> {
  const db = new PGlite();
  const files = (await readdir("migrations").catch(() => []))
    .filter((file) => file.endsWith(".sql"))
    .sort();
  for (const file of files) {
    await db.exec(await readFile(`migrations/${file}`, "utf8"));
  }
  return db;
}
