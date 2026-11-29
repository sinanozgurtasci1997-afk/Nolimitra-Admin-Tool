"use server";

import { revalidatePath } from "next/cache";
import type { ActionState } from "@/lib/action-state";
import { bindActor, resolveActor } from "@/lib/access";
import { boardRole, isBoardRole, isWorkspaceRole, type BoardRole } from "@/lib/board-access";
import { extractItems } from "@/lib/marks";
import { actorName, withDesk, type Viewer } from "@/lib/gate";
import { sql } from "@/lib/db";
import { draftWithModel, fetchGa4Summary, fetchMetaCampaigns, fetchShopifyApps } from "@/lib/connectors";
import { newId, revealCredential } from "@/lib/queries";
import { clearSampleData, insertSample } from "@/lib/seed";
import {
  CAMPAIGN_STATUSES,
  COLUMNS,
  COMPANY_STATUSES,
  CONTRACT_STATUSES,
  CREDENTIAL_KINDS,
  CURRENCIES,
  EXPENSE_CATEGORIES,
  EXPENSE_STATUSES,
  DEFAULT_LISTS,
  isOneOf,
  JOB_KINDS,
  LABEL_COLORS,
  PLATFORMS,
  PRIORITIES,
  PROVIDERS,
  REVENUE_STATUSES,
  ROLES,
} from "@/lib/labels";
import { addMonths, isPeriod, istanbulToday } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import { dirtyDesk, ensureMonth } from "@/lib/queries";
import {
  fail,
  isId,
  readChoice,
  readDay,
  readIdField,
  readMoney,
  cleanMultiline,
  readNotes,
  readOptional,
  readPeriod,
  readRequired,
  readService,
  readUrl,
} from "@/lib/validators";

async function run(fn: (viewer: Viewer) => Promise<ActionState>): Promise<ActionState> {
  const result = await withDesk(fn);
  if (!result.viewer) return { error: "Oturum gerekli.", done: false };
  return result.data;
}

async function allow(viewer: Viewer, projectId: string, need: BoardRole): Promise<ActionState | null> {
  if (!projectId) return { error: "Bu pano sana açık değil.", done: false };
  const actor = await resolveActor(viewer);
  const role = await boardRole(actor.personId, actor.role, projectId);
  if (!role) return { error: "Bu pano sana açık değil.", done: false };
  if (need === "read") return null;
  if (need === "edit" && (role === "edit" || role === "admin")) return null;
  if (need === "admin" && role === "admin") return null;
  return { error: "Bu işlem için yazma yetkin yok.", done: false };
}

async function projectOfTask(taskId: string): Promise<string> {
  const rows = await sql<{ project_id: string }>(
    "select l.project_id from tasks t join project_lists l on l.id = t.list_id where t.id = $1",
    [taskId],
  );
  return rows[0]?.project_id ?? "";
}

async function projectOfList(listId: string): Promise<string> {
  const rows = await sql<{ project_id: string }>("select project_id from project_lists where id = $1", [listId]);
  return rows[0]?.project_id ?? "";
}

async function projectOfCheck(itemId: string): Promise<string> {
  const rows = await sql<{ project_id: string }>(
    `select l.project_id from checklist_items c
     join tasks t on t.id = c.task_id
     join project_lists l on l.id = t.list_id
     where c.id = $1`,
    [itemId],
  );
  return rows[0]?.project_id ?? "";
}

async function fulfillInvites(personId: string, email: string) {
  if (!email) return;
  const spaces = await sql<{ id: string; workspace_id: string; role: string }>(
    "select id, workspace_id, role from workspace_invites where lower(email) = lower($1) and status = 'pending'",
    [email],
  );
  for (const invite of spaces) {
    if (!isWorkspaceRole(invite.role)) continue;
    await sql(
      `insert into workspace_members (workspace_id, person_id, role) values ($1,$2,$3)
       on conflict (workspace_id, person_id) do nothing`,
      [invite.workspace_id, personId, invite.role],
    );
    await sql("update workspace_invites set status = 'joined' where id = $1", [invite.id]);
  }
  const invites = await sql<{ id: string; project_id: string; role: string }>(
    "select id, project_id, role from project_invites where lower(email) = lower($1) and status = 'pending'",
    [email],
  );
  for (const invite of invites) {
    if (!isBoardRole(invite.role)) continue;
    await sql(
      `insert into project_members (project_id, person_id, role) values ($1,$2,$3)
       on conflict (project_id, person_id) do update set role = excluded.role`,
      [invite.project_id, personId, invite.role],
    );
    await sql("update project_invites set status = 'joined' where id = $1", [invite.id]);
  }
}

function saved(go?: string): ActionState {
  revalidatePath("/", "layout");
  return go ? { error: "", done: true, go } : { error: "", done: true };
}

function finish(form?: FormData, extra?: Pick<ActionState, "id">): ActionState {
  if (form?.get("quiet") === "1") return { error: "", done: true, ...extra };
  return { ...saved(), ...extra };
}

function chosenId(form: FormData, key = "id"): string {
  const value = String(form.get(key) ?? "").trim();
  return value && isId(value) ? value : newId();
}

async function exists(table: "people" | "companies" | "brands" | "campaigns" | "contracts" | "tasks", id: string) {
  if (!id) return true;
  const rows = await sql(`select 1 as ok from ${table} where id = $1`, [id]);
  return rows.length > 0;
}

function emailOf(form: FormData): string | { error: string } {
  const value = readOptional(form, "email", 160).toLowerCase();
  if (!value) return "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return { error: "E-posta geçersiz." };
  return value;
}

export async function saveCompany(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    const idRaw = readIdField(form, "id", false);
    if (fail(idRaw)) return { error: idRaw.error, done: false };
    const name = readRequired(form, "name", 120, "Firma adı");
    if (fail(name)) return { error: name.error, done: false };
    const status = readChoice(form, "status", COMPANY_STATUSES, "Durum");
    if (fail(status) || !status) return { error: "Durum geçersiz.", done: false };
    const email = emailOf(form);
    if (fail(email)) return { error: email.error, done: false };
    const id = idRaw || newId();
    if (idRaw && !(await exists("companies", idRaw))) return { error: "Firma bulunamadı.", done: false };
    const website = readUrl(form, "website");
    if (fail(website)) return { error: website.error, done: false };
    const fields = [
      readOptional(form, "legal_name", 160),
      readOptional(form, "tax_no", 20),
      readOptional(form, "tax_office", 80),
      readOptional(form, "sector", 80),
      readOptional(form, "contact_name", 120),
      email,
      readOptional(form, "phone", 40),
      readOptional(form, "city", 80),
      readOptional(form, "address", 240),
      website,
      readNotes(form),
    ] as const;
    if (idRaw) {
      await sql(
        `update companies set name=$2, legal_name=$3, tax_no=$4, tax_office=$5, sector=$6, status=$7,
         contact_name=$8, email=$9, phone=$10, city=$11, address=$12, website=$13, notes=$14 where id=$1`,
        [id, name, ...fields.slice(0, 4), status, ...fields.slice(4)],
      );
    } else {
      await sql(
        `insert into companies (
          id, name, legal_name, tax_no, tax_office, sector, status, contact_name, email, phone, city, address, website, notes, is_sample
        ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,false)`,
        [id, name, ...fields.slice(0, 4), status, ...fields.slice(4)],
      );
      await sql(
        `insert into boards (id, name, kind, company_id, is_sample) values ($1, $2, 'company', $3, false)
         on conflict (id) do nothing`,
        [`b_${id}`, name, id],
      );
    }
    return saved(idRaw ? undefined : `/firmalar/${id}`);
  });
}

export async function saveBrand(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    const companyId = readIdField(form, "company_id", true);
    if (fail(companyId)) return { error: companyId.error, done: false };
    const idRaw = readIdField(form, "id", false);
    if (fail(idRaw)) return { error: idRaw.error, done: false };
    if (!(await exists("companies", companyId))) return { error: "Firma bulunamadı.", done: false };
    const name = readRequired(form, "name", 120, "Marka adı");
    if (fail(name)) return { error: name.error, done: false };
    const website = readUrl(form, "website");
    if (fail(website)) return { error: website.error, done: false };
    const notes = readNotes(form);
    if (idRaw) {
      const updated = await sql(
        "update brands set name = $3, website = $4, notes = $5 where id = $1 and company_id = $2 returning id",
        [idRaw, companyId, name, website, notes],
      );
      if (!updated.length) return { error: "Marka bulunamadı.", done: false };
      return saved();
    }
    await sql(
      `insert into brands (id, company_id, name, website, notes, is_sample) values ($1, $2, $3, $4, $5, false)`,
      [newId(), companyId, name, website, notes],
    );
    return saved();
  });
}

export async function deleteBrand(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    if (form.get("confirm") !== "1") return { error: "Silmek için onay kutusunu işaretleyin.", done: false };
    const id = readIdField(form, "id", true);
    if (fail(id)) return { error: id.error, done: false };
    await sql("delete from brands where id = $1", [id]);
    return saved();
  });
}

