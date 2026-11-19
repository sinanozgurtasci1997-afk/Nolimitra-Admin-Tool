create table ledger_moves (
  id text primary key,
  revenue_id text references revenue_entries (id) on delete cascade,
  expense_id text references expenses (id) on delete cascade,
  kind text not null,
  amount numeric(14, 2) not null,
  entry_date text not null,
  reference text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  constraint ledger_moves_kind_chk check (kind in ('invoice', 'collection', 'payment')),
  constraint ledger_moves_target_chk check (
    (revenue_id is not null and expense_id is null and kind in ('invoice', 'collection'))
    or (expense_id is not null and revenue_id is null and kind = 'payment')
  )
);

insert into ledger_moves (id, revenue_id, kind, amount, entry_date, reference, notes)
select 'mv_inv_' || id, id, 'invoice', invoiced_amount, period || '-01', '', notes
from revenue_entries
where invoiced_amount > 0
on conflict (id) do nothing;

insert into ledger_moves (id, revenue_id, kind, amount, entry_date, reference, notes)
select 'mv_col_' || id, id, 'collection', collected_amount, period || '-01', '', notes
from revenue_entries
where collected_amount > 0
on conflict (id) do nothing;

insert into ledger_moves (id, expense_id, kind, amount, entry_date, reference, notes)
select 'mv_pay_' || id, id, 'payment', amount, period || '-01', '', notes
from expenses
where status = 'paid'
on conflict (id) do nothing;
