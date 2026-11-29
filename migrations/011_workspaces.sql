create table workspaces (
  id text primary key,
  name text not null,
  description text not null default '',
  company_id text references companies (id) on delete set null,
  brand_id text references brands (id) on delete set null,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table workspace_members (
  workspace_id text not null references workspaces (id) on delete cascade,
  person_id text not null references people (id) on delete cascade,
  role text not null default 'member',
  primary key (workspace_id, person_id),
  constraint workspace_members_role_chk check (role in ('admin', 'member', 'guest'))
);

create table workspace_invites (
  id text primary key,
  workspace_id text not null references workspaces (id) on delete cascade,
  email text not null,
  role text not null,
  status text not null default 'pending',
  constraint workspace_invites_role_chk check (role in ('admin', 'member', 'guest')),
  constraint workspace_invites_status_chk check (status in ('pending', 'joined')),
  constraint workspace_invites_email_uniq unique (workspace_id, email)
);

alter table projects add column workspace_id text references workspaces (id) on delete set null;
alter table projects add column visibility text not null default 'workspace';
alter table projects drop constraint if exists projects_visibility_chk;
alter table projects add constraint projects_visibility_chk check (visibility in ('private', 'workspace'));

create index projects_workspace_idx on projects (workspace_id);
create index workspace_members_person_idx on workspace_members (person_id);