export async function saveContract(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const denied = await requireMoney(viewer);
    if (denied) return denied;
    const companyId = readIdField(form, "company_id", true);
    if (fail(companyId)) return { error: companyId.error, done: false };
    const brandId = readIdField(form, "brand_id", false);
    if (fail(brandId)) return { error: brandId.error, done: false };
    if (!(await exists("companies", companyId))) return { error: "Firma bulunamadı.", done: false };
    if (brandId) {
      const match = await sql("select 1 as ok from brands where id = $1 and company_id = $2", [brandId, companyId]);
      if (!match.length) return { error: "Marka bu firmaya ait değil.", done: false };
    }
    const service = readService(form, true);
    if (fail(service) || !service) return { error: "Hizmet hattı geçersiz.", done: false };
    const title = readRequired(form, "title", 160, "Sözleşme adı");
    if (fail(title)) return { error: title.error, done: false };
    const start = readDay(form, "start_date", "Başlangıç", true);
    if (fail(start)) return { error: start.error, done: false };
    const end = readDay(form, "end_date", "Bitiş", true);
    if (fail(end)) return { error: end.error, done: false };
    if (end < start) return { error: "Bitiş, başlangıçtan önce olamaz.", done: false };
    const fee = readMoney(form, "monthly_fee", "Aylık ücret");
    if (fail(fee)) return { error: fee.error, done: false };
    const currency = readChoice(form, "currency", CURRENCIES, "Para birimi");
    if (fail(currency) || !currency) return { error: "Para birimi geçersiz.", done: false };
    const billingDay = Number(String(form.get("billing_day") ?? "1"));
    if (!Number.isInteger(billingDay) || billingDay < 1 || billingDay > 28) {
      return { error: "Fatura günü 1 ile 28 arasında olmalı.", done: false };
    }
    const status = readChoice(form, "status", CONTRACT_STATUSES, "Durum");
    if (fail(status) || !status) return { error: "Durum geçersiz.", done: false };
    const idRaw = readIdField(form, "id", false);
    if (fail(idRaw)) return { error: idRaw.error, done: false };
    const notes = readNotes(form);
    const autoRenew = form.get("auto_renew") === "1";
    if (idRaw) {
      const previous = await sql<{ monthly_fee: string; end_date: string; currency: string }>(
        "select monthly_fee, end_date, currency from contracts where id = $1 and company_id = $2",
        [idRaw, companyId],
      );
      if (!previous[0]) return { error: "Sözleşme bulunamadı.", done: false };
      await sql(
        `update contracts set brand_id=$2, service=$3, title=$4, start_date=$5, end_date=$6, monthly_fee=$7,
         currency=$8, billing_day=$9, status=$10, auto_renew=$11, notes=$12 where id=$1`,
        [idRaw, brandId || null, service, title, start, end, fee, currency, billingDay, status, autoRenew, notes],
      );
      await sql(
        `update revenue_entries set expected_amount = $2
         where contract_id = $1 and status = 'planned' and invoiced_amount = 0 and collected_amount = 0`,
        [idRaw, fee],
      );
      const changes: string[] = [];
      if (Number(previous[0].monthly_fee) !== fee) {
        changes.push(`Aylık ücret ${formatMoney(fee, currency)} oldu.`);
      }
      if (previous[0].end_date !== end) changes.push(`Bitiş ${end} oldu.`);
      if (changes.length) {
        await sql("insert into contract_events (id, contract_id, actor_name, body) values ($1,$2,$3,$4)", [
          newId(),
          idRaw,
          viewer.kind === "key" ? `Anahtar ${viewer.name}` : viewer.name,
          changes.join(" "),
        ]);
      }
      dirtyDesk();
      return saved();
    }
    const id = newId();
    await sql(
      `insert into contracts (
        id, company_id, brand_id, service, title, start_date, end_date, monthly_fee, currency, billing_day, status, auto_renew, notes, is_sample
      ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,false)`,
      [id, companyId, brandId || null, service, title, start, end, fee, currency, billingDay, status, autoRenew, notes],
    );
    dirtyDesk();
    return saved(`/sozlesmeler/${id}`);
  });
}

export async function renewContract(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const denied = await requireMoney(viewer);
    if (denied) return denied;
    const id = readIdField(form, "id", true);
    if (fail(id)) return { error: id.error, done: false };
    const months = Number(String(form.get("months") ?? ""));
    if (!Number.isInteger(months) || months < 1 || months > 36) {
      return { error: "Uzatma 1 ile 36 ay arasında olmalı.", done: false };
    }
    const feeRaw = String(form.get("monthly_fee") ?? "").trim();
    let nextFee: number | null = null;
    if (feeRaw) {
      const parsed = readMoney(form, "monthly_fee", "Yeni aylık ücret");
      if (fail(parsed)) return { error: parsed.error, done: false };
      nextFee = parsed;
    }
    const rows = await sql<{ end_date: string; monthly_fee: string; status: string; currency: string }>(
      "select end_date, monthly_fee, status, currency from contracts where id = $1",
      [id],
    );
    if (!rows[0]) return { error: "Sözleşme bulunamadı.", done: false };
    if (rows[0].status === "cancelled") return { error: "İptal edilmiş sözleşme uzatılamaz.", done: false };
    const today = istanbulToday();
    const base = rows[0].end_date >= today ? rows[0].end_date : today;
    const end = addMonths(base, months);
    const fee = nextFee ?? Number(rows[0].monthly_fee);
    await sql("update contracts set end_date = $2, monthly_fee = $3, status = 'active' where id = $1", [id, end, fee]);
    await sql(
      `update revenue_entries set expected_amount = $2
       where contract_id = $1 and status = 'planned' and invoiced_amount = 0 and collected_amount = 0`,
      [id, fee],
    );
    await sql("insert into contract_events (id, contract_id, actor_name, body) values ($1,$2,$3,$4)", [
      newId(),
      id,
      viewer.kind === "key" ? `Anahtar ${viewer.name}` : viewer.name,
      `${months} ay uzatıldı. Yeni bitiş ${end}. Aylık ücret ${formatMoney(fee, rows[0].currency)}.`,
    ]);
    dirtyDesk();
    return saved();
  });
}

export async function saveTask(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const idRaw = readIdField(form, "id", false);
    if (fail(idRaw)) return { error: idRaw.error, done: false };
    const title = readRequired(form, "title", 180, "Görev");
    if (fail(title)) return { error: title.error, done: false };
    const column = readChoice(form, "column_key", COLUMNS, "Sütun");
    if (fail(column) || !column) return { error: "Sütun geçersiz.", done: false };
    const priority = readChoice(form, "priority", PRIORITIES, "Öncelik");
    if (fail(priority) || !priority) return { error: "Öncelik geçersiz.", done: false };
    const service = readService(form, false);
    if (fail(service)) return { error: service.error, done: false };
    const companyId = readIdField(form, "company_id", false);
    if (fail(companyId)) return { error: companyId.error, done: false };
    const brandId = readIdField(form, "brand_id", false);
    if (fail(brandId)) return { error: brandId.error, done: false };
    const assigneeId = readIdField(form, "assignee_id", false);
    if (fail(assigneeId)) return { error: assigneeId.error, done: false };
    const reporterId = readIdField(form, "reporter_id", false);
    if (fail(reporterId)) return { error: reporterId.error, done: false };
    const campaignId = readIdField(form, "campaign_id", false);
    if (fail(campaignId)) return { error: campaignId.error, done: false };
    const contractId = readIdField(form, "contract_id", false);
    if (fail(contractId)) return { error: contractId.error, done: false };
    if (companyId && !(await exists("companies", companyId))) return { error: "Firma bulunamadı.", done: false };
    if (brandId) {
      const match = await sql("select company_id from brands where id = $1", [brandId]);
      if (!match.length || (companyId && String(match[0].company_id) !== companyId)) {
        return { error: "Marka bu firmaya ait değil.", done: false };
      }
    }
    if (assigneeId && !(await exists("people", assigneeId))) return { error: "Kişi bulunamadı.", done: false };
    if (reporterId && !(await exists("people", reporterId))) return { error: "Kişi bulunamadı.", done: false };
    if (campaignId && !(await exists("campaigns", campaignId))) return { error: "Kampanya bulunamadı.", done: false };
    const due = readDay(form, "due_date", "Termin", false);
    if (fail(due)) return { error: due.error, done: false };
    const description = readNotes(form, "description");
    const values = [
      title,
      description,
      companyId || null,
      brandId || null,
      service || null,
      column,
      priority,
      assigneeId || null,
      reporterId || null,
      due || null,
      contractId || null,
      campaignId || null,
    ];
    if (idRaw) {
      if (!(await exists("tasks", idRaw))) return { error: "Görev bulunamadı.", done: false };
      const previous = await sql<{ column_key: string; assignee_id: string | null }>(
        "select column_key, assignee_id from tasks where id = $1",
        [idRaw],
      );
      await sql(
        `update tasks set title=$2, description=$3, company_id=$4, brand_id=$5, service=$6, column_key=$7,
         priority=$8, assignee_id=$9, reporter_id=$10, due_date=$11, contract_id=$12, campaign_id=$13, updated_at=now()
         where id=$1`,
        [idRaw, ...values],
      );
      const notes: string[] = [];
      if (previous[0] && previous[0].column_key !== column) notes.push("Sütun değişti.");
      if (previous[0] && (previous[0].assignee_id ?? "") !== (assigneeId || "")) notes.push("Atanan kişi değişti.");
      if (notes.length) {
        await sql("insert into task_events (id, task_id, actor_name, body) values ($1, $2, $3, $4)", [
          newId(),
          idRaw,
          actorName(viewer),
          notes.join(" "),
        ]);
      }
      return saved();
    }
    const id = newId();
    await sql(
      `insert into tasks (
        id, title, description, company_id, brand_id, service, column_key, priority, assignee_id, reporter_id,
        due_date, contract_id, campaign_id, sort_order, is_sample
      ) values (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,
        (select coalesce(max(sort_order), 0) + 1 from tasks where column_key = $7),
        false
      )`,
      [id, ...values],
    );
    await sql("insert into task_events (id, task_id, actor_name, body) values ($1, $2, $3, $4)", [
      newId(),
      id,
      actorName(viewer),
      "Görev açıldı.",
    ]);
    return saved(`/gorevler/${id}`);
  });
}

export async function moveTask(id: string, column: string): Promise<ActionState> {
  return run(async (viewer) => {
    if (!isId(id) || !isOneOf(column, COLUMNS)) return { error: "Görev taşınamadı.", done: false };
    const rows = await sql<{ column_key: string }>("select column_key from tasks where id = $1", [id]);
    if (!rows[0]) return { error: "Görev bulunamadı.", done: false };
    if (rows[0].column_key === column) return { error: "", done: true };
    await sql(
      `update tasks set column_key = $2, sort_order = (select coalesce(max(sort_order), 0) + 1 from tasks where column_key = $2), updated_at = now() where id = $1`,
      [id, column],
    );
    await sql("insert into task_events (id, task_id, actor_name, body) values ($1, $2, $3, $4)", [
      newId(),
      id,
      actorName(viewer),
      "Sütun değişti.",
    ]);
    return saved();
  });
}

export async function deleteTask(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    if (form.get("confirm") !== "1") return { error: "Silmek için onay kutusunu işaretleyin.", done: false };
    const id = readIdField(form, "id", true);
    if (fail(id)) return { error: id.error, done: false };
    await sql("delete from tasks where id = $1", [id]);
    return saved("/gorevler");
  });
}

export async function saveExpense(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const denied = await requireMoney(viewer);
    if (denied) return denied;
    const period = readPeriod(form);
    if (fail(period)) return { error: period.error, done: false };
    const category = readChoice(form, "category", EXPENSE_CATEGORIES, "Kalem");
    if (fail(category) || !category) return { error: "Kalem geçersiz.", done: false };
    const amount = readMoney(form, "amount", "Tutar");
    if (fail(amount)) return { error: amount.error, done: false };
    const status = readChoice(form, "status", EXPENSE_STATUSES, "Durum");
    if (fail(status) || !status) return { error: "Durum geçersiz.", done: false };
    const service = readService(form, false);
    if (fail(service)) return { error: service.error, done: false };
    const companyId = readIdField(form, "company_id", false);
    if (fail(companyId)) return { error: companyId.error, done: false };
    if (companyId && !(await exists("companies", companyId))) return { error: "Firma bulunamadı.", done: false };
    const idRaw = readIdField(form, "id", false);
    if (fail(idRaw)) return { error: idRaw.error, done: false };
    const vendor = readOptional(form, "vendor", 120);
    const notes = readNotes(form);
    if (idRaw) {
      const updated = await sql(
        `update expenses set period=$2, category=$3, vendor=$4, service=$5, company_id=$6, amount=$7, status=$8, notes=$9
         where id=$1 returning id`,
        [idRaw, period, category, vendor, service || null, companyId || null, amount, status, notes],
      );
      if (!updated.length) return { error: "Gider bulunamadı.", done: false };
      return saved();
    }
    await sql(
      `insert into expenses (id, period, category, vendor, service, company_id, amount, currency, status, notes, is_sample)
       values ($1,$2,$3,$4,$5,$6,$7,'TRY',$8,$9,false)`,
      [newId(), period, category, vendor, service || null, companyId || null, amount, status, notes],
    );
    return saved();
  });
}

