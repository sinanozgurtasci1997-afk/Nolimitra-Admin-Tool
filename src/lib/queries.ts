import "server-only";

import { randomUUID } from "node:crypto";
import { addDays, contractPhase, daysUntil, istanbulStamp, monthBounds, shiftMonth } from "@/lib/dates";
import { sql } from "@/lib/db";
import type { ContractPhase } from "@/lib/dates";
import { boardRole, visibleProjectSql, type BoardRole } from "@/lib/board-access";
import { cardHref } from "@/lib/labels";

type Row = Record<string, unknown>;

function str(row: Row, key: string): string {
  const value = row[key];
  if (value === null || value === undefined) return "";
  return String(value);
}

function num(row: Row, key: string): number {
  const value = Number(row[key] ?? 0);
  return Number.isFinite(value) ? value : 0;
}

function bool(row: Row, key: string): boolean {
  return row[key] === true || row[key] === "t" || row[key] === "true";
}

export type PersonRow = {
  id: string;
  name: string;
  email: string;
  role: string;
  title: string;
  active: boolean;
  openCount: number;
  overdueCount: number;
};

export type CompanyRow = {
  id: string;
  name: string;
  legalName: string;
  sector: string;
  status: string;
  contactName: string;
  email: string;
  phone: string;
  notes: string;
  brandCount: number;
  monthlyTry: number;
  nextEnd: string;
};

export type BrandRow = {
  id: string;
  companyId: string;
  name: string;
  website: string;
  notes: string;
};

export type ContractRow = {
  id: string;
  companyId: string;
  companyName: string;
  brandId: string;
  brandName: string;
  service: string;
  title: string;
  startDate: string;
  endDate: string;
  monthlyFee: number;
  currency: string;
  billingDay: number;
  status: string;
  autoRenew: boolean;
  notes: string;
  phase: ContractPhase;
  daysLeft: number;
};

export type RevenueRow = {
  id: string;
  contractId: string;
  companyId: string;
  companyName: string;
  brandName: string;
  service: string;
  period: string;
  expected: number;
  invoiced: number;
  collected: number;
  currency: string;
  status: string;
  notes: string;
};

export type ExpenseRow = {
  id: string;
  period: string;
  category: string;
  vendor: string;
  service: string;
  companyId: string;
  companyName: string;
  amount: number;
  currency: string;
  status: string;
  notes: string;
};

export type CampaignRow = {
  id: string;
  companyId: string;
  companyName: string;
  brandId: string;
  brandName: string;
  service: string;
  platform: string;
  name: string;
  status: string;
  period: string;
  budget: number;
  spend: number;
  resultLabel: string;
  resultValue: string;
  source: string;
  notes: string;
  taskCount: number;
};

export type TaskRow = {
  id: string;
  title: string;
  description: string;
  companyId: string;
  companyName: string;
  brandId: string;
  brandName: string;
  service: string;
  column: string;
  priority: string;
  assigneeId: string;
  assigneeName: string;
  reporterId: string;
  reporterName: string;
  openedAt: string;
  start: string;
  due: string;
  contractId: string;
  campaignId: string;
  campaignName: string;
  overdue: boolean;
  updatedAt: string;
  listId: string;
  projectId: string;
  archived: boolean;
};

export type TaskEvent = { id: string; actor: string; body: string; at: string };

export type CredentialRow = {
  id: string;
  companyId: string;
  brandId: string;
  brandName: string;
  kind: string;
  label: string;
  url: string;
  username: string;
  externalRef: string;
  notes: string;
  hasSecret: boolean;
  renewsOn: string;
};

export type RenewalRow = {
  id: string;
  companyId: string;
  companyName: string;
  kind: string;
  label: string;
  renewsOn: string;
  daysLeft: number;
};

export type MonthOutlook = {
  period: string;
  total: number;
  lines: { service: string; amount: number }[];
};

export type StoreRow = {
  id: string;
  companyId: string;
  companyName: string;
  name: string;
  domain: string;
  planName: string;
  source: string;
};

export type JobRow = {
  id: string;
  provider: string;
  kind: string;
  service: string;
  companyName: string;
  taskId: string;
  taskTitle: string;
  prompt: string;
  result: string;
  status: string;
  createdAt: string;
};

export type MoneyBucket = { service: string; currency: string; amount: number };

const taskSelect = `
  select
    t.id, t.title, t.description, t.company_id, t.brand_id, t.service, t.column_key, t.priority,
    t.assignee_id, t.reporter_id, t.start_date, t.due_date, t.contract_id, t.campaign_id, t.created_at, t.updated_at,
    t.list_id, t.archived,
    coalesce(c.name, '') as company_name,
    coalesce(b.name, '') as brand_name,
    coalesce(a.name, '') as assignee_name,
    coalesce(r.name, '') as reporter_name,
    coalesce(camp.name, '') as campaign_name,
    coalesce(pl.project_id, '') as project_id
  from tasks t
  left join companies c on c.id = t.company_id
  left join brands b on b.id = t.brand_id
  left join people a on a.id = t.assignee_id
  left join people r on r.id = t.reporter_id
  left join campaigns camp on camp.id = t.campaign_id
  left join project_lists pl on pl.id = t.list_id
`;

function mapTask(row: Row, today: string): TaskRow {
  const due = str(row, "due_date");
  const column = str(row, "column_key");
  return {
    id: str(row, "id"),
    title: str(row, "title"),
    description: str(row, "description"),
    companyId: str(row, "company_id"),
    companyName: str(row, "company_name"),
    brandId: str(row, "brand_id"),
    brandName: str(row, "brand_name"),
    service: str(row, "service"),
    column,
    priority: str(row, "priority"),
    assigneeId: str(row, "assignee_id"),
    assigneeName: str(row, "assignee_name"),
    reporterId: str(row, "reporter_id"),
    reporterName: str(row, "reporter_name"),
    openedAt: istanbulStamp(row.created_at),
    start: str(row, "start_date"),
    due,
    contractId: str(row, "contract_id"),
    campaignId: str(row, "campaign_id"),
    campaignName: str(row, "campaign_name"),
    overdue: Boolean(due) && column !== "done" && due < today,
    updatedAt: str(row, "updated_at"),
    listId: str(row, "list_id"),
    projectId: str(row, "project_id"),
    archived: bool(row, "archived"),
  };
}

