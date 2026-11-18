alter table tasks add column start_date text;

update tasks set start_date = '2026-11-18'
where id = 't_nora_sema' and coalesce(start_date, '') = '';