export async function deleteExpense(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const denied = await requireMoney(viewer);
    if (denied) return denied;
    const id = readIdField(form, "id", true);
    if (fail(id)) return { error: id.error, done: false };
    await sql("delete from expenses where id = $1", [id]);
    return saved();
  });
}

export async function saveRevenue(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const denied = await requireMoney(viewer);
    if (denied) return denied;
    const id = readIdField(form, "id", true);
    if (fail(id)) return { error: id.error, done: false };
    const expected = readMoney(form, "expected_amount", "Kesilecek");
    const invoiced = readMoney(form, "invoiced_amount", "Faturalanan");
    const collected = readMoney(form, "collected_amount", "Tahsil");
    if (fail(expected)) return { error: expected.error, done: false };
    if (fail(invoiced)) return { error: invoiced.error, done: false };
    if (fail(collected)) return { error: collected.error, done: false };
    const status = readChoice(form, "status", REVENUE_STATUSES, "Durum");
    if (fail(status) || !status) return { error: "Durum geçersiz.", done: false };
    const updated = await sql("update revenue_entries set expected_amount=$2, invoiced_amount=$3, collected_amount=$4, status=$5, notes=$6 where id=$1 returning id", [
      id,
      expected,
      invoiced,
      collected,
      status,
      readNotes(form),
    ]);
    if (!updated.length) return { error: "Satır bulunamadı.", done: false };
    return saved();
  });
}

async function refreshRevenue(id: string) {
  const moves = await sql<{ kind: string; amount: string }>(
    "select kind, amount from ledger_moves where revenue_id = $1",
    [id],
  );
  const invoiced = moves.filter((row) => row.kind === "invoice").reduce((sum, row) => sum + Number(row.amount), 0);
  const collected = moves.filter((row) => row.kind === "collection").reduce((sum, row) => sum + Number(row.amount), 0);
  const status = invoiced <= 0 ? "planned" : collected <= 0 ? "invoiced" : collected < invoiced ? "partial" : "collected";
  await sql(
    "update revenue_entries set invoiced_amount = $2, collected_amount = $3, status = $4 where id = $1",
    [id, invoiced, collected, status],
  );
}

export async function postInvoice(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const denied = await requireMoney(viewer);
    if (denied) return denied;
    const id = readIdField(form, "revenue_id", true);
    if (fail(id)) return { error: id.error, done: false };
    const day = readDay(form, "entry_date", "Fatura tarihi", true);
    if (fail(day)) return { error: day.error, done: false };
    const amount = readMoney(form, "amount", "Fatura tutarı");
    if (fail(amount) || amount <= 0) return { error: "Fatura tutarı gerekli.", done: false };
    const reference = readOptional(form, "reference", 40);
    const rows = await sql("select id from revenue_entries where id = $1", [id]);
    if (!rows.length) return { error: "Satır bulunamadı.", done: false };
    const existing = await sql("select id from ledger_moves where revenue_id = $1 and kind = 'invoice'", [id]);
    if (existing.length) return { error: "Bu satırın faturası var.", done: false };
    await sql(
      "insert into ledger_moves (id, revenue_id, kind, amount, entry_date, reference, notes) values ($1,$2,'invoice',$3,$4,$5,'')",
      [newId(), id, amount, day, reference],
    );
    await refreshRevenue(id);
    return saved();
  });
}

export async function postCollection(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const denied = await requireMoney(viewer);
    if (denied) return denied;
    const id = readIdField(form, "revenue_id", true);
    if (fail(id)) return { error: id.error, done: false };
    const day = readDay(form, "entry_date", "Tahsilat tarihi", true);
    if (fail(day)) return { error: day.error, done: false };
    const amount = readMoney(form, "amount", "Tahsilat");
    if (fail(amount) || amount <= 0) return { error: "Tahsilat tutarı gerekli.", done: false };
    const invoice = await sql("select id from ledger_moves where revenue_id = $1 and kind = 'invoice'", [id]);
    if (!invoice.length) return { error: "Önce fatura kesilir.", done: false };
    await sql(
      "insert into ledger_moves (id, revenue_id, kind, amount, entry_date, reference, notes) values ($1,$2,'collection',$3,$4,'',$5)",
      [newId(), id, amount, day, readNotes(form)],
    );
    await refreshRevenue(id);
    return saved();
  });
}

export async function postPayment(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const denied = await requireMoney(viewer);
    if (denied) return denied;
    const id = readIdField(form, "expense_id", true);
    if (fail(id)) return { error: id.error, done: false };
    const day = readDay(form, "entry_date", "Ödeme tarihi", true);
    if (fail(day)) return { error: day.error, done: false };
    const rows = await sql<{ amount: string }>("select amount from expenses where id = $1", [id]);
    if (!rows.length) return { error: "Gider bulunamadı.", done: false };
    const existing = await sql("select id from ledger_moves where expense_id = $1 and kind = 'payment'", [id]);
    if (existing.length) return { error: "Ödeme kaydı var.", done: false };
    await sql(
      "insert into ledger_moves (id, expense_id, kind, amount, entry_date, reference, notes) values ($1,$2,'payment',$3,$4,'',$5)",
      [newId(), id, rows[0].amount, day, readNotes(form)],
    );
    await sql("update expenses set status = 'paid' where id = $1", [id]);
    return saved();
  });
}

export async function openMonth(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const denied = await requireMoney(viewer);
    if (denied) return denied;
    const period = readPeriod(form);
    if (fail(period)) return { error: period.error, done: false };
    const count = await ensureMonth(period);
    if (!count) return { error: "", done: true, note: "Bu ayın satırları zaten duruyor.", refresh: false };
    revalidatePath("/aylik");
    return { error: "", done: true, note: `${count} satır açıldı.` };
  });
}

export async function saveCredential(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    const companyId = readIdField(form, "company_id", true);
    if (fail(companyId)) return { error: companyId.error, done: false };
    if (!(await exists("companies", companyId))) return { error: "Firma bulunamadı.", done: false };
    const brandId = readIdField(form, "brand_id", false);
    if (fail(brandId)) return { error: brandId.error, done: false };
    const kind = readChoice(form, "kind", CREDENTIAL_KINDS, "Tür");
    if (fail(kind) || !kind) return { error: "Tür geçersiz.", done: false };
    const label = readRequired(form, "label", 120, "Ad");
    if (fail(label)) return { error: label.error, done: false };
    const url = readUrl(form);
    if (fail(url)) return { error: url.error, done: false };
    const secret = String(form.get("secret") ?? "").slice(0, 2000);
    const renews = readDay(form, "renews_on", "Yenileme", false);
    if (fail(renews)) return { error: renews.error, done: false };
    const username = readOptional(form, "username", 120);
    const externalRef = readOptional(form, "external_ref", 160);
    const notes = readNotes(form);
    const idRaw = readIdField(form, "id", false);
    if (fail(idRaw)) return { error: idRaw.error, done: false };
    if (idRaw) {
      const updated = await sql(
        `update credentials set brand_id=$2, kind=$3, label=$4, url=$5, username=$6,
         secret = case when $7 = '' then secret else $7 end,
         external_ref=$8, notes=$9, renews_on=$10, updated_at=now()
         where id=$1 and company_id=$11 returning id`,
        [idRaw, brandId || null, kind, label, url, username, secret, externalRef, notes, renews, companyId],
      );
      if (!updated.length) return { error: "Kayıt bulunamadı.", done: false };
      return saved();
    }
    await sql(
      `insert into credentials (id, company_id, brand_id, kind, label, url, username, secret, external_ref, notes, renews_on, is_sample)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,false)`,
      [newId(), companyId, brandId || null, kind, label, url, username, secret, externalRef, notes, renews],
    );
    return saved();
  });
}

export async function deleteCredential(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    if (form.get("confirm") !== "1") return { error: "Silmek için onay kutusunu işaretleyin.", done: false };
    const id = readIdField(form, "id", true);
    if (fail(id)) return { error: id.error, done: false };
    await sql("delete from credentials where id = $1", [id]);
    return saved();
  });
}

export async function revealSecret(id: string): Promise<ActionState> {
  return run(async (viewer) => {
    const actor = await resolveActor(viewer);
    if (!actor.money) return { error: "Kasayı yürütme ve finans açar.", done: false };
    if (!isId(id)) return { error: "Kayıt bulunamadı.", done: false };
    const secret = await revealCredential(id);
    if (secret === null) return { error: "Kayıt bulunamadı.", done: false };
    return { error: "", done: true, secret };
  });
}

export async function saveCampaign(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    const companyId = readIdField(form, "company_id", true);
    if (fail(companyId)) return { error: companyId.error, done: false };
    if (!(await exists("companies", companyId))) return { error: "Firma bulunamadı.", done: false };
    const brandId = readIdField(form, "brand_id", false);
    if (fail(brandId)) return { error: brandId.error, done: false };
    const service = readService(form, true);
    if (fail(service) || !service) return { error: "Hizmet hattı geçersiz.", done: false };
    const platform = readChoice(form, "platform", PLATFORMS, "Platform");
    if (fail(platform) || !platform) return { error: "Platform geçersiz.", done: false };
    const name = readRequired(form, "name", 160, "Ad");
    if (fail(name)) return { error: name.error, done: false };
    const period = readPeriod(form);
    if (fail(period)) return { error: period.error, done: false };
    const budget = readMoney(form, "budget", "Bütçe");
    const spend = readMoney(form, "spend", "Harcama");
    if (fail(budget)) return { error: budget.error, done: false };
    if (fail(spend)) return { error: spend.error, done: false };
    const status = readChoice(form, "status", CAMPAIGN_STATUSES, "Durum");
    if (fail(status) || !status) return { error: "Durum geçersiz.", done: false };
    await sql(
      `insert into campaigns (
        id, company_id, brand_id, service, platform, name, status, period, budget, spend, result_label, result_value, source, notes, is_sample
      ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'manual',$13,false)`,
      [
        newId(),
        companyId,
        brandId || null,
        service,
        platform,
        name,
        status,
        period,
        budget,
        spend,
        readOptional(form, "result_label", 40),
        readOptional(form, "result_value", 40),
        readNotes(form),
      ],
    );
    return saved();
  });
}