export async function listPeople(today: string): Promise<PersonRow[]> {
  const rows = await sql<Row>(
    `select p.*,
      (select count(*) from tasks t where t.assignee_id = p.id and t.column_key <> 'done') as open_count,
      (select count(*) from tasks t where t.assignee_id = p.id and t.column_key <> 'done' and t.due_date is not null and t.due_date < $1) as overdue_count
     from people p
     order by p.name
     limit 200`,
    [today],
  );
  return rows.map((row) => ({
    id: str(row, "id"),
    name: str(row, "name"),
    email: str(row, "email"),
    role: str(row, "role"),
    title: str(row, "title"),
    active: bool(row, "active"),
    openCount: num(row, "open_count"),
    overdueCount: num(row, "overdue_count"),
  }));
}

export async function listCompanies(today: string, query = ""): Promise<CompanyRow[]> {
  const needle = query.replace(/[%_\\]/g, "").slice(0, 60);
  const rows = await sql<Row>(
    `select c.*,
      (select count(*) from brands b where b.company_id = c.id) as brand_count,
      (select coalesce(sum(monthly_fee), 0) from contracts k where k.company_id = c.id and k.status = 'active' and k.currency = 'TRY') as monthly_try,
      (select min(end_date) from contracts k where k.company_id = c.id and k.status = 'active' and k.end_date >= $1) as next_end
     from companies c
     where ($2 = '' or c.name ilike '%' || $2 || '%' or c.sector ilike '%' || $2 || '%')
     order by case c.status when 'active' then 0 when 'paused' then 1 else 2 end, c.name
     limit 200`,
    [today, needle],
  );
  return rows.map((row) => ({
    id: str(row, "id"),
    name: str(row, "name"),
    legalName: str(row, "legal_name"),
    sector: str(row, "sector"),
    status: str(row, "status"),
    contactName: str(row, "contact_name"),
    email: str(row, "email"),
    phone: str(row, "phone"),
    notes: str(row, "notes"),
    brandCount: num(row, "brand_count"),
    monthlyTry: num(row, "monthly_try"),
    nextEnd: str(row, "next_end"),
  }));
}

export async function listBrands(): Promise<BrandRow[]> {
  const rows = await sql<Row>("select * from brands order by name limit 400");
  return rows.map((row) => ({
    id: str(row, "id"),
    companyId: str(row, "company_id"),
    name: str(row, "name"),
    website: str(row, "website"),
    notes: str(row, "notes"),
  }));
}

export async function listContracts(today: string, service = ""): Promise<ContractRow[]> {
  const rows = await sql<Row>(
    `select k.*, c.name as company_name, coalesce(b.name, '') as brand_name
     from contracts k
     join companies c on c.id = k.company_id
     left join brands b on b.id = k.brand_id
     where ($1 = '' or k.service = $1)
     order by k.end_date, c.name
     limit 400`,
    [service],
  );
  return rows.map((row) => {
    const endDate = str(row, "end_date");
    const status = str(row, "status");
    return {
      id: str(row, "id"),
      companyId: str(row, "company_id"),
      companyName: str(row, "company_name"),
      brandId: str(row, "brand_id"),
      brandName: str(row, "brand_name"),
      service: str(row, "service"),
      title: str(row, "title"),
      startDate: str(row, "start_date"),
      endDate,
      monthlyFee: num(row, "monthly_fee"),
      currency: str(row, "currency"),
      billingDay: num(row, "billing_day"),
      status,
      autoRenew: bool(row, "auto_renew"),
      notes: str(row, "notes"),
      phase: contractPhase(status, endDate, today),
      daysLeft: daysUntil(today, endDate),
    };
  });
}

export async function forecast(period: string, companyId = ""): Promise<MoneyBucket[]> {
  const { start, end } = monthBounds(period);
  const rows = await sql<Row>(
    `select service, currency, coalesce(sum(monthly_fee), 0) as amount
     from contracts
     where status = 'active' and start_date <= $1 and end_date >= $2
       and ($3 = '' or company_id = $3)
     group by service, currency
     order by service`,
    [end, start, companyId],
  );
  return rows.map((row) => ({
    service: str(row, "service"),
    currency: str(row, "currency"),
    amount: num(row, "amount"),
  }));
}

export async function outlookMonths(start: string, count: number, companyId = ""): Promise<MonthOutlook[]> {
  const periods = Array.from({ length: count }, (_, index) => shiftMonth(start, index));
  const forecasts = await Promise.all(periods.map((period) => forecast(period, companyId)));
  return periods.map((period, index) => {
    const rows = forecasts[index].filter((row) => row.currency === "TRY");
    return {
      period,
      total: rows.reduce((sum, row) => sum + row.amount, 0),
      lines: rows.map((row) => ({ service: row.service, amount: row.amount })),
    };
  });
}

export async function listRevenue(period: string): Promise<RevenueRow[]> {
  const rows = await sql<Row>(
    `select r.*, c.name as company_name, coalesce(b.name, '') as brand_name
     from revenue_entries r
     join companies c on c.id = r.company_id
     left join brands b on b.id = r.brand_id
     where r.period = $1
     order by r.service, c.name
     limit 400`,
    [period],
  );
  return rows.map((row) => ({
    id: str(row, "id"),
    contractId: str(row, "contract_id"),
    companyId: str(row, "company_id"),
    companyName: str(row, "company_name"),
    brandName: str(row, "brand_name"),
    service: str(row, "service"),
    period: str(row, "period"),
    expected: num(row, "expected_amount"),
    invoiced: num(row, "invoiced_amount"),
    collected: num(row, "collected_amount"),
    currency: str(row, "currency"),
    status: str(row, "status"),
    notes: str(row, "notes"),
  }));
}

export async function ensureMonth(period: string) {
  const { start, end } = monthBounds(period);
  const rows = await sql<{ id: string }>(
    `insert into revenue_entries (
      id, contract_id, company_id, brand_id, service, period,
      expected_amount, invoiced_amount, collected_amount, currency, status, notes, is_sample
    )
    select
      'r_' || $1 || '_' || c.id,
      c.id, c.company_id, c.brand_id, c.service, $1,
      c.monthly_fee, 0, 0, c.currency, 'planned', '', c.is_sample
    from contracts c
    where c.status = 'active' and c.start_date <= $2 and c.end_date >= $3
      and not exists (
        select 1 from revenue_entries r where r.contract_id = c.id and r.period = $1
      )
    returning id`,
    [period, end, start],
  );
  return rows.length;
}

