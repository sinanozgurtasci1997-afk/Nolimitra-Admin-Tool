alter table credentials add column renews_on text;

create table contract_events (
  id text primary key,
  contract_id text not null references contracts (id) on delete cascade,
  actor_name text not null default '',
  body text not null,
  created_at timestamptz not null default now()
);

create index contract_events_contract_idx on contract_events (contract_id);
create index credentials_renews_idx on credentials (renews_on);

update credentials set renews_on = '2026-12-18' where id = 'cred_lumen_domain' and coalesce(renews_on, '') = '';
update credentials set renews_on = '2027-01-20' where id = 'cred_kuzey_domain' and coalesce(renews_on, '') = '';
update credentials set renews_on = '2027-03-04' where id = 'cred_kuzey_host' and coalesce(renews_on, '') = '';