export async function savePerson(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    const id = readIdField(form, "id", true);
    if (fail(id)) return { error: id.error, done: false };
    const name = readRequired(form, "name", 120, "Ad");
    if (fail(name)) return { error: name.error, done: false };
    const email = emailOf(form);
    if (fail(email)) return { error: email.error, done: false };
    const role = readChoice(form, "role", ROLES, "Rol");
    if (fail(role) || !role) return { error: "Rol geçersiz.", done: false };
    const updated = await sql(
      "update people set name=$2, email=$3, role=$4, title=$5, active=$6 where id=$1 returning id",
      [id, name, email, role, readOptional(form, "title", 120), form.get("active") === "1"],
    );
    if (!updated.length) return { error: "Kişi bulunamadı.", done: false };
    if (email) await fulfillInvites(id, email);
    return saved();
  });
}

export async function createPerson(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    const name = readRequired(form, "name", 120, "Ad");
    if (fail(name)) return { error: name.error, done: false };
    const email = emailOf(form);
    if (fail(email)) return { error: email.error, done: false };
    const role = readChoice(form, "role", ROLES, "Rol");
    if (fail(role) || !role) return { error: "Rol geçersiz.", done: false };
    const id = newId();
    await sql(
      "insert into people (id, name, email, role, title, active, is_sample) values ($1,$2,$3,$4,$5,true,false)",
      [id, name, email, role, readOptional(form, "title", 120)],
    );
    if (email) await fulfillInvites(id, email);
    return saved(`/ekip/${id}`);
  });
}

export async function createJob(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const provider = readChoice(form, "provider", PROVIDERS, "Model");
    if (fail(provider) || !provider) return { error: "Model geçersiz.", done: false };
    const kind = readChoice(form, "kind", JOB_KINDS, "İş");
    if (fail(kind) || !kind) return { error: "İş türü geçersiz.", done: false };
    const service = readService(form, true);
    if (fail(service) || !service) return { error: "Hizmet hattı geçersiz.", done: false };
    const companyId = readIdField(form, "company_id", false);
    const brandId = readIdField(form, "brand_id", false);
    const taskId = readIdField(form, "task_id", false);
    if (fail(companyId) || fail(brandId) || fail(taskId)) return { error: "Kayıt bulunamadı.", done: false };
    const ask = readNotes(form, "prompt");
    if (ask.length < 8) return { error: "Ne üretileceğini bir cümleyle yazın.", done: false };
    let context = "";
    if (companyId) {
      const rows = await sql<{ name: string }>("select name from companies where id = $1", [companyId]);
      if (!rows[0]) return { error: "Firma bulunamadı.", done: false };
      context += `Firma: ${rows[0].name}\n`;
    }
    if (brandId) {
      const rows = await sql<{ name: string; website: string }>("select name, website from brands where id = $1", [brandId]);
      if (rows[0]) context += `Marka: ${rows[0].name}\nSite: ${rows[0].website}\n`;
    }
    const prompt = `${context}İstek: ${ask}`.slice(0, 4000);
    const draft = await draftWithModel({ provider, prompt });
    const status = draft.ok ? "done" : draft.missingKey ? "needs_key" : "failed";
    const result = draft.ok ? draft.text : "";
    const id = newId();
    await sql(
      `insert into agent_jobs (id, provider, kind, service, company_id, brand_id, task_id, prompt, result, status, is_sample)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,false)`,
      [id, provider, kind, service, companyId || null, brandId || null, taskId || null, prompt, result, status],
    );
    if (draft.ok && taskId) {
      await sql("insert into task_events (id, task_id, actor_name, body) values ($1,$2,$3,$4)", [
        newId(),
        taskId,
        actorName(viewer),
        `Taslak eklendi (${provider}).`,
      ]);
    }
    revalidatePath("/", "layout");
    if (!draft.ok && !draft.missingKey) return { error: draft.error, done: false };
    return { error: "", done: true };
  });
}

export async function syncShopify(): Promise<ActionState> {
  return run(async () => {
    const result = await fetchShopifyApps();
    if (!result.ok) return { error: result.error, done: false };
    for (const app of result.apps) {
      const slug = app.id.replace(/[^a-zA-Z0-9_-]/g, "").slice(-48);
      if (!slug) continue;
      const id = `live_${slug}`.slice(0, 80);
      await sql(
        `insert into shopify_stores (id, name, domain, plan_name, external_id, source, is_sample)
         values ($1, $2, '', 'Partner uygulaması', $3, 'live', false)
         on conflict (id) do update set name = excluded.name, source = 'live'`,
        [id, app.name.slice(0, 160), app.id.slice(0, 200)],
      );
    }
    return saved();
  });
}

export async function syncGa4(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    const period = String(form.get("period") ?? "");
    if (!isPeriod(period)) return { error: "Ay seçilmedi.", done: false };
    const refs = await sql<{ id: string; company_id: string; brand_id: string | null; external_ref: string; label: string }>(
      "select id, company_id, brand_id, external_ref, label from credentials where kind = 'ga4' and external_ref <> '' limit 20",
    );
    if (!refs.length) return { error: "GA4 mülk numarası kayıtlı değil.", done: false };
    let synced = 0;
    let lastError = "GA4 verisi alınamadı.";
    for (const ref of refs) {
      const property = ref.external_ref.replace(/\D/g, "");
      const summary = await fetchGa4Summary(property);
      if (!summary.ok) {
        lastError = summary.error;
        continue;
      }
      const id = `ga4_${property}_${period}`.slice(0, 80);
      await sql(
        `insert into campaigns (
          id, company_id, brand_id, service, platform, external_id, name, status, period, budget, spend, result_label, result_value, source, notes, is_sample
        ) values ($1,$2,$3,'seo','ga4',$4,$5,'active',$6,0,0,'Oturum',$7,'live','Son 30 gün. Canlı GA4.', false)
        on conflict (id) do update set result_value = excluded.result_value, source = 'live', notes = excluded.notes`,
        [id, ref.company_id, ref.brand_id, property, `${ref.label} oturum`.slice(0, 160), period, summary.sessions.slice(0, 40)],
      );
      synced += 1;
    }
    if (!synced) return { error: lastError, done: false };
    return saved();
  });
}

export async function syncMeta(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    const period = String(form.get("period") ?? "");
    if (!isPeriod(period)) return { error: "Ay seçilmedi.", done: false };
    const refs = await sql<{ company_id: string; brand_id: string | null; external_ref: string }>(
      "select company_id, brand_id, external_ref from credentials where kind = 'meta' and external_ref <> '' limit 10",
    );
    if (!refs.length) return { error: "Meta reklam hesabı kayıtlı değil.", done: false };
    let synced = 0;
    let lastError = "Meta kampanyaları alınamadı.";
    for (const ref of refs) {
      const remote = await fetchMetaCampaigns(ref.external_ref.trim());
      if (!remote.ok) {
        lastError = remote.error;
        continue;
      }
      for (const campaign of remote.campaigns) {
        const slug = campaign.externalId.replace(/[^a-zA-Z0-9_-]/g, "").slice(-48);
        if (!slug) continue;
        const status = campaign.status === "PAUSED" ? "paused" : campaign.status === "ACTIVE" ? "active" : "ended";
        await sql(
          `insert into campaigns (
            id, company_id, brand_id, service, platform, external_id, name, status, period, source, notes, is_sample
          ) values ($1,$2,$3,'performance','meta_ads',$4,$5,$6,$7,'live','Meta hesabından çekildi.', false)
          on conflict (id) do update set name = excluded.name, status = excluded.status, source = 'live'`,
          [`meta_${slug}`.slice(0, 80), ref.company_id, ref.brand_id, campaign.externalId.slice(0, 80), campaign.name.slice(0, 160), status, period],
        );
        synced += 1;
      }
    }
    if (!synced) return { error: lastError, done: false };
    return saved();
  });
}

export async function clearSample(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    if (form.get("confirm") !== "1") return { error: "Silmek için onay kutusunu işaretleyin.", done: false };
    await clearSampleData();
    return saved();
  });
}

export async function loadSample(): Promise<ActionState> {
  return run(async () => {
    await insertSample();
    return saved();
  });
}

async function requireMoney(viewer: Viewer): Promise<ActionState | null> {
  const actor = await resolveActor(viewer);
  if (!actor.money) return { error: "Bu kayıt yürütme ve finansa açık.", done: false };
  return null;
}

export async function bindPerson(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const personId = readIdField(form, "person_id", true);
    if (fail(personId)) return { error: personId.error, done: false };
    const ok = await bindActor(viewer, personId);
    if (!ok) return { error: "Kişi bulunamadı.", done: false };
    return saved();
  });
}

export async function quickAddTask(form: FormData): Promise<void> {
  await run(async (viewer) => {
    const actor = await resolveActor(viewer);
    const title = readRequired(form, "title", 180, "Kart");
    if (fail(title)) return { error: title.error, done: false };
    const column = readChoice(form, "column_key", COLUMNS, "Sütun");
    if (fail(column) || !column) return { error: "Sütun geçersiz.", done: false };
    const service = readService(form, false);
    if (fail(service)) return { error: service.error, done: false };
    const companyId = readIdField(form, "company_id", false);
    if (fail(companyId)) return { error: companyId.error, done: false };
    const boardId = readIdField(form, "board_id", false);
    if (fail(boardId)) return { error: boardId.error, done: false };
    const id = newId();
    await sql(
      `insert into tasks (id, title, company_id, service, board_id, column_key, assignee_id, reporter_id, sort_order, is_sample)
       values ($1,$2,$3,$4,$5,$6,$7,$8,(select coalesce(max(sort_order),0)+1 from tasks where column_key = $6), false)`,
      [id, title, companyId || null, service || null, boardId || null, column, actor.personId, actor.personId],
    );
    if (actor.personId) {
      await sql("insert into task_members (task_id, person_id) values ($1,$2) on conflict do nothing", [id, actor.personId]);
    }
    return saved();
  });
}

export async function addComment(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const actor = await resolveActor(viewer);
    const taskId = readIdField(form, "task_id", true);
    if (fail(taskId)) return { error: taskId.error, done: false };
    const denied = await allow(viewer, await projectOfTask(taskId), "edit");
    if (denied) return denied;
    const body = readNotes(form, "body");
    if (body.length < 1) return { error: "Yorum boş.", done: false };
    const mentioned = readIdField(form, "mentioned_id", false);
    if (fail(mentioned)) return { error: mentioned.error, done: false };
    const id = chosenId(form);
    await sql(
      "insert into task_comments (id, task_id, author_id, mentioned_id, body) values ($1,$2,$3,$4,$5) on conflict (id) do nothing",
      [id, taskId, actor.personId, mentioned || null, body],
    );
    return finish(form, { id });
  });
}