export type LedgerMove = {
  id: string;
  revenueId: string;
  expenseId: string;
  kind: string;
  amount: number;
  entryDate: string;
  reference: string;
  notes: string;
};

export async function listLedgerMoves(period: string): Promise<LedgerMove[]> {
  const rows = await sql<Row>(
    `select m.*
     from ledger_moves m
     left join revenue_entries r on r.id = m.revenue_id
     left join expenses e on e.id = m.expense_id
     where r.period = $1 or e.period = $1
     order by m.entry_date, m.created_at`,
    [period],
  );
  return rows.map((row) => ({
    id: str(row, "id"),
    revenueId: str(row, "revenue_id"),
    expenseId: str(row, "expense_id"),
    kind: str(row, "kind"),
    amount: num(row, "amount"),
    entryDate: str(row, "entry_date"),
    reference: str(row, "reference"),
    notes: str(row, "notes"),
  }));
}

export async function listExpenses(period: string): Promise<ExpenseRow[]> {
  const rows = await sql<Row>(
    `select e.*, coalesce(c.name, '') as company_name
     from expenses e
     left join companies c on c.id = e.company_id
     where e.period = $1
     order by e.category, e.vendor
     limit 400`,
    [period],
  );
  return rows.map((row) => ({
    id: str(row, "id"),
    period: str(row, "period"),
    category: str(row, "category"),
    vendor: str(row, "vendor"),
    service: str(row, "service"),
    companyId: str(row, "company_id"),
    companyName: str(row, "company_name"),
    amount: num(row, "amount"),
    currency: str(row, "currency"),
    status: str(row, "status"),
    notes: str(row, "notes"),
  }));
}

export async function listTasks(
  filter: { service?: string; assigneeId?: string; companyId?: string; reporterId?: string; boardId?: string },
  today: string,
): Promise<TaskRow[]> {
  const rows = await sql<Row>(
    `${taskSelect}
     where ($1 = '' or t.service = $1)
       and ($2 = '' or t.assignee_id = $2 or exists (
         select 1 from task_members m where m.task_id = t.id and m.person_id = $2
       ))
       and ($3 = '' or t.company_id = $3)
       and ($4 = '' or t.reporter_id = $4)
       and ($5 = '' or t.board_id = $5)
     order by t.sort_order, t.due_date is null, t.due_date, t.title
     limit 500`,
    [filter.service ?? "", filter.assigneeId ?? "", filter.companyId ?? "", filter.reporterId ?? "", filter.boardId ?? ""],
  );
  return rows.map((row) => mapTask(row, today));
}

export async function getTask(id: string, today: string): Promise<{ task: TaskRow; events: TaskEvent[] } | null> {
  const rows = await sql<Row>(`${taskSelect} where t.id = $1`, [id]);
  if (!rows[0]) return null;
  const events = await sql<Row>(
    `select id, actor_name, body, created_at from task_events where task_id = $1 order by created_at desc limit 40`,
    [id],
  );
  return {
    task: mapTask(rows[0], today),
    events: events.map((row) => ({
      id: str(row, "id"),
      actor: str(row, "actor_name"),
      body: str(row, "body"),
      at: istanbulStamp(row.created_at),
    })),
  };
}

export async function listCampaigns(filter: { service?: string; period?: string; companyId?: string }): Promise<CampaignRow[]> {
  const rows = await sql<Row>(
    `select camp.*, c.name as company_name, coalesce(b.name, '') as brand_name,
      (select count(*) from tasks t where t.campaign_id = camp.id) as task_count
     from campaigns camp
     join companies c on c.id = camp.company_id
     left join brands b on b.id = camp.brand_id
     where ($1 = '' or camp.service = $1)
       and ($2 = '' or camp.period = $2)
       and ($3 = '' or camp.company_id = $3)
     order by camp.period desc, camp.name
     limit 300`,
    [filter.service ?? "", filter.period ?? "", filter.companyId ?? ""],
  );
  return rows.map((row) => ({
    id: str(row, "id"),
    companyId: str(row, "company_id"),
    companyName: str(row, "company_name"),
    brandId: str(row, "brand_id"),
    brandName: str(row, "brand_name"),
    service: str(row, "service"),
    platform: str(row, "platform"),
    name: str(row, "name"),
    status: str(row, "status"),
    period: str(row, "period"),
    budget: num(row, "budget"),
    spend: num(row, "spend"),
    resultLabel: str(row, "result_label"),
    resultValue: str(row, "result_value"),
    source: str(row, "source"),
    notes: str(row, "notes"),
    taskCount: num(row, "task_count"),
  }));
}

export async function getCompany(id: string, today: string) {
  const rows = await sql<Row>("select * from companies where id = $1", [id]);
  if (!rows[0]) return null;
  const row = rows[0];
  const brands = await sql<Row>("select * from brands where company_id = $1 order by name", [id]);
  const contracts = (await listContracts(today)).filter((item) => item.companyId === id);
  const credentials = await sql<Row>(
    `select cr.id, cr.company_id, cr.brand_id, cr.kind, cr.label, cr.url, cr.username, cr.external_ref, cr.notes, cr.renews_on,
      (cr.secret <> '') as has_secret, coalesce(b.name, '') as brand_name
     from credentials cr
     left join brands b on b.id = cr.brand_id
     where cr.company_id = $1
     order by cr.kind, cr.label`,
    [id],
  );
  return {
    company: {
      id: str(row, "id"),
      name: str(row, "name"),
      legalName: str(row, "legal_name"),
      taxNo: str(row, "tax_no"),
      taxOffice: str(row, "tax_office"),
      sector: str(row, "sector"),
      status: str(row, "status"),
      contactName: str(row, "contact_name"),
      email: str(row, "email"),
      phone: str(row, "phone"),
      city: str(row, "city"),
      address: str(row, "address"),
      website: str(row, "website"),
      notes: str(row, "notes"),
    },
    brands: brands.map((item) => ({
      id: str(item, "id"),
      companyId: str(item, "company_id"),
      name: str(item, "name"),
      website: str(item, "website"),
      notes: str(item, "notes"),
    })),
    contracts,
    credentials: credentials.map(mapCredential),
    tasks: await listTasks({ companyId: id }, today),
    campaigns: await listCampaigns({ companyId: id }),
  };
}

