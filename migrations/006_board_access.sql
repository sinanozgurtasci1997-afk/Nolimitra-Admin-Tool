alter table project_members add column role text not null default 'edit';
alter table project_members drop constraint if exists project_members_role_chk;
alter table project_members add constraint project_members_role_chk check (role in ('admin', 'edit', 'read'));

update project_members set role = 'admin'
where project_id = 'pr_nora' and person_id = 'p_deniz';

create table project_invites (
  id text primary key,
  project_id text not null references projects (id) on delete cascade,
  email text not null,
  role text not null,
  status text not null default 'pending',
  constraint project_invites_role_chk check (role in ('admin', 'edit', 'read')),
  constraint project_invites_status_chk check (status in ('pending', 'joined')),
  constraint project_invites_email_uniq unique (project_id, email)
);

create table project_links (
  left_id text not null references projects (id) on delete cascade,
  right_id text not null references projects (id) on delete cascade,
  primary key (left_id, right_id),
  constraint project_links_order_chk check (left_id < right_id)
);

insert into projects (id, name, company_id, brand_id, is_sample)
select 'pr_ajans', 'Ajans içi', null, null, true
where exists (select 1 from people where id = 'p_deniz')
on conflict (id) do nothing;

insert into project_lists (id, project_id, name, sort_order, service)
select 'pl_ajans_seo', 'pr_ajans', 'SEO', 1, 'seo'
where exists (select 1 from projects where id = 'pr_ajans')
on conflict (id) do nothing;

insert into project_lists (id, project_id, name, sort_order, service)
select 'pl_ajans_web', 'pr_ajans', 'Web Tasarım', 2, 'software'
where exists (select 1 from projects where id = 'pr_ajans')
on conflict (id) do nothing;

insert into project_lists (id, project_id, name, sort_order, service)
select 'pl_ajans_perf', 'pr_ajans', 'Performans Pazarlama', 3, 'performance'
where exists (select 1 from projects where id = 'pr_ajans')
on conflict (id) do nothing;

insert into project_lists (id, project_id, name, sort_order, service)
select 'pl_ajans_analiz', 'pr_ajans', 'Analiz', 4, null
where exists (select 1 from projects where id = 'pr_ajans')
on conflict (id) do nothing;

insert into project_members (project_id, person_id, role)
select 'pr_ajans', 'p_deniz', 'admin'
where exists (select 1 from projects where id = 'pr_ajans')
on conflict (project_id, person_id) do update set role = 'admin';

insert into project_members (project_id, person_id, role)
select 'pr_ajans', 'p_ece', 'edit'
where exists (select 1 from projects where id = 'pr_ajans')
on conflict (project_id, person_id) do nothing;

insert into tasks (
  id, title, description, company_id, service, list_id, column_key, priority,
  assignee_id, reporter_id, due_date, sort_order, is_sample
)
select
  't_ajans_toplanti', 'Haftalık iç toplantı', 'Pazartesi kısa tur.', null, null,
  'pl_ajans_analiz', 'todo', 'normal', 'p_ece', 'p_deniz', '2026-11-20', 1, true
where exists (select 1 from project_lists where id = 'pl_ajans_analiz')
on conflict (id) do nothing;

insert into task_members (task_id, person_id)
select 't_ajans_toplanti', 'p_ece'
where exists (select 1 from tasks where id = 't_ajans_toplanti')
on conflict do nothing;

insert into project_links (left_id, right_id)
select 'pr_ajans', 'pr_nora'
where exists (select 1 from projects where id = 'pr_ajans')
  and exists (select 1 from projects where id = 'pr_nora')
on conflict do nothing;
