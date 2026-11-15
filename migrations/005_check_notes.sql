alter table checklist_items add column assignee_id text references people (id) on delete set null;

create table checklist_notes (
  id text primary key,
  item_id text not null references checklist_items (id) on delete cascade,
  author_id text references people (id) on delete set null,
  body text not null,
  created_at timestamptz not null default now()
);

create index checklist_notes_item_idx on checklist_notes (item_id);
create index checklist_assignee_idx on checklist_items (assignee_id);

insert into checklist_items (id, task_id, body, done, sort_order, assignee_id)
select 'chk_nora_fiyat', 't_nora_sema', 'Fiyat alanını işaretle', false, 1, 'p_emre'
where exists (select 1 from tasks where id = 't_nora_sema')
  and exists (select 1 from people where id = 'p_emre')
on conflict (id) do nothing;

insert into checklist_notes (id, item_id, author_id, body)
select 'cn_nora_fiyat', 'chk_nora_fiyat', 'p_emre', 'Şablonda fiyat hazır, stok hâlâ eksik.'
where exists (select 1 from checklist_items where id = 'chk_nora_fiyat')
on conflict (id) do nothing;