function mapCredential(row: Row): CredentialRow {
  return {
    id: str(row, "id"),
    companyId: str(row, "company_id"),
    brandId: str(row, "brand_id"),
    brandName: str(row, "brand_name"),
    kind: str(row, "kind"),
    label: str(row, "label"),
    url: str(row, "url"),
    username: str(row, "username"),
    externalRef: str(row, "external_ref"),
    notes: str(row, "notes"),
    hasSecret: bool(row, "has_secret"),
    renewsOn: str(row, "renews_on"),
  };
}

export async function listRenewals(today: string, companyId = ""): Promise<RenewalRow[]> {
  const until = addDays(today, 120);
  const rows = await sql<Row>(
    `select cr.id, cr.company_id, cr.kind, cr.label, cr.renews_on, c.name as company_name
     from credentials cr
     join companies c on c.id = cr.company_id
     where coalesce(cr.renews_on, '') <> ''
       and cr.renews_on <= $1
       and ($2 = '' or cr.company_id = $2)
     order by cr.renews_on
     limit 40`,
    [until, companyId],
  );
  return rows.map((row) => {
    const renewsOn = str(row, "renews_on");
    return {
      id: str(row, "id"),
      companyId: str(row, "company_id"),
      companyName: str(row, "company_name"),
      kind: str(row, "kind"),
      label: str(row, "label"),
      renewsOn,
      daysLeft: daysUntil(today, renewsOn),
    };
  });
}

export async function getContract(id: string, today: string) {
  const rows = await listContracts(today);
  const contract = rows.find((item) => item.id === id);
  if (!contract) return null;
  const events = await sql<Row>(
    `select id, actor_name, body, created_at from contract_events where contract_id = $1 order by created_at desc limit 30`,
    [id],
  );
  return {
    contract,
    events: events.map((row) => ({
      id: str(row, "id"),
      actor: str(row, "actor_name"),
      body: str(row, "body"),
      at: istanbulStamp(row.created_at),
    })),
  };
}

export async function listCredentialRefs(kind: string) {
  const rows = await sql<Row>(
    `select cr.id, cr.company_id, cr.brand_id, cr.external_ref, cr.label, c.name as company_name, coalesce(b.name, '') as brand_name
     from credentials cr
     join companies c on c.id = cr.company_id
     left join brands b on b.id = cr.brand_id
     where cr.kind = $1 and cr.external_ref <> ''
     limit 50`,
    [kind],
  );
  return rows.map((row) => ({
    id: str(row, "id"),
    companyId: str(row, "company_id"),
    brandId: str(row, "brand_id"),
    externalRef: str(row, "external_ref"),
    label: str(row, "label"),
    companyName: str(row, "company_name"),
    brandName: str(row, "brand_name"),
  }));
}

export type ConnectionLink = {
  id: string;
  companyId: string;
  brandId: string;
  kind: string;
  label: string;
  url: string;
  externalRef: string;
};

export async function listConnectionBoard(): Promise<{
  companies: { id: string; name: string }[];
  brands: { id: string; companyId: string; name: string }[];
  links: ConnectionLink[];
}> {
  const [companies, brands, links] = await Promise.all([
    sql<Row>("select id, name from companies order by name"),
    sql<Row>("select id, company_id, name from brands order by name"),
    sql<Row>(
      `select id, company_id, brand_id, kind, label, url, external_ref
       from credentials
       order by kind, label`,
    ),
  ]);
  return {
    companies: companies.map((row) => ({ id: str(row, "id"), name: str(row, "name") })),
    brands: brands.map((row) => ({ id: str(row, "id"), companyId: str(row, "company_id"), name: str(row, "name") })),
    links: links.map((row) => ({
      id: str(row, "id"),
      companyId: str(row, "company_id"),
      brandId: str(row, "brand_id"),
      kind: str(row, "kind"),
      label: str(row, "label"),
      url: str(row, "url"),
      externalRef: str(row, "external_ref"),
    })),
  };
}

export async function listStores(): Promise<StoreRow[]> {
  const rows = await sql<Row>(
    `select s.*, coalesce(c.name, '') as company_name
     from shopify_stores s
     left join companies c on c.id = s.company_id
     order by s.source, s.name
     limit 100`,
  );
  return rows.map((row) => ({
    id: str(row, "id"),
    companyId: str(row, "company_id"),
    companyName: str(row, "company_name"),
    name: str(row, "name"),
    domain: str(row, "domain"),
    planName: str(row, "plan_name"),
    source: str(row, "source"),
  }));
}

export async function listJobs(): Promise<JobRow[]> {
  const rows = await sql<Row>(
    `select j.*, coalesce(c.name, '') as company_name, coalesce(t.title, '') as task_title
     from agent_jobs j
     left join companies c on c.id = j.company_id
     left join tasks t on t.id = j.task_id
     order by j.created_at desc
     limit 40`,
  );
  return rows.map((row) => ({
    id: str(row, "id"),
    provider: str(row, "provider"),
    kind: str(row, "kind"),
    service: str(row, "service"),
    companyName: str(row, "company_name"),
    taskId: str(row, "task_id"),
    taskTitle: str(row, "task_title"),
    prompt: str(row, "prompt"),
    result: str(row, "result"),
    status: str(row, "status"),
    createdAt: istanbulStamp(row.created_at),
  }));
}

export async function credentialCounts(): Promise<{ kind: string; count: number }[]> {
  const rows = await sql<Row>("select kind, count(*) as count from credentials group by kind order by kind");
  return rows.map((row) => ({ kind: str(row, "kind"), count: num(row, "count") }));
}

export async function sampleCompanyCount(): Promise<number> {
  const rows = await sql<Row>("select count(*) as count from companies where is_sample = true");
  return num(rows[0] ?? {}, "count");
}

export async function revealCredential(id: string): Promise<string | null> {
  const rows = await sql<Row>("select secret from credentials where id = $1", [id]);
  if (!rows[0]) return null;
  return str(rows[0], "secret");
}

export function newId(): string {
  return randomUUID();
}

export type ProjectSummary = {
  id: string;
  name: string;
  companyId: string;
  companyName: string;
  brandId: string;
  brandName: string;
  description: string;
  workspaceId: string;
  workspaceName: string;
  visibility: string;
  lists: string[];
  listCount: number;
  openCount: number;
};