export async function addCheck(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const taskId = readIdField(form, "task_id", true);
    if (fail(taskId)) return { error: taskId.error, done: false };
    const denied = await allow(viewer, await projectOfTask(taskId), "edit");
    if (denied) return denied;
    const body = readRequired(form, "body", 180, "Madde");
    if (fail(body)) return { error: body.error, done: false };
    const id = chosenId(form);
    await sql(
      "insert into checklist_items (id, task_id, body, sort_order) values ($1,$2,$3,(select coalesce(max(sort_order),0)+1 from checklist_items where task_id = $2)) on conflict (id) do nothing",
      [id, taskId, body],
    );
    return finish(form, { id });
  });
}

export async function toggleCheck(form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const id = readIdField(form, "id", true);
    if (fail(id)) return { error: id.error, done: false };
    const denied = await allow(viewer, await projectOfCheck(id), "edit");
    if (denied) return denied;
    await sql("update checklist_items set done = not done where id = $1", [id]);
    return finish(form);
  });
}

export async function addMember(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const taskId = readIdField(form, "task_id", true);
    const personId = readIdField(form, "person_id", true);
    if (fail(taskId)) return { error: taskId.error, done: false };
    if (fail(personId)) return { error: personId.error, done: false };
    const projectId = await projectOfTask(taskId);
    const denied = await allow(viewer, projectId, "edit");
    if (denied) return denied;
    const member = await sql(
      "select 1 as ok from project_members where project_id = $1 and person_id = $2",
      [projectId, personId],
    );
    if (!member.length) return { error: "Atama yalnızca pano üyelerine yapılır.", done: false };
    await sql("insert into task_members (task_id, person_id) values ($1,$2) on conflict do nothing", [taskId, personId]);
    await sql("update tasks set assignee_id = coalesce(assignee_id, $2) where id = $1", [taskId, personId]);
    return finish(form);
  });
}

export async function saveWorkRecord(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const taskId = readIdField(form, "task_id", true);
    if (fail(taskId)) return { error: taskId.error, done: false };
    const denied = await allow(viewer, await projectOfTask(taskId), "edit");
    if (denied) return denied;
    const tasks = await sql<{ company_id: string | null; service: string | null; campaign_id: string | null }>(
      "select company_id, service, campaign_id from tasks where id = $1",
      [taskId],
    );
    if (!tasks[0]) return { error: "Kart bulunamadı.", done: false };
    const companyId = tasks[0].company_id;
    if (!companyId) return { error: "İş kaydı için kartta firma seçili olmalı.", done: false };
    const service = readService(form, true);
    if (fail(service) || !service) return { error: "Hizmet hattı geçersiz.", done: false };
    const platform = readChoice(form, "platform", PLATFORMS, "Platform");
    if (fail(platform) || !platform) return { error: "Platform geçersiz.", done: false };
    const name = readRequired(form, "name", 160, "İş kaydı");
    if (fail(name)) return { error: name.error, done: false };
    const period = readPeriod(form);
    if (fail(period)) return { error: period.error, done: false };
    const budget = readMoney(form, "budget", "Bütçe");
    const spend = readMoney(form, "spend", "Harcama");
    if (fail(budget) || fail(spend)) return { error: "Tutar geçersiz.", done: false };
    const resultLabel = readOptional(form, "result_label", 40);
    const resultValue = readOptional(form, "result_value", 40);
    if (tasks[0].campaign_id) {
      await sql(
        `update campaigns set service=$2, platform=$3, name=$4, period=$5, budget=$6, spend=$7, result_label=$8, result_value=$9
         where id=$1`,
        [tasks[0].campaign_id, service, platform, name, period, budget, spend, resultLabel, resultValue],
      );
      return finish(form, { id: tasks[0].campaign_id });
    }
    const id = newId();
    await sql(
      `insert into campaigns (id, company_id, service, platform, name, status, period, budget, spend, result_label, result_value, source, is_sample)
       values ($1,$2,$3,$4,$5,'active',$6,$7,$8,$9,$10,'manual', false)`,
      [id, companyId, service, platform, name, period, budget, spend, resultLabel, resultValue],
    );
    await sql("update tasks set campaign_id = $2 where id = $1", [taskId, id]);
    return finish(form, { id });
  });
}

export async function savePlanItem(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const actor = await resolveActor(viewer);
    const title = readRequired(form, "title", 160, "Plan");
    if (fail(title)) return { error: title.error, done: false };
    const week = readDay(form, "week_start", "Hafta", true);
    if (fail(week)) return { error: week.error, done: false };
    const day = readDay(form, "day", "Gün", false);
    if (fail(day)) return { error: day.error, done: false };
    const assignee = readIdField(form, "assignee_id", false);
    if (fail(assignee)) return { error: assignee.error, done: false };
    await sql(
      `insert into plan_items (id, week_start, day, title, body, owner_id, assignee_id)
       values ($1,$2,$3,$4,$5,$6,$7)`,
      [newId(), week, day || null, title, readNotes(form, "body"), actor.personId, assignee || null],
    );
    return saved();
  });
}

export async function addPlanComment(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const actor = await resolveActor(viewer);
    const itemId = readIdField(form, "plan_item_id", true);
    if (fail(itemId)) return { error: itemId.error, done: false };
    const body = readNotes(form, "body");
    if (!body) return { error: "Not boş.", done: false };
    await sql(
      "insert into plan_comments (id, plan_item_id, author_id, body) values ($1,$2,$3,$4)",
      [newId(), itemId, actor.personId, body],
    );
    return saved();
  });
}

export async function guardMoney(viewer: Viewer): Promise<ActionState | null> {
  return requireMoney(viewer);
}

async function insertDefaultLists(projectId: string) {
  for (const [index, list] of DEFAULT_LISTS.entries()) {
    await sql(
      "insert into project_lists (id, project_id, name, sort_order, service) values ($1,$2,$3,$4,$5)",
      [newId(), projectId, list.name, index + 1, list.service || null],
    );
  }
}

const WS_ROLES = ["admin", "member", "guest"] as const;
const VISIBILITY = ["private", "workspace"] as const;

async function poolRole(workspaceId: string, personId: string): Promise<string> {
  const rows = await sql<{ role: string }>(
    "select role from workspace_members where workspace_id = $1 and person_id = $2",
    [workspaceId, personId],
  );
  return rows[0]?.role ?? "";
}

async function allowWorkspace(
  viewer: Viewer,
  workspaceId: string,
  need: "admin" | "open",
): Promise<ActionState | null> {
  const actor = await resolveActor(viewer);
  if (!actor.personId || !workspaceId) return { error: "Bu çalışma alanı sana açık değil.", done: false };
  const role = await poolRole(workspaceId, actor.personId);
  if (!role) return { error: "Bu çalışma alanı sana açık değil.", done: false };
  if (need === "admin" && role !== "admin") return { error: "Bunu yalnız yönetici yapar.", done: false };
  if (need === "open" && role === "guest") return { error: "Okuyucu pano açamaz.", done: false };
  return null;
}

export async function createWorkspace(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const actor = await resolveActor(viewer);
    if (!actor.personId) return { error: "Çalışma alanı açmak için ekip kaydın olmalı.", done: false };
    const name = readRequired(form, "name", 120, "Ad");
    if (fail(name)) return { error: name.error, done: false };
    const description = cleanMultiline(String(form.get("description") ?? ""), 400);
    let companyId = readIdField(form, "company_id", false);
    if (fail(companyId)) return { error: companyId.error, done: false };
    const brandId = readIdField(form, "brand_id", false);
    if (fail(brandId)) return { error: brandId.error, done: false };
    if (companyId && !(await exists("companies", companyId))) return { error: "Firma bulunamadı.", done: false };
    if (brandId) {
      const brands = await sql<{ company_id: string }>("select company_id from brands where id = $1", [brandId]);
      if (!brands[0]) return { error: "Marka bulunamadı.", done: false };
      if (companyId && brands[0].company_id !== companyId) return { error: "Marka bu firmaya ait değil.", done: false };
      companyId = companyId || brands[0].company_id;
    }
    const id = newId();
    await sql(
      "insert into workspaces (id, name, description, company_id, brand_id, is_sample) values ($1,$2,$3,$4,$5,false)",
      [id, name, description, companyId || null, brandId || null],
    );
    await sql(
      "insert into workspace_members (workspace_id, person_id, role) values ($1,$2,'admin')",
      [id, actor.personId],
    );
    for (const personId of form.getAll("member").map(String)) {
      if (!isId(personId) || personId === actor.personId) continue;
      if (!(await exists("people", personId))) continue;
      const picked = String(form.get(`role_${personId}`) ?? "member");
      const role = isWorkspaceRole(picked) ? picked : "member";
      await sql(
        "insert into workspace_members (workspace_id, person_id, role) values ($1,$2,$3) on conflict do nothing",
        [id, personId, role],
      );
    }
    const email = emailOf(form);
    if (fail(email)) return { error: email.error, done: false };
    if (email) {
      const picked = String(form.get("invite_role") ?? "member");
      const role = isWorkspaceRole(picked) ? picked : "member";
      const known = await sql<{ id: string }>("select id from people where lower(email) = lower($1) and active = true limit 1", [email]);
      if (known[0] && known[0].id !== actor.personId) {
        await sql(
          "insert into workspace_members (workspace_id, person_id, role) values ($1,$2,$3) on conflict do nothing",
          [id, known[0].id, role],
        );
      } else if (!known[0]) {
        await sql(
          "insert into workspace_invites (id, workspace_id, email, role, status) values ($1,$2,$3,$4,'pending')",
          [newId(), id, email, role],
        );
      }
    }
    revalidatePath("/projeler");
    return { error: "", done: true, go: `/calisma/${id}` };
  });
}

