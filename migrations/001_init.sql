create table app_meta (
  key text primary key,
  value text not null
);

create table people (
  id text primary key,
  name text not null,
  email text not null default '',
  role text not null,
  title text not null default '',
  active boolean not null default true,
  is_sample boolean not null default false,
  constraint people_role_chk check (role in ('seo', 'software', 'performance', 'account', 'lead'))
);

create table companies (
  id text primary key,
  name text not null,
  legal_name text not null default '',
  tax_no text not null default '',
  sector text not null default '',
  status text not null default 'active',
  contact_name text not null default '',
  email text not null default '',
  phone text not null default '',
  notes text not null default '',
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  constraint companies_status_chk check (status in ('active', 'paused', 'ended'))
);

create table brands (
  id text primary key,
  company_id text not null references companies (id) on delete cascade,
  name text not null,
  website text not null default '',
  status text not null default 'active',
  notes text not null default '',
  is_sample boolean not null default false,
  constraint brands_status_chk check (status in ('active', 'paused', 'ended'))
);

create table contracts (
  id text primary key,
  company_id text not null references companies (id) on delete cascade,
  brand_id text references brands (id) on delete set null,
  service text not null,
  title text not null,
  start_date text not null,
  end_date text not null,
  monthly_fee numeric(14, 2) not null,
  currency text not null default 'TRY',
  billing_day integer not null default 1,
  status text not null default 'active',
  auto_renew boolean not null default false,
  notes text not null default '',
  is_sample boolean not null default false,
  constraint contracts_service_chk check (service in ('seo', 'software', 'performance')),
  constraint contracts_status_chk check (status in ('draft', 'active', 'cancelled')),
  constraint contracts_currency_chk check (currency in ('TRY', 'USD', 'EUR')),
  constraint contracts_day_chk check (billing_day between 1 and 28)
);

create table revenue_entries (
  id text primary key,
  contract_id text references contracts (id) on delete cascade,
  company_id text not null references companies (id) on delete cascade,
  brand_id text references brands (id) on delete set null,
  service text not null,
  period text not null,
  expected_amount numeric(14, 2) not null,
  invoiced_amount numeric(14, 2) not null default 0,
  collected_amount numeric(14, 2) not null default 0,
  currency text not null default 'TRY',
  status text not null default 'planned',
  notes text not null default '',
  is_sample boolean not null default false,
  constraint revenue_service_chk check (service in ('seo', 'software', 'performance')),
  constraint revenue_status_chk check (status in ('planned', 'invoiced', 'partial', 'collected')),
  constraint revenue_currency_chk check (currency in ('TRY', 'USD', 'EUR'))
);

create unique index revenue_contract_period_idx
  on revenue_entries (contract_id, period)
  where contract_id is not null;

create table expenses (
  id text primary key,
  period text not null,
  category text not null,
  vendor text not null default '',
  service text,
  company_id text references companies (id) on delete set null,
  amount numeric(14, 2) not null,
  currency text not null default 'TRY',
  status text not null default 'planned',
  notes text not null default '',
  is_sample boolean not null default false,
  constraint expenses_category_chk check (
    category in ('maas', 'arac', 'hosting', 'ofis', 'freelancer', 'reklam_aktarma', 'diger')
  ),
  constraint expenses_service_chk check (
    service is null or service in ('seo', 'software', 'performance')
  ),
  constraint expenses_status_chk check (status in ('planned', 'paid')),
  constraint expenses_currency_chk check (currency in ('TRY', 'USD', 'EUR'))
);

create table campaigns (
  id text primary key,
  company_id text not null references companies (id) on delete cascade,
  brand_id text references brands (id) on delete set null,
  service text not null,
  platform text not null,
  external_id text not null default '',
  name text not null,
  status text not null default 'active',
  period text not null,
  budget numeric(14, 2) not null default 0,
  spend numeric(14, 2) not null default 0,
  result_label text not null default '',
  result_value text not null default '',
  source text not null default 'manual',
  notes text not null default '',
  is_sample boolean not null default false,
  constraint campaigns_service_chk check (service in ('seo', 'software', 'performance')),
  constraint campaigns_platform_chk check (
    platform in ('meta_ads', 'ga4', 'google_ads', 'shopify', 'search_console', 'manual')
  ),
  constraint campaigns_status_chk check (status in ('draft', 'active', 'paused', 'ended')),
  constraint campaigns_source_chk check (source in ('manual', 'sample', 'live'))
);

create table tasks (
  id text primary key,
  title text not null,
  description text not null default '',
  company_id text references companies (id) on delete set null,
  brand_id text references brands (id) on delete set null,
  service text,
  column_key text not null default 'todo',
  priority text not null default 'normal',
  assignee_id text references people (id) on delete set null,
  reporter_id text references people (id) on delete set null,
  due_date text,
  contract_id text references contracts (id) on delete set null,
  campaign_id text references campaigns (id) on delete set null,
  sort_order integer not null default 0,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tasks_service_chk check (
    service is null or service in ('seo', 'software', 'performance')
  ),
  constraint tasks_column_chk check (column_key in ('backlog', 'todo', 'doing', 'review', 'done')),
  constraint tasks_priority_chk check (priority in ('low', 'normal', 'high', 'urgent'))
);

create table task_events (
  id text primary key,
  task_id text not null references tasks (id) on delete cascade,
  actor_name text not null default '',
  body text not null,
  created_at timestamptz not null default now()
);

create table credentials (
  id text primary key,
  company_id text not null references companies (id) on delete cascade,
  brand_id text references brands (id) on delete set null,
  kind text not null,
  label text not null,
  url text not null default '',
  username text not null default '',
  secret text not null default '',
  external_ref text not null default '',
  notes text not null default '',
  is_sample boolean not null default false,
  updated_at timestamptz not null default now(),
  constraint credentials_kind_chk check (
    kind in (
      'wordpress',
      'hosting',
      'domain',
      'ga4',
      'gsc',
      'shopify',
      'meta',
      'google_ads',
      'diger'
    )
  )
);

create table agent_jobs (
  id text primary key,
  provider text not null,
  kind text not null,
  service text not null,
  company_id text references companies (id) on delete set null,
  brand_id text references brands (id) on delete set null,
  task_id text references tasks (id) on delete set null,
  campaign_id text references campaigns (id) on delete set null,
  prompt text not null,
  result text not null default '',
  status text not null default 'queued',
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  constraint agent_jobs_provider_chk check (provider in ('claude', 'grok')),
  constraint agent_jobs_kind_chk check (kind in ('seo_brief', 'ad_copy', 'report')),
  constraint agent_jobs_service_chk check (service in ('seo', 'software', 'performance')),
  constraint agent_jobs_status_chk check (status in ('queued', 'done', 'failed', 'needs_key'))
);

create table shopify_stores (
  id text primary key,
  company_id text references companies (id) on delete set null,
  name text not null,
  domain text not null default '',
  plan_name text not null default '',
  external_id text not null default '',
  source text not null default 'sample',
  is_sample boolean not null default false,
  constraint shopify_source_chk check (source in ('sample', 'live'))
);

create index brands_company_idx on brands (company_id);
create index contracts_company_idx on contracts (company_id);
create index contracts_end_idx on contracts (end_date);
create index revenue_period_idx on revenue_entries (period);
create index expenses_period_idx on expenses (period);
create index tasks_assignee_idx on tasks (assignee_id);
create index tasks_column_idx on tasks (column_key);
create index campaigns_period_idx on campaigns (period);
create index credentials_company_idx on credentials (company_id);