export type ProjectLabel = { id: string; name: string; color: string };
export type ProjectListRow = { id: string; name: string; service: string; sort: number };
export type ProjectCard = {
  id: string;
  title: string;
  description: string;
  listId: string;
  companyId: string;
  companyName: string;
  brandName: string;
  service: string;
  start: string;
  due: string;
  overdue: boolean;
  archived: boolean;
  done: boolean;
  campaignId: string;
  campaignName: string;
  reporterName: string;
  openedAt: string;
  labels: ProjectLabel[];
  members: { id: string; name: string }[];
};

export type ProjectDetail = {
  id: string;
  name: string;
  description: string;
  companyId: string;
  companyName: string;
  brandId: string;
  brandName: string;
  lists: ProjectListRow[];
  labels: ProjectLabel[];
  members: { id: string; name: string; role: string }[];
  workspaceId: string;
  workspaceName: string;
  visibility: string;
  pool: { id: string; name: string; role: string }[];
  invites: { id: string; email: string; role: string; status: string }[];
  links: { id: string; name: string }[];
  role: BoardRole;
  cards: ProjectCard[];
};

export type Access = { personId: string | null; role: string | null };

export async function listProjects(companyId: string, access: Access): Promise<ProjectSummary[]> {
  const rows = await sql<Row>(
    `select p.*,
      coalesce(c.name, '') as company_name,
      coalesce(b.name, '') as brand_name,
      coalesce(w.name, '') as workspace_name,
      coalesce((
        select string_agg(l.name, chr(30) order by l.sort_order, l.name)
        from project_lists l where l.project_id = p.id
      ), '') as list_names,
      (select count(*) from project_lists l where l.project_id = p.id) as list_count,
      (select count(*) from tasks t
        join project_lists l on l.id = t.list_id
        where l.project_id = p.id and t.archived = false) as open_count
     from projects p
     left join companies c on c.id = p.company_id
     left join brands b on b.id = p.brand_id
     left join workspaces w on w.id = p.workspace_id
     where ($1 = '' or p.company_id = $1)
       and ${visibleProjectSql("3", "2")}
     order by p.created_at desc, p.name
     limit 200`,
    [companyId, access.role ?? "", access.personId ?? ""],
  );
  return rows.map((row) => ({
    id: str(row, "id"),
    name: str(row, "name"),
    companyId: str(row, "company_id"),
    companyName: str(row, "company_name"),
    brandId: str(row, "brand_id"),
    brandName: str(row, "brand_name"),
    description: str(row, "description"),
    workspaceId: str(row, "workspace_id"),
    workspaceName: str(row, "workspace_name"),
    visibility: str(row, "visibility") || "workspace",
    lists: str(row, "list_names").split(String.fromCharCode(30)).filter(Boolean),
    listCount: num(row, "list_count"),
    openCount: num(row, "open_count"),
  }));
}

export type WorkspaceSummary = {
  id: string;
  name: string;
  description: string;
  companyId: string;
  companyName: string;
  brandId: string;
  brandName: string;
  mine: string;
  memberCount: number;
  members: { id: string; name: string; role: string }[];
};

export async function listWorkspaces(personId: string): Promise<WorkspaceSummary[]> {
  if (!personId) return [];
  const rows = await sql<Row>(
    `select w.*, coalesce(c.name, '') as company_name, coalesce(b.name, '') as brand_name, wm.role as mine,
       (select count(*) from workspace_members m where m.workspace_id = w.id) as member_count
     from workspaces w
     join workspace_members wm on wm.workspace_id = w.id and wm.person_id = $1
     left join companies c on c.id = w.company_id
     left join brands b on b.id = w.brand_id
     order by w.name`,
    [personId],
  );
  const roster = rows.length
    ? await sql<Row>(
        `select wm.workspace_id, p.id, p.name, wm.role
         from workspace_members wm
         join people p on p.id = wm.person_id
         where wm.workspace_id in (select workspace_id from workspace_members where person_id = $1)
         order by p.name`,
        [personId],
      )
    : [];
  return rows.map((row) => ({
    id: str(row, "id"),
    name: str(row, "name"),
    description: str(row, "description"),
    companyId: str(row, "company_id"),
    companyName: str(row, "company_name"),
    brandId: str(row, "brand_id"),
    brandName: str(row, "brand_name"),
    mine: str(row, "mine"),
    memberCount: num(row, "member_count"),
    members: roster
      .filter((person) => str(person, "workspace_id") === str(row, "id"))
      .map((person) => ({ id: str(person, "id"), name: str(person, "name"), role: str(person, "role") })),
  }));
}

export type WorkspaceDetail = {
  id: string;
  name: string;
  description: string;
  companyName: string;
  brandName: string;
  mine: string;
  members: { id: string; name: string; email: string; role: string }[];
  invites: { id: string; email: string; role: string; status: string }[];
  boards: { id: string; name: string; visibility: string; openCount: number }[];
};

export async function getWorkspace(id: string, personId: string): Promise<WorkspaceDetail | null> {
  if (!personId) return null;
  const rows = await sql<Row>(
    `select w.*, coalesce(c.name, '') as company_name, coalesce(b.name, '') as brand_name, wm.role as mine
     from workspaces w
     join workspace_members wm on wm.workspace_id = w.id and wm.person_id = $2
     left join companies c on c.id = w.company_id
     left join brands b on b.id = w.brand_id
     where w.id = $1`,
    [id, personId],
  );
  const workspace = rows[0];
  if (!workspace) return null;
  const mine = str(workspace, "mine");
  const [members, invites, boards] = await Promise.all([
    sql<Row>(
      `select p.id, p.name, p.email, wm.role
       from workspace_members wm
       join people p on p.id = wm.person_id
       where wm.workspace_id = $1
       order by p.name`,
      [id],
    ),
    mine === "admin"
      ? sql<Row>(
          "select id, email, role, status from workspace_invites where workspace_id = $1 and status = 'pending' order by email",
          [id],
        )
      : Promise.resolve([]),
    sql<Row>(
      `select p.id, p.name, p.visibility,
         (select count(*) from tasks t join project_lists l on l.id = t.list_id
          where l.project_id = p.id and t.archived = false) as open_count
       from projects p
       where p.workspace_id = $1
         and (
           exists (select 1 from project_members pm where pm.project_id = p.id and pm.person_id = $2)
           or $3 = 'admin'
           or (p.visibility = 'workspace' and $3 = 'member')
         )
       order by p.name`,
      [id, personId, mine],
    ),
  ]);
  return {
    id: str(workspace, "id"),
    name: str(workspace, "name"),
    description: str(workspace, "description"),
    companyName: str(workspace, "company_name"),
    brandName: str(workspace, "brand_name"),
    mine,
    members: members.map((row) => ({
      id: str(row, "id"),
      name: str(row, "name"),
      email: str(row, "email"),
      role: str(row, "role"),
    })),
    invites: invites.map((row) => ({
      id: str(row, "id"),
      email: str(row, "email"),
      role: str(row, "role"),
      status: str(row, "status"),
    })),
    boards: boards.map((row) => ({
      id: str(row, "id"),
      name: str(row, "name"),
      visibility: str(row, "visibility"),
      openCount: num(row, "open_count"),
    })),
  };
}

