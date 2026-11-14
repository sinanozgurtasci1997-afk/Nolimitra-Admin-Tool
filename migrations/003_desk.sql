alter table people drop constraint people_role_chk;
alter table people add constraint people_role_chk check (
  role in ('seo', 'software', 'performance', 'account', 'lead', 'finance')
);

create table boards (
  id text primary key,
  name text not null,
  kind text not null,
  service text,
  company_id text references companies (id) on delete cascade,
  is_sample boolean not null default false,
  constraint boards_kind_chk check (kind in ('agency', 'service', 'company')),
  constraint boards_service_chk check (
    service is null or service in ('seo', 'software', 'performance')
  )
);

alter table tasks add column board_id text references boards (id) on delete set null;
alter table tasks add column label text not null default '';

create table viewer_links (
  viewer_key text primary key,
  person_id text not null references people (id) on delete cascade
);

create table checklist_items (
  id text primary key,
  task_id text not null references tasks (id) on delete cascade,
  body text not null,
  done boolean not null default false,
  sort_order integer not null default 0
);

create table task_comments (
  id text primary key,
  task_id text not null references tasks (id) on delete cascade,
  author_id text references people (id) on delete set null,
  mentioned_id text references people (id) on delete set null,
  body text not null,
  created_at timestamptz not null default now()
);

create table task_members (
  task_id text not null references tasks (id) on delete cascade,
  person_id text not null references people (id) on delete cascade,
  primary key (task_id, person_id)
);

create table plan_items (
  id text primary key,
  week_start text not null,
  day text,
  title text not null,
  body text not null default '',
  owner_id text references people (id) on delete set null,
  assignee_id text references people (id) on delete set null,
  created_at timestamptz not null default now()
);

create table plan_comments (
  id text primary key,
  plan_item_id text not null references plan_items (id) on delete cascade,
  author_id text references people (id) on delete set null,
  body text not null,
  created_at timestamptz not null default now()
);

create table recurring_rules (
  id text primary key,
  title text not null,
  board_id text references boards (id) on delete set null,
  service text,
  company_id text references companies (id) on delete cascade,
  assignee_id text references people (id) on delete set null,
  day_of_month integer not null default 1,
  is_sample boolean not null default false,
  constraint recurring_service_chk check (
    service is null or service in ('seo', 'software', 'performance')
  ),
  constraint recurring_day_chk check (day_of_month between 1 and 28)
);

create table recurring_runs (
  rule_id text not null references recurring_rules (id) on delete cascade,
  period text not null,
  task_id text references tasks (id) on delete set null,
  primary key (rule_id, period)
);

insert into boards (id, name, kind, service, is_sample) values
  ('b_ajans', 'Ajans', 'agency', null, true),
  ('b_seo', 'SEO', 'service', 'seo', true),
  ('b_software', 'Yazılım', 'service', 'software', true),
  ('b_performance', 'Performans', 'service', 'performance', true)
on conflict (id) do nothing;

insert into boards (id, name, kind, company_id, is_sample)
select 'b_' || id, name, 'company', id, is_sample from companies
on conflict (id) do nothing;

update tasks set board_id = 'b_seo' where service = 'seo' and board_id is null;
update tasks set board_id = 'b_software' where service = 'software' and board_id is null;
update tasks set board_id = 'b_performance' where service = 'performance' and board_id is null;
update tasks set board_id = 'b_ajans' where board_id is null;

create index tasks_board_idx on tasks (board_id);
create index checklist_task_idx on checklist_items (task_id);
create index comments_task_idx on task_comments (task_id);
create index comments_mentioned_idx on task_comments (mentioned_id);
create index plan_week_idx on plan_items (week_start);
