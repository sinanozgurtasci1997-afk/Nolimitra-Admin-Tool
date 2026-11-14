create table projects (
  id text primary key,
  name text not null,
  company_id text references companies (id) on delete set null,
  brand_id text references brands (id) on delete set null,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table project_lists (
  id text primary key,
  project_id text not null references projects (id) on delete cascade,
  name text not null,
  sort_order integer not null default 0,
  service text,
  constraint project_lists_service_chk check (
    service is null or service in ('seo', 'software', 'performance')
  )
);

create table labels (
  id text primary key,
  project_id text not null references projects (id) on delete cascade,
  name text not null,
  color text not null,
  constraint labels_color_chk check (
    color in ('copper', 'pine', 'ink', 'clay', 'moss', 'gold', 'rose', 'sky')
  )
);

create table task_labels (
  task_id text not null references tasks (id) on delete cascade,
  label_id text not null references labels (id) on delete cascade,
  primary key (task_id, label_id)
);

create table project_members (
  project_id text not null references projects (id) on delete cascade,
  person_id text not null references people (id) on delete cascade,
  primary key (project_id, person_id)
);

alter table tasks add column list_id text references project_lists (id) on delete set null;
alter table tasks add column archived boolean not null default false;

create index projects_company_idx on projects (company_id);
create index project_lists_project_idx on project_lists (project_id);
create index labels_project_idx on labels (project_id);
create index tasks_list_idx on tasks (list_id);

insert into projects (id, name, company_id, brand_id, is_sample)
select 'pr_nora', 'Marka Çalışması', 'c_nora', null, true
where exists (select 1 from companies where id = 'c_nora')
on conflict (id) do nothing;

insert into project_lists (id, project_id, name, sort_order, service)
select 'pl_nora_seo', 'pr_nora', 'SEO', 1, 'seo'
where exists (select 1 from projects where id = 'pr_nora')
on conflict (id) do nothing;

insert into project_lists (id, project_id, name, sort_order, service)
select 'pl_nora_web', 'pr_nora', 'Web Tasarım', 2, 'software'
where exists (select 1 from projects where id = 'pr_nora')
on conflict (id) do nothing;

insert into project_lists (id, project_id, name, sort_order, service)
select 'pl_nora_perf', 'pr_nora', 'Performans Pazarlama', 3, 'performance'
where exists (select 1 from projects where id = 'pr_nora')
on conflict (id) do nothing;

insert into project_lists (id, project_id, name, sort_order, service)
select 'pl_nora_analiz', 'pr_nora', 'Analiz', 4, null
where exists (select 1 from projects where id = 'pr_nora')
on conflict (id) do nothing;

insert into labels (id, project_id, name, color)
select 'lb_onay', 'pr_nora', 'Onay', 'gold'
where exists (select 1 from projects where id = 'pr_nora')
on conflict (id) do nothing;

insert into labels (id, project_id, name, color)
select 'lb_lansman', 'pr_nora', 'Lansman', 'copper'
where exists (select 1 from projects where id = 'pr_nora')
on conflict (id) do nothing;

insert into labels (id, project_id, name, color)
select 'lb_teknik', 'pr_nora', 'Teknik', 'ink'
where exists (select 1 from projects where id = 'pr_nora')
on conflict (id) do nothing;

update tasks set list_id = 'pl_nora_seo'
where id in ('t_nora_sema', 't_nora_link')
  and exists (select 1 from project_lists where id = 'pl_nora_seo');

update tasks set list_id = 'pl_nora_web'
where id = 't_nora_men'
  and exists (select 1 from project_lists where id = 'pl_nora_web');

update tasks set list_id = 'pl_nora_perf'
where id = 't_nora_kreatif'
  and exists (select 1 from project_lists where id = 'pl_nora_perf');

insert into task_labels (task_id, label_id)
select 't_nora_kreatif', 'lb_onay'
where exists (select 1 from tasks where id = 't_nora_kreatif')
  and exists (select 1 from labels where id = 'lb_onay')
on conflict do nothing;

insert into task_labels (task_id, label_id)
select 't_nora_kreatif', 'lb_lansman'
where exists (select 1 from tasks where id = 't_nora_kreatif')
  and exists (select 1 from labels where id = 'lb_lansman')
on conflict do nothing;

insert into task_labels (task_id, label_id)
select 't_nora_men', 'lb_lansman'
where exists (select 1 from tasks where id = 't_nora_men')
  and exists (select 1 from labels where id = 'lb_lansman')
on conflict do nothing;

insert into task_labels (task_id, label_id)
select 't_nora_sema', 'lb_teknik'
where exists (select 1 from tasks where id = 't_nora_sema')
  and exists (select 1 from labels where id = 'lb_teknik')
on conflict do nothing;

insert into task_labels (task_id, label_id)
select 't_nora_link', 'lb_teknik'
where exists (select 1 from tasks where id = 't_nora_link')
  and exists (select 1 from labels where id = 'lb_teknik')
on conflict do nothing;

insert into project_members (project_id, person_id)
select 'pr_nora', person_id
from (values ('p_deniz'), ('p_ece'), ('p_kerem'), ('p_selin'), ('p_emre')) as people (person_id)
where exists (select 1 from projects where id = 'pr_nora')
  and exists (select 1 from people p where p.id = people.person_id)
on conflict do nothing;

insert into task_members (task_id, person_id)
select task_id, person_id
from (
  values
    ('t_nora_kreatif', 'p_ece'),
    ('t_nora_kreatif', 'p_selin'),
    ('t_nora_sema', 'p_emre'),
    ('t_nora_men', 'p_kerem'),
    ('t_nora_men', 'p_ece'),
    ('t_nora_link', 'p_emre'),
    ('t_nora_link', 'p_deniz')
) as members (task_id, person_id)
where exists (select 1 from tasks t where t.id = members.task_id)
  and exists (select 1 from people p where p.id = members.person_id)
on conflict do nothing;