export type MineCard = {
  id: string;
  title: string;
  projectId: string;
  projectName: string;
  due: string;
  overdue: boolean;
  reason: "Kart" | "Madde";
};

export async function listMyCards(access: Access, today: string): Promise<MineCard[]> {
  if (!access.personId) return [];
  const rows = await sql<Row>(
    `select t.id, t.title, t.due_date, t.column_key, p.id as project_id, p.name as project_name,
       case
         when t.assignee_id = $1 or exists (select 1 from task_members m where m.task_id = t.id and m.person_id = $1) then 'Kart'
         else 'Madde'
       end as reason
     from tasks t
     join project_lists l on l.id = t.list_id
     join projects p on p.id = l.project_id
     where t.archived = false
       and t.column_key <> 'done'
       and (
         t.assignee_id = $1
         or exists (select 1 from task_members m where m.task_id = t.id and m.person_id = $1)
         or exists (select 1 from checklist_items c where c.task_id = t.id and c.assignee_id = $1 and c.done = false)
       )
       and ${visibleProjectSql("3", "2")}
     order by t.due_date is null, t.due_date, t.title
     limit 80`,
    [access.personId, access.role ?? "", access.personId],
  );
  return rows.map((row) => {
    const due = str(row, "due_date");
    return {
      id: str(row, "id"),
      title: str(row, "title"),
      projectId: str(row, "project_id"),
      projectName: str(row, "project_name"),
      due,
      overdue: Boolean(due) && due < today,
      reason: str(row, "reason") === "Madde" ? "Madde" : "Kart",
    };
  });
}

export async function getProject(id: string, today: string, access: Access): Promise<ProjectDetail | null> {
  const role = await boardRole(access.personId, access.role, id);
  if (!role) return null;
  const [rows, lists, labels, members, tasks, labelLinks, cardMembers, invites, links, pool] = await Promise.all([
    sql<Row>(
      `select p.*, coalesce(c.name, '') as company_name, coalesce(b.name, '') as brand_name,
              coalesce(w.name, '') as workspace_name
       from projects p
       left join companies c on c.id = p.company_id
       left join brands b on b.id = p.brand_id
       left join workspaces w on w.id = p.workspace_id
       where p.id = $1`,
      [id],
    ),
    sql<Row>("select * from project_lists where project_id = $1 order by sort_order, name", [id]),
    sql<Row>("select * from labels where project_id = $1 order by name", [id]),
    sql<Row>(
      `select p.id, p.name, pm.role
       from project_members pm
       join people p on p.id = pm.person_id
       where pm.project_id = $1
       order by p.name`,
      [id],
    ),
    sql<Row>(`${taskSelect} where pl.project_id = $1 order by t.sort_order, t.title`, [id]),
    sql<Row>(
      `select tl.task_id, lb.id, lb.name, lb.color
       from task_labels tl
       join labels lb on lb.id = tl.label_id
       where lb.project_id = $1`,
      [id],
    ),
    sql<Row>(
      `select tm.task_id, p.id, p.name
       from task_members tm
       join tasks t on t.id = tm.task_id
       join project_lists l on l.id = t.list_id
       join people p on p.id = tm.person_id
       where l.project_id = $1
       order by p.name`,
      [id],
    ),
    role === "admin" ? listInvites(id) : Promise.resolve([]),
    listVisibleLinks(id, access),
    sql<Row>(
      `select p.id, p.name, wm.role
       from workspace_members wm
       join people p on p.id = wm.person_id
       join projects pr on pr.workspace_id = wm.workspace_id
       where pr.id = $1
       order by p.name`,
      [id],
    ),
  ]);
  if (!rows[0]) return null;
  const project = rows[0];
  const labelByTask = new Map<string, ProjectLabel[]>();
  for (const row of labelLinks) {
    const taskId = str(row, "task_id");
    const list = labelByTask.get(taskId) ?? [];
    list.push({ id: str(row, "id"), name: str(row, "name"), color: str(row, "color") });
    labelByTask.set(taskId, list);
  }
  const peopleByTask = new Map<string, { id: string; name: string }[]>();
  for (const row of cardMembers) {
    const taskId = str(row, "task_id");
    const list = peopleByTask.get(taskId) ?? [];
    list.push({ id: str(row, "id"), name: str(row, "name") });
    peopleByTask.set(taskId, list);
  }
  return {
    id: str(project, "id"),
    name: str(project, "name"),
    description: str(project, "description"),
    companyId: str(project, "company_id"),
    companyName: str(project, "company_name"),
    brandId: str(project, "brand_id"),
    brandName: str(project, "brand_name"),
    workspaceId: str(project, "workspace_id"),
    workspaceName: str(project, "workspace_name"),
    visibility: str(project, "visibility") || "workspace",
    pool: pool.map((row) => ({ id: str(row, "id"), name: str(row, "name"), role: str(row, "role") })),
    lists: lists.map((row) => ({
      id: str(row, "id"),
      name: str(row, "name"),
      service: str(row, "service"),
      sort: num(row, "sort_order"),
    })),
    labels: labels.map((row) => ({ id: str(row, "id"), name: str(row, "name"), color: str(row, "color") })),
    members: members.map((row) => ({ id: str(row, "id"), name: str(row, "name"), role: str(row, "role") })),
    invites,
    links,
    role,
    cards: tasks.map((row) => {
      const task = mapTask(row, today);
      return {
        id: task.id,
        title: task.title,
        description: task.description,
        listId: task.listId,
        companyId: task.companyId,
        companyName: task.companyName,
        brandName: task.brandName,
        service: task.service,
        start: task.start,
        due: task.due,
        overdue: task.overdue,
        archived: task.archived,
        done: task.column === "done" && !task.archived,
        campaignId: task.campaignId,
        campaignName: task.campaignName,
        reporterName: task.reporterName,
        openedAt: task.openedAt,
        labels: labelByTask.get(task.id) ?? [],
        members: peopleByTask.get(task.id) ?? [],
      };
    }),
  };
}