export async function createProject(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const actor = await resolveActor(viewer);
    if (!actor.personId) return { error: "Pano açmak için ekip kaydın olmalı.", done: false };
    const workspaceId = readIdField(form, "workspace_id", true);
    if (fail(workspaceId)) return { error: workspaceId.error, done: false };
    const denied = await allowWorkspace(viewer, workspaceId, "open");
    if (denied) return denied;
    const name = readRequired(form, "name", 120, "Pano adı");
    if (fail(name)) return { error: name.error, done: false };
    const description = cleanMultiline(String(form.get("description") ?? ""), 400);
    const visibility = readChoice(form, "visibility", VISIBILITY, "Görünürlük");
    if (fail(visibility) || !visibility) return { error: "Görünürlük geçersiz.", done: false };
    const spaces = await sql<{ company_id: string | null; brand_id: string | null }>(
      "select company_id, brand_id from workspaces where id = $1",
      [workspaceId],
    );
    if (!spaces[0]) return { error: "Çalışma alanı bulunamadı.", done: false };
    const id = newId();
    await sql(
      `insert into projects (id, name, description, company_id, brand_id, workspace_id, visibility, is_sample)
       values ($1,$2,$3,$4,$5,$6,$7,false)`,
      [id, name, description, spaces[0].company_id, spaces[0].brand_id, workspaceId, visibility],
    );
    await insertDefaultLists(id);
    await sql("insert into project_members (project_id, person_id, role) values ($1,$2,'admin')", [id, actor.personId]);
    for (const personId of form.getAll("member").map(String)) {
      if (!isId(personId) || personId === actor.personId) continue;
      const seat = await poolRole(workspaceId, personId);
      if (!seat) continue;
      const picked = String(form.get(`role_${personId}`) ?? (seat === "guest" ? "read" : "edit"));
      const role = isBoardRole(picked) ? picked : "edit";
      if (seat === "guest" && role !== "read") continue;
      await sql(
        "insert into project_members (project_id, person_id, role) values ($1,$2,$3) on conflict do nothing",
        [id, personId, seat === "guest" ? "read" : role],
      );
    }
    revalidatePath("/projeler");
    revalidatePath(`/calisma/${workspaceId}`);
    return { error: "", done: true, go: `/projeler/${id}` };
  });
}

export async function setBoardVisibility(form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const projectId = readIdField(form, "project_id", true);
    if (fail(projectId)) return { error: projectId.error, done: false };
    const denied = await allow(viewer, projectId, "admin");
    if (denied) return denied;
    const visibility = readChoice(form, "visibility", VISIBILITY, "Görünürlük");
    if (fail(visibility) || !visibility) return { error: "Görünürlük geçersiz.", done: false };
    await sql("update projects set visibility = $2 where id = $1", [projectId, visibility]);
    return saved();
  });
}

export async function addWorkspaceMember(form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const workspaceId = readIdField(form, "workspace_id", true);
    const personId = readIdField(form, "person_id", true);
    if (fail(workspaceId) || fail(personId)) return { error: "Kişi seçilmedi.", done: false };
    const denied = await allowWorkspace(viewer, workspaceId, "admin");
    if (denied) return denied;
    if (!(await exists("people", personId))) return { error: "Kişi bulunamadı.", done: false };
    const role = readChoice(form, "role", WS_ROLES, "Rol");
    if (fail(role) || !role) return { error: "Rol geçersiz.", done: false };
    await sql(
      `insert into workspace_members (workspace_id, person_id, role) values ($1,$2,$3)
       on conflict (workspace_id, person_id) do update set role = excluded.role`,
      [workspaceId, personId, role],
    );
    revalidatePath(`/calisma/${workspaceId}`);
    return saved();
  });
}

export async function setWorkspaceRole(form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const workspaceId = readIdField(form, "workspace_id", true);
    const personId = readIdField(form, "person_id", true);
    if (fail(workspaceId) || fail(personId)) return { error: "Kayıt bulunamadı.", done: false };
    const denied = await allowWorkspace(viewer, workspaceId, "admin");
    if (denied) return denied;
    const role = readChoice(form, "role", WS_ROLES, "Rol");
    if (fail(role) || !role) return { error: "Rol geçersiz.", done: false };
    const actor = await resolveActor(viewer);
    if (actor.personId === personId && role !== "admin") {
      const admins = await sql("select person_id from workspace_members where workspace_id = $1 and role = 'admin'", [workspaceId]);
      if (admins.length < 2) return { error: "Son yönetici rolünü bırakamaz.", done: false };
    }
    const updated = await sql(
      "update workspace_members set role = $3 where workspace_id = $1 and person_id = $2 returning person_id",
      [workspaceId, personId, role],
    );
    if (!updated.length) return { error: "Üye bulunamadı.", done: false };
    revalidatePath(`/calisma/${workspaceId}`);
    return saved();
  });
}

export async function removeWorkspaceMember(form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const workspaceId = readIdField(form, "workspace_id", true);
    const personId = readIdField(form, "person_id", true);
    if (fail(workspaceId) || fail(personId)) return { error: "Kayıt bulunamadı.", done: false };
    const denied = await allowWorkspace(viewer, workspaceId, "admin");
    if (denied) return denied;
    const actor = await resolveActor(viewer);
    if (actor.personId === personId) return { error: "Kendini havuzdan çıkaramazsın.", done: false };
    const seat = await poolRole(workspaceId, personId);
    if (seat === "admin") {
      const admins = await sql("select person_id from workspace_members where workspace_id = $1 and role = 'admin'", [workspaceId]);
      if (admins.length < 2) return { error: "Son yönetici kalır.", done: false };
    }
    await sql("delete from workspace_members where workspace_id = $1 and person_id = $2", [workspaceId, personId]);
    await sql(
      `delete from project_members pm
       using projects p
       where pm.project_id = p.id and p.workspace_id = $1 and pm.person_id = $2`,
      [workspaceId, personId],
    );
    revalidatePath(`/calisma/${workspaceId}`);
    return saved();
  });
}

export async function saveWorkspaceInvite(form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const workspaceId = readIdField(form, "workspace_id", true);
    if (fail(workspaceId)) return { error: workspaceId.error, done: false };
    const denied = await allowWorkspace(viewer, workspaceId, "admin");
    if (denied) return denied;
    const email = emailOf(form);
    if (fail(email) || !email) return { error: "E-posta gerekli.", done: false };
    const role = readChoice(form, "role", WS_ROLES, "Rol");
    if (fail(role) || !role) return { error: "Rol geçersiz.", done: false };
    const known = await sql<{ id: string }>("select id from people where lower(email) = lower($1) and active = true limit 1", [email]);
    if (known[0]) {
      await sql(
        `insert into workspace_members (workspace_id, person_id, role) values ($1,$2,$3)
         on conflict (workspace_id, person_id) do update set role = excluded.role`,
        [workspaceId, known[0].id, role],
      );
      await sql(
        `insert into workspace_invites (id, workspace_id, email, role, status) values ($1,$2,$3,$4,'joined')
         on conflict (workspace_id, email) do update set role = excluded.role, status = 'joined'`,
        [newId(), workspaceId, email, role],
      );
      revalidatePath(`/calisma/${workspaceId}`);
      return saved();
    }
    await sql(
      `insert into workspace_invites (id, workspace_id, email, role, status) values ($1,$2,$3,$4,'pending')
       on conflict (workspace_id, email) do update set role = excluded.role, status = 'pending'`,
      [newId(), workspaceId, email, role],
    );
    revalidatePath(`/calisma/${workspaceId}`);
    return saved();
  });
}

export async function quickAddCard(form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const actor = await resolveActor(viewer);
    const title = readRequired(form, "title", 180, "Kart");
    if (fail(title)) return { error: title.error, done: false };
    const listId = readIdField(form, "list_id", true);
    if (fail(listId)) return { error: listId.error, done: false };
    const lists = await sql<{ project_id: string; service: string | null; company_id: string | null; brand_id: string | null }>(
      `select l.project_id, l.service, p.company_id, p.brand_id
       from project_lists l
       join projects p on p.id = l.project_id
       where l.id = $1`,
      [listId],
    );
    if (!lists[0]) return { error: "Liste bulunamadı.", done: false };
    const denied = await allow(viewer, lists[0].project_id, "edit");
    if (denied) return denied;
    const list = lists[0];
    const id = chosenId(form);
    await sql(
      `insert into tasks (
        id, title, company_id, brand_id, service, list_id, column_key, assignee_id, reporter_id, sort_order, is_sample
      ) values (
        $1,$2,$3,$4,$5,$6,'todo',$7,$7,
        (select coalesce(max(sort_order), 0) + 1 from tasks where list_id = $6),
        false
      ) on conflict (id) do nothing`,
      [id, title, list.company_id, list.brand_id, list.service, listId, actor.personId],
    );
    if (actor.personId) {
      await sql("insert into task_members (task_id, person_id) values ($1,$2) on conflict do nothing", [id, actor.personId]);
    }
    return finish(form, { id });
  });
}

export async function copyCard(form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const actor = await resolveActor(viewer);
    const sourceId = readIdField(form, "task_id", true);
    if (fail(sourceId)) return { error: sourceId.error, done: false };
    const rows = await sql<Record<string, unknown>>("select * from tasks where id = $1", [sourceId]);
    const source = rows[0];
    if (!source) return { error: "Kart bulunamadı.", done: false };
    const denied = await allow(viewer, await projectOfTask(sourceId), "edit");
    if (denied) return denied;
    const id = chosenId(form);
    const title = `${String(source.title ?? "")} kopya`.slice(0, 180);
    await sql(
      `insert into tasks (
        id, title, description, company_id, brand_id, service, list_id, column_key, priority,
        assignee_id, reporter_id, start_date, due_date, sort_order, is_sample
      ) values (
        $1,$2,$3,$4,$5,$6,$7,'todo',$8,$9,$10,$11,$12,
        (select coalesce(max(sort_order), 0) + 1 from tasks where list_id = $7),
        false
      ) on conflict (id) do nothing`,
      [
        id,
        title,
        source.description ?? "",
        source.company_id,
        source.brand_id,
        source.service,
        source.list_id,
        source.priority ?? "normal",
        actor.personId,
        actor.personId,
        source.start_date,
        source.due_date,
      ],
    );
    await sql(
      `insert into task_labels (task_id, label_id)
       select $2, label_id from task_labels where task_id = $1
       on conflict do nothing`,
      [sourceId, id],
    );
    await sql(
      `insert into task_members (task_id, person_id)
       select $2, person_id from task_members where task_id = $1
       on conflict do nothing`,
      [sourceId, id],
    );
    if (actor.personId) {
      await sql("insert into task_members (task_id, person_id) values ($1,$2) on conflict do nothing", [id, actor.personId]);
    }
    return finish(form, { id });
  });
}