async function listInvites(projectId: string) {
  const rows = await sql<Row>(
    "select id, email, role, status from project_invites where project_id = $1 order by email",
    [projectId],
  );
  return rows.map((row) => ({
    id: str(row, "id"),
    email: str(row, "email"),
    role: str(row, "role"),
    status: str(row, "status"),
  }));
}

async function listVisibleLinks(projectId: string, access: Access) {
  const rows = await sql<Row>(
    `select p.id, p.name
     from project_links k
     join projects p on p.id = case when k.left_id = $1 then k.right_id else k.left_id end
     where (k.left_id = $1 or k.right_id = $1)
       and ${visibleProjectSql("3", "2")}
     order by p.name`,
    [projectId, access.role ?? "", access.personId ?? ""],
  );
  return rows.map((row) => ({ id: str(row, "id"), name: str(row, "name") }));
}

export type DayCard = { id: string; title: string; projectId: string; projectName: string; assignee: string; edge: string };

export async function listDayCards(day: string, access: Access): Promise<DayCard[]> {
  const rows = await sql<Row>(
    `select t.id, t.title, t.start_date, t.due_date, p.id as project_id, p.name as project_name, coalesce(a.name, '') as assignee_name
     from tasks t
     join project_lists l on l.id = t.list_id
     join projects p on p.id = l.project_id
     left join people a on a.id = t.assignee_id
     where t.archived = false and (t.due_date = $1 or t.start_date = $1)
       and ${visibleProjectSql("3", "2")}
     order by p.name, t.title`,
    [day, access.role ?? "", access.personId ?? ""],
  );
  return rows.map((row) => {
    const start = str(row, "start_date");
    const due = str(row, "due_date");
    const edge = start === day && due === day ? "Başlangıç ve bitiş" : start === day ? "Başlangıç" : "Bitiş";
    return {
      id: str(row, "id"),
      title: str(row, "title"),
      projectId: str(row, "project_id"),
      projectName: str(row, "project_name"),
      assignee: str(row, "assignee_name"),
      edge,
    };
  });
}

let deskTicket = 0;
let deskDone = -1;
let deskMonth = "";

export function dirtyDesk() {
  deskTicket += 1;
}

export async function syncDesk(today: string) {
  const month = today.slice(0, 7);
  const ticket = deskTicket;
  if (deskDone === ticket && deskMonth === month) return;
  await Promise.all([0, 1, 2].map((index) => ensureMonth(shiftMonth(month, index))));
  const rules = await sql<Row>(
    `select r.* from recurring_rules r
     where not exists (
       select 1 from recurring_runs x where x.rule_id = r.id and x.period = $1
     )`,
    [month],
  );
  for (const rule of rules) {
    const ruleId = str(rule, "id");
    const day = String(num(rule, "day_of_month") || 1).padStart(2, "0");
    const taskId = newId();
    const assignee = str(rule, "assignee_id");
    await sql(
      `insert into tasks (
        id, title, description, company_id, service, board_id, column_key, priority, assignee_id, due_date, is_sample
      ) values ($1,$2,'', $3, $4, $5, 'todo', 'normal', $6, $7, $8)`,
      [
        taskId,
        str(rule, "title"),
        str(rule, "company_id") || null,
        str(rule, "service") || null,
        str(rule, "board_id") || null,
        assignee || null,
        `${month}-${day}`,
        bool(rule, "is_sample"),
      ],
    );
    if (assignee) {
      await sql(
        "insert into task_members (task_id, person_id) values ($1, $2) on conflict do nothing",
        [taskId, assignee],
      );
    }
    await sql("insert into recurring_runs (rule_id, period, task_id) values ($1, $2, $3)", [ruleId, month, taskId]);
  }
  if (deskTicket === ticket) {
    deskDone = ticket;
    deskMonth = month;
  }
}

export type CheckItem = {
  id: string;
  taskId: string;
  body: string;
  done: boolean;
  assigneeId: string;
  assigneeName: string;
};
export type CheckNote = { id: string; itemId: string; author: string; body: string; at: string };
export type CardComment = {
  id: string;
  taskId: string;
  authorId: string;
  author: string;
  mentionedId: string;
  mentioned: string;
  body: string;
  at: string;
};
export type CardMember = { taskId: string; personId: string; name: string };

export type CardActivity = { id: string; taskId: string; actor: string; body: string; at: string };

export async function listProjectActivity(projectId: string): Promise<CardActivity[]> {
  const rows = await sql<Row>(
    `select e.id, e.task_id, e.actor_name, e.body, e.created_at
     from task_events e
     join tasks t on t.id = e.task_id
     join project_lists l on l.id = t.list_id
     where l.project_id = $1
     order by e.created_at desc
     limit 200`,
    [projectId],
  );
  return rows.map((row) => ({
    id: str(row, "id"),
    taskId: str(row, "task_id"),
    actor: str(row, "actor_name"),
    body: str(row, "body"),
    at: istanbulStamp(row.created_at),
  }));
}

export async function listChecks(projectId = ""): Promise<CheckItem[]> {
  const rows = await sql<Row>(
    `select c.*, coalesce(p.name, '') as assignee_name
     from checklist_items c
     left join people p on p.id = c.assignee_id
     where ($1 = '' or exists (
       select 1 from tasks t
       join project_lists l on l.id = t.list_id
       where t.id = c.task_id and l.project_id = $1
     ))
     order by c.sort_order, c.body
     limit 400`,
    [projectId],
  );
  return rows.map((row) => ({
    id: str(row, "id"),
    taskId: str(row, "task_id"),
    body: str(row, "body"),
    done: bool(row, "done"),
    assigneeId: str(row, "assignee_id"),
    assigneeName: str(row, "assignee_name"),
  }));
}

export async function listCheckNotes(projectId: string): Promise<CheckNote[]> {
  const rows = await sql<Row>(
    `select n.id, n.item_id, n.body, n.created_at, coalesce(p.name, '') as author_name
     from checklist_notes n
     join checklist_items c on c.id = n.item_id
     join tasks t on t.id = c.task_id
     join project_lists l on l.id = t.list_id
     left join people p on p.id = n.author_id
     where l.project_id = $1
     order by n.created_at
     limit 400`,
    [projectId],
  );
  return rows.map((row) => ({
    id: str(row, "id"),
    itemId: str(row, "item_id"),
    author: str(row, "author_name"),
    body: str(row, "body"),
    at: istanbulStamp(row.created_at),
  }));
}

export async function listComments(projectId = ""): Promise<CardComment[]> {
  const rows = await sql<Row>(
    `select c.*, coalesce(a.name, '') as author_name, coalesce(m.name, '') as mentioned_name
     from task_comments c
     left join people a on a.id = c.author_id
     left join people m on m.id = c.mentioned_id
     where ($1 = '' or exists (
       select 1 from tasks t
       join project_lists l on l.id = t.list_id
       where t.id = c.task_id and l.project_id = $1
     ))
     order by c.created_at
     limit 400`,
    [projectId],
  );
  return rows.map((row) => ({
    id: str(row, "id"),
    taskId: str(row, "task_id"),
    authorId: str(row, "author_id"),
    author: str(row, "author_name"),
    mentionedId: str(row, "mentioned_id"),
    mentioned: str(row, "mentioned_name"),
    body: str(row, "body"),
    at: istanbulStamp(row.created_at),
  }));
}

export async function listMembers(): Promise<CardMember[]> {
  const rows = await sql<Row>(
    `select tm.task_id, tm.person_id, p.name
     from task_members tm
     join people p on p.id = tm.person_id
     limit 800`,
  );
  return rows.map((row) => ({
    taskId: str(row, "task_id"),
    personId: str(row, "person_id"),
    name: str(row, "name"),
  }));
}

export async function listMentions(personId: string): Promise<CardComment[]> {
  if (!personId) return [];
  const rows = await listComments();
  return rows.filter((comment) => comment.mentionedId === personId).slice(-8).reverse();
}

export type PlanItem = {
  id: string;
  weekStart: string;
  day: string;
  title: string;
  body: string;
  ownerId: string;
  owner: string;
  assigneeId: string;
  assignee: string;
};

export type PlanNote = { id: string; itemId: string; author: string; body: string; at: string };

export async function listPlan(week: string): Promise<{ items: PlanItem[]; notes: PlanNote[] }> {
  const items = await sql<Row>(
    `select p.*, coalesce(o.name, '') as owner_name, coalesce(a.name, '') as assignee_name
     from plan_items p
     left join people o on o.id = p.owner_id
     left join people a on a.id = p.assignee_id
     where p.week_start = $1
     order by p.day is null, p.day, p.title`,
    [week],
  );
  const notes = await sql<Row>(
    `select n.*, coalesce(a.name, '') as author_name
     from plan_comments n
     join plan_items p on p.id = n.plan_item_id
     left join people a on a.id = n.author_id
     where p.week_start = $1
     order by n.created_at`,
    [week],
  );
  return {
    items: items.map((row) => ({
      id: str(row, "id"),
      weekStart: str(row, "week_start"),
      day: str(row, "day"),
      title: str(row, "title"),
      body: str(row, "body"),
      ownerId: str(row, "owner_id"),
      owner: str(row, "owner_name"),
      assigneeId: str(row, "assignee_id"),
      assignee: str(row, "assignee_name"),
    })),
    notes: notes.map((row) => ({
      id: str(row, "id"),
      itemId: str(row, "plan_item_id"),
      author: str(row, "author_name"),
      body: str(row, "body"),
      at: istanbulStamp(row.created_at),
    })),
  };
}

export type CalendarMark = {
  day: string;
  kind: "task" | "bill" | "renewal" | "plan";
  title: string;
  href: string;
};

export async function calendarMarks(period: string, today: string, access: Access): Promise<CalendarMark[]> {
  const { start, end } = monthBounds(period);
  const marks: CalendarMark[] = [];
  const [tasks, renewals, contracts, plans] = await Promise.all([
    sql<Row>(
    `select t.id, t.title, t.due_date as day, p.id as project_id
     from tasks t
     join project_lists pl on pl.id = t.list_id
     join projects p on p.id = pl.project_id
     where t.due_date >= $1 and t.due_date <= $4
       and ${visibleProjectSql("3", "2")}
     union all
     select t.id, t.title, t.start_date, p.id
     from tasks t
     join project_lists pl on pl.id = t.list_id
     join projects p on p.id = pl.project_id
     where t.start_date >= $1 and t.start_date <= $4
       and t.start_date is distinct from t.due_date
       and ${visibleProjectSql("3", "2")}
     order by 3
     limit 200`,
    [start, access.role ?? "", access.personId ?? "", end],
    ),
    sql<Row>(
      "select id, label, renews_on, company_id from credentials where coalesce(renews_on, '') >= $1 and renews_on <= $2",
      [start, end],
    ),
    listContracts(today),
    sql<Row>("select id, title, day from plan_items where day >= $1 and day <= $2", [start, end]),
  ]);
  for (const row of tasks) {
    marks.push({
      day: str(row, "day"),
      kind: "task",
      title: str(row, "title"),
      href: cardHref(str(row, "id"), str(row, "project_id")),
    });
  }
  for (const row of renewals) {
    marks.push({
      day: str(row, "renews_on"),
      kind: "renewal",
      title: str(row, "label"),
      href: `/firmalar/${str(row, "company_id")}`,
    });
  }
  for (const contract of contracts) {
    if (contract.status !== "active") continue;
    if (contract.endDate < start || contract.startDate > end) continue;
    const day = `${period}-${String(contract.billingDay).padStart(2, "0")}`;
    marks.push({
      day,
      kind: "bill",
      title: `${contract.companyName} fatura`,
      href: `/sozlesmeler/${contract.id}`,
    });
  }
  for (const row of plans) {
    marks.push({ day: str(row, "day"), kind: "plan", title: str(row, "title"), href: "/plan" });
  }
  return marks.filter((mark) => mark.day >= start && mark.day <= end);
}