export async function moveCard(id: string, listId: string): Promise<ActionState> {
  return run(async (viewer) => {
    if (!isId(id) || !isId(listId)) return { error: "Kart taşınamadı.", done: false };
    const denied = await allow(viewer, await projectOfList(listId), "edit");
    if (denied) return denied;
    const current = await sql<{ list_id: string | null }>("select list_id from tasks where id = $1", [id]);
    if (!current[0]) return { error: "Kart bulunamadı.", done: false };
    if (current[0].list_id === listId) return { error: "", done: true };
    const lists = await sql<{ name: string }>("select name from project_lists where id = $1", [listId]);
    if (!lists[0]) return { error: "Liste bulunamadı.", done: false };
    await sql(
      `update tasks set
        list_id = $2,
        service = coalesce((select service from project_lists where id = $2), service),
        sort_order = (select coalesce(max(sort_order), 0) + 1 from tasks where list_id = $2),
        updated_at = now()
       where id = $1`,
      [id, listId],
    );
    await sql("insert into task_events (id, task_id, actor_name, body) values ($1,$2,$3,$4)", [
      newId(),
      id,
      actorName(viewer),
      `Liste: ${lists[0].name}.`,
    ]);
    return { error: "", done: true };
  });
}

export async function orderList(form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const listId = readIdField(form, "list_id", true);
    if (fail(listId)) return { error: listId.error, done: false };
    const ids = String(form.get("ids") ?? "")
      .split(",")
      .map((item) => item.trim())
      .filter((item) => isId(item))
      .slice(0, 200);
    if (!ids.length) return { error: "Sıra boş.", done: false };
    const lists = await sql<{ name: string }>("select name from project_lists where id = $1", [listId]);
    if (!lists[0]) return { error: "Liste bulunamadı.", done: false };
    const denied = await allow(viewer, await projectOfList(listId), "edit");
    if (denied) return denied;
    for (let index = 0; index < ids.length; index += 1) {
      await sql(
        `update tasks set list_id = $1, sort_order = $2,
          service = coalesce((select service from project_lists where id = $1), service),
          updated_at = now()
         where id = $3`,
        [listId, index + 1, ids[index]],
      );
    }
    const moved = String(form.get("moved_id") ?? "").trim();
    if (moved && isId(moved)) {
      await sql("insert into task_events (id, task_id, actor_name, body) values ($1,$2,$3,$4)", [
        newId(),
        moved,
        actorName(viewer),
        `Liste: ${lists[0].name}.`,
      ]);
    }
    return finish(form);
  });
}

export async function orderLists(form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const projectId = readIdField(form, "project_id", true);
    if (fail(projectId)) return { error: projectId.error, done: false };
    const denied = await allow(viewer, projectId, "edit");
    if (denied) return denied;
    const ids = String(form.get("ids") ?? "")
      .split(",")
      .map((item) => item.trim())
      .filter((item) => isId(item))
      .slice(0, 40);
    for (let index = 0; index < ids.length; index += 1) {
      await sql("update project_lists set sort_order = $2 where id = $1 and project_id = $3", [ids[index], index + 1, projectId]);
    }
    return finish(form);
  });
}

export async function archiveListCards(form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const listId = readIdField(form, "list_id", true);
    if (fail(listId)) return { error: listId.error, done: false };
    const denied = await allow(viewer, await projectOfList(listId), "edit");
    if (denied) return denied;
    const rows = await sql<{ id: string }>(
      "update tasks set archived = true, column_key = 'done', updated_at = now() where list_id = $1 and archived = false returning id",
      [listId],
    );
    for (const row of rows) {
      await sql("insert into task_events (id, task_id, actor_name, body) values ($1,$2,$3,$4)", [
        newId(),
        row.id,
        actorName(viewer),
        "Arşive alındı.",
      ]);
    }
    return finish(form);
  });
}

export async function setCardDone(form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const id = readIdField(form, "id", true);
    if (fail(id)) return { error: id.error, done: false };
    const denied = await allow(viewer, await projectOfTask(id), "edit");
    if (denied) return denied;
    const done = form.get("done") === "1";
    const updated = await sql(
      "update tasks set column_key = $2, updated_at = now() where id = $1 and archived = false returning id",
      [id, done ? "done" : "todo"],
    );
    if (!updated.length) return { error: "Kart bulunamadı.", done: false };
    await sql("insert into task_events (id, task_id, actor_name, body) values ($1,$2,$3,$4)", [
      newId(),
      id,
      actorName(viewer),
      done ? "Tamamlandı." : "Yeniden açıldı.",
    ]);
    return finish(form);
  });
}

export async function orderChecks(form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const ids = String(form.get("ids") ?? "")
      .split(",")
      .map((item) => item.trim())
      .filter((item) => isId(item))
      .slice(0, 80);
    if (!ids.length) return { error: "Sıra boş.", done: false };
    const denied = await allow(viewer, await projectOfCheck(ids[0]), "edit");
    if (denied) return denied;
    for (let index = 0; index < ids.length; index += 1) {
      await sql("update checklist_items set sort_order = $2 where id = $1", [ids[index], index + 1]);
    }
    return finish(form);
  });
}

export async function deleteCheck(form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const id = readIdField(form, "id", true);
    if (fail(id)) return { error: id.error, done: false };
    const denied = await allow(viewer, await projectOfCheck(id), "edit");
    if (denied) return denied;
    await sql("delete from checklist_items where id = $1", [id]);
    return finish(form);
  });
}

export async function renameList(form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const id = readIdField(form, "id", true);
    if (fail(id)) return { error: id.error, done: false };
    const denied = await allow(viewer, await projectOfList(id), "edit");
    if (denied) return denied;
    const name = readRequired(form, "name", 80, "Liste");
    if (fail(name)) return { error: name.error, done: false };
    const updated = await sql("update project_lists set name = $2 where id = $1 returning id", [id, name]);
    if (!updated.length) return { error: "Liste bulunamadı.", done: false };
    return finish(form);
  });
}

export async function addList(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const projectId = readIdField(form, "project_id", true);
    if (fail(projectId)) return { error: projectId.error, done: false };
    const denied = await allow(viewer, projectId, "edit");
    if (denied) return denied;
    const name = readRequired(form, "name", 80, "Liste");
    if (fail(name)) return { error: name.error, done: false };
    const projects = await sql("select id from projects where id = $1", [projectId]);
    if (!projects.length) return { error: "Proje bulunamadı.", done: false };
    const id = chosenId(form);
    await sql(
      `insert into project_lists (id, project_id, name, sort_order)
       values ($1,$2,$3,(select coalesce(max(sort_order), 0) + 1 from project_lists where project_id = $2))
       on conflict (id) do nothing`,
      [id, projectId, name],
    );
    return finish(form, { id });
  });
}

async function setArchived(form: FormData, archived: boolean, viewer: Viewer): Promise<ActionState> {
  const id = readIdField(form, "id", true);
  if (fail(id)) return { error: id.error, done: false };
  const denied = await allow(viewer, await projectOfTask(id), "edit");
  if (denied) return denied;
  const column = archived ? "done" : "todo";
  const updated = await sql(
    "update tasks set archived = $2, column_key = $3, updated_at = now() where id = $1 returning id",
    [id, archived, column],
  );
  if (!updated.length) return { error: "Kart bulunamadı.", done: false };
  await sql("insert into task_events (id, task_id, actor_name, body) values ($1,$2,$3,$4)", [
    newId(),
    id,
    actorName(viewer),
    archived ? "Arşive alındı." : "Arşivden çıkarıldı.",
  ]);
  return finish(form);
}

export async function archiveCard(form: FormData): Promise<ActionState> {
  return run(async (viewer) => setArchived(form, true, viewer));
}

export async function restoreCard(form: FormData): Promise<ActionState> {
  return run(async (viewer) => setArchived(form, false, viewer));
}

export async function setDue(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const id = readIdField(form, "task_id", true);
    if (fail(id)) return { error: id.error, done: false };
    const denied = await allow(viewer, await projectOfTask(id), "edit");
    if (denied) return denied;
    const due = readDay(form, "due_date", "Bitiş", false);
    const start = readDay(form, "start_date", "Başlangıç", false);
    if (fail(due)) return { error: due.error, done: false };
    if (fail(start)) return { error: start.error, done: false };
    if (start && due && start > due) return { error: "Başlangıç, bitişten sonra olamaz.", done: false };
    const updated = await sql(
      "update tasks set start_date = $2, due_date = $3, updated_at = now() where id = $1 returning id",
      [id, start || null, due || null],
    );
    if (!updated.length) return { error: "Kart bulunamadı.", done: false };
    const note = `Başlangıç ${start || "yok"}, bitiş ${due || "yok"}.`;
    await sql("insert into task_events (id, task_id, actor_name, body) values ($1,$2,$3,$4)", [
      newId(),
      id,
      actorName(viewer),
      note,
    ]);
    return finish(form);
  });
}

export async function createLabel(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const projectId = readIdField(form, "project_id", true);
    if (fail(projectId)) return { error: projectId.error, done: false };
    const denied = await allow(viewer, projectId, "edit");
    if (denied) return denied;
    const name = readRequired(form, "name", 40, "Etiket");
    if (fail(name)) return { error: name.error, done: false };
    const color = readChoice(form, "color", LABEL_COLORS, "Renk");
    if (fail(color) || !color) return { error: "Renk geçersiz.", done: false };
    const projects = await sql("select id from projects where id = $1", [projectId]);
    if (!projects.length) return { error: "Proje bulunamadı.", done: false };
    const taskId = readIdField(form, "task_id", false);
    if (fail(taskId)) return { error: taskId.error, done: false };
    if (taskId) {
      const owned = await sql(
        `select t.id from tasks t
         join project_lists l on l.id = t.list_id
         where t.id = $1 and l.project_id = $2`,
        [taskId, projectId],
      );
      if (!owned.length) return { error: "Kart bu projede değil.", done: false };
    }
    const id = chosenId(form);
    await sql(
      "insert into labels (id, project_id, name, color) values ($1,$2,$3,$4) on conflict (id) do nothing",
      [id, projectId, name, color],
    );
    if (taskId) {
      await sql("insert into task_labels (task_id, label_id) values ($1,$2) on conflict do nothing", [taskId, id]);
    }
    return finish(form, { id });
  });
}

export async function toggleLabel(form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const taskId = readIdField(form, "task_id", true);
    if (fail(taskId)) return { error: taskId.error, done: false };
    const denied = await allow(viewer, await projectOfTask(taskId), "edit");
    if (denied) return denied;
    const labelId = readIdField(form, "label_id", true);
    if (fail(taskId)) return { error: taskId.error, done: false };
    if (fail(labelId)) return { error: labelId.error, done: false };
    const owned = await sql(
      `select lb.id from labels lb
       join project_lists l on l.project_id = lb.project_id
       join tasks t on t.list_id = l.id
       where t.id = $1 and lb.id = $2`,
      [taskId, labelId],
    );
    if (!owned.length) return { error: "Etiket bu karta ait değil.", done: false };
    const existing = await sql("select 1 as ok from task_labels where task_id = $1 and label_id = $2", [taskId, labelId]);
    if (existing.length) {
      await sql("delete from task_labels where task_id = $1 and label_id = $2", [taskId, labelId]);
    } else {
      await sql("insert into task_labels (task_id, label_id) values ($1,$2)", [taskId, labelId]);
    }
    return finish(form);
  });
}

export async function saveCardText(form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const id = readIdField(form, "task_id", true);
    if (fail(id)) return { error: id.error, done: false };
    const projectId = await projectOfTask(id);
    const denied = await allow(viewer, projectId, "edit");
    if (denied) return denied;
    const title = readRequired(form, "title", 180, "Kart");
    if (fail(title)) return { error: title.error, done: false };
    const parsed = extractItems(readNotes(form, "description"));
    const updated = await sql(
      "update tasks set title = $2, description = $3, updated_at = now() where id = $1 returning id",
      [id, title, parsed.text],
    );
    if (!updated.length) return { error: "Kart bulunamadı.", done: false };
    const existing = await sql<{ body: string }>("select body from checklist_items where task_id = $1", [id]);
    const have = new Set(existing.map((row) => row.body));
    for (const item of parsed.items) {
      if (have.has(item)) continue;
      await sql(
        "insert into checklist_items (id, task_id, body, sort_order) values ($1,$2,$3,(select coalesce(max(sort_order),0)+1 from checklist_items where task_id = $2))",
        [newId(), id, item],
      );
      have.add(item);
    }
    return finish(form);
  });
}

export async function removeMember(form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const taskId = readIdField(form, "task_id", true);
    const personId = readIdField(form, "person_id", true);
    if (fail(taskId)) return { error: taskId.error, done: false };
    if (fail(personId)) return { error: personId.error, done: false };
    const denied = await allow(viewer, await projectOfTask(taskId), "edit");
    if (denied) return denied;
    await sql("delete from task_members where task_id = $1 and person_id = $2", [taskId, personId]);
    await sql(
      `update tasks set assignee_id = (
         select person_id from task_members where task_id = $1 limit 1
       ), updated_at = now()
       where id = $1 and assignee_id = $2`,
      [taskId, personId],
    );
    return finish(form);
  });
}

export async function addProjectMember(form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const projectId = readIdField(form, "project_id", true);
    const personId = readIdField(form, "person_id", true);
    if (fail(projectId)) return { error: projectId.error, done: false };
    if (fail(personId)) return { error: personId.error, done: false };
    const denied = await allow(viewer, projectId, "admin");
    if (denied) return denied;
    const projects = await sql<{ workspace_id: string | null }>("select workspace_id from projects where id = $1", [projectId]);
    if (!projects[0]) return { error: "Pano bulunamadı.", done: false };
    if (!(await exists("people", personId))) return { error: "Kişi bulunamadı.", done: false };
    const seat = projects[0].workspace_id ? await poolRole(projects[0].workspace_id, personId) : "member";
    if (projects[0].workspace_id && !seat) return { error: "Bu kişi çalışma alanı havuzunda değil.", done: false };
    const picked = String(form.get("role") ?? (seat === "guest" ? "read" : "edit"));
    const role = isBoardRole(picked) ? picked : "edit";
    if (seat === "guest" && role !== "read") return { error: "Okuyucu panoda yalnız okuma alır.", done: false };
    await sql(
      "insert into project_members (project_id, person_id, role) values ($1,$2,$3) on conflict (project_id, person_id) do update set role = excluded.role",
      [projectId, personId, seat === "guest" ? "read" : role],
    );
    return finish(form);
  });
}

export async function setCheckAssignee(form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const id = readIdField(form, "id", true);
    if (fail(id)) return { error: id.error, done: false };
    const projectId = await projectOfCheck(id);
    const denied = await allow(viewer, projectId, "edit");
    if (denied) return denied;
    const personId = readIdField(form, "person_id", false);
    if (fail(personId)) return { error: personId.error, done: false };
    if (personId) {
      const member = await sql("select 1 as ok from project_members where project_id = $1 and person_id = $2", [projectId, personId]);
      if (!member.length) return { error: "Atama yalnızca pano üyelerine yapılır.", done: false };
    }
    const updated = await sql("update checklist_items set assignee_id = $2 where id = $1 returning id", [id, personId || null]);
    if (!updated.length) return { error: "Madde bulunamadı.", done: false };
    return finish(form);
  });
}

export async function addCheckNote(form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const actor = await resolveActor(viewer);
    const itemId = readIdField(form, "item_id", true);
    if (fail(itemId)) return { error: itemId.error, done: false };
    const body = readRequired(form, "body", 400, "Cevap");
    if (fail(body)) return { error: body.error, done: false };
    const denied = await allow(viewer, await projectOfCheck(itemId), "read");
    if (denied) return denied;
    const items = await sql<{ assignee_id: string | null }>("select assignee_id from checklist_items where id = $1", [itemId]);
    if (!items.length) return { error: "Madde bulunamadı.", done: false };
    if (!actor.personId || items[0].assignee_id !== actor.personId) return { error: "Bu maddeye yalnız sorumlusu cevap yazar.", done: false };
    const id = chosenId(form);
    await sql(
      "insert into checklist_notes (id, item_id, author_id, body) values ($1,$2,$3,$4) on conflict (id) do nothing",
      [id, itemId, actor.personId, body],
    );
    return finish(form, { id });
  });
}

const BOARD_ROLES = ["admin", "edit", "read"] as const;

export async function setMemberRole(form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const projectId = readIdField(form, "project_id", true);
    const personId = readIdField(form, "person_id", true);
    if (fail(projectId) || fail(personId)) return { error: "Kayıt bulunamadı.", done: false };
    const denied = await allow(viewer, projectId, "admin");
    if (denied) return denied;
    const role = readChoice(form, "role", BOARD_ROLES, "Rol");
    if (fail(role) || !role) return { error: "Rol geçersiz.", done: false };
    const seat = await sql<{ workspace_id: string | null; role: string | null }>(
      `select p.workspace_id, wm.role
       from projects p
       left join workspace_members wm on wm.workspace_id = p.workspace_id and wm.person_id = $2
       where p.id = $1`,
      [projectId, personId],
    );
    if (seat[0]?.workspace_id && seat[0].role === "guest" && role !== "read") {
      return { error: "Okuyucu panoda yalnız okuma alır.", done: false };
    }
    const actor = await resolveActor(viewer);
    if (actor.personId === personId && role !== "admin") {
      const admins = await sql("select person_id from project_members where project_id = $1 and role = 'admin'", [projectId]);
      if (admins.length < 2) return { error: "Son yönetici rolünü bırakamaz.", done: false };
    }
    const updated = await sql(
      "update project_members set role = $3 where project_id = $1 and person_id = $2 returning person_id",
      [projectId, personId, role],
    );
    if (!updated.length) return { error: "Üye bulunamadı.", done: false };
    return saved();
  });
}

export async function removeProjectMember(form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const projectId = readIdField(form, "project_id", true);
    const personId = readIdField(form, "person_id", true);
    if (fail(projectId) || fail(personId)) return { error: "Kayıt bulunamadı.", done: false };
    const denied = await allow(viewer, projectId, "admin");
    if (denied) return denied;
    const actor = await resolveActor(viewer);
    if (actor.personId === personId) return { error: "Kendini panodan çıkaramazsın.", done: false };
    await sql("delete from project_members where project_id = $1 and person_id = $2", [projectId, personId]);
    return saved();
  });
}

export async function saveInvite(form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const projectId = readIdField(form, "project_id", true);
    if (fail(projectId)) return { error: projectId.error, done: false };
    const denied = await allow(viewer, projectId, "admin");
    if (denied) return denied;
    const email = emailOf(form);
    if (fail(email) || !email) return { error: "E-posta gerekli.", done: false };
    const role = readChoice(form, "role", BOARD_ROLES, "Rol");
    if (fail(role) || !role) return { error: "Rol geçersiz.", done: false };
    const space = await sql<{ workspace_id: string | null }>("select workspace_id from projects where id = $1", [projectId]);
    const workspaceId = space[0]?.workspace_id ?? "";
    const people = await sql<{ id: string }>("select id from people where lower(email) = lower($1) and active = true limit 1", [email]);
    if (people[0]) {
      const seat = workspaceId ? await poolRole(workspaceId, people[0].id) : "member";
      if (workspaceId && !seat) return { error: "Bu kişi havuzda değil. Önce çalışma alanına al.", done: false };
      if (seat === "guest" && role !== "read") return { error: "Okuyucu panoda yalnız okuma alır.", done: false };
      await sql(
        `insert into project_members (project_id, person_id, role) values ($1,$2,$3)
         on conflict (project_id, person_id) do update set role = excluded.role`,
        [projectId, people[0].id, seat === "guest" ? "read" : role],
      );
      await sql(
        `insert into project_invites (id, project_id, email, role, status) values ($1,$2,$3,$4,'joined')
         on conflict (project_id, email) do update set role = excluded.role, status = 'joined'`,
        [newId(), projectId, email, role],
      );
      return saved();
    }
    if (workspaceId) {
      const wsRole = role === "read" ? "guest" : "member";
      await sql(
        `insert into workspace_invites (id, workspace_id, email, role, status) values ($1,$2,$3,$4,'pending')
         on conflict (workspace_id, email) do update set role = excluded.role, status = 'pending'`,
        [newId(), workspaceId, email, wsRole],
      );
    }
    await sql(
      `insert into project_invites (id, project_id, email, role, status) values ($1,$2,$3,$4,'pending')
       on conflict (project_id, email) do update set role = excluded.role, status = 'pending'`,
      [newId(), projectId, email, role],
    );
    return saved();
  });
}

export async function linkProject(form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const projectId = readIdField(form, "project_id", true);
    const otherId = readIdField(form, "other_id", true);
    if (fail(projectId) || fail(otherId) || projectId === otherId) return { error: "Pano seçilmedi.", done: false };
    const denied = await allow(viewer, projectId, "edit");
    if (denied) return denied;
    const otherDenied = await allow(viewer, otherId, "read");
    if (otherDenied) return { error: "Karşı panoyu göremiyorsun.", done: false };
    const [left, right] = projectId < otherId ? [projectId, otherId] : [otherId, projectId];
    await sql("insert into project_links (left_id, right_id) values ($1,$2) on conflict do nothing", [left, right]);
    return saved();
  });
}

export async function unlinkProject(form: FormData): Promise<ActionState> {
  return run(async (viewer) => {
    const projectId = readIdField(form, "project_id", true);
    const otherId = readIdField(form, "other_id", true);
    if (fail(projectId) || fail(otherId)) return { error: "Pano seçilmedi.", done: false };
    const denied = await allow(viewer, projectId, "edit");
    if (denied) return denied;
    const [left, right] = projectId < otherId ? [projectId, otherId] : [otherId, projectId];
    await sql("delete from project_links where left_id = $1 and right_id = $2", [left, right]);
    return saved();
  });
}
