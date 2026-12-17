-- Supabase SQL Editor'da ishga tushiring:
-- Laboratoriya xodimlar kabinetlari (/staff/cabinet/[slug]) uchun `lab_contracts` jadvali, ruxsatlar (GRANT + RLS) va Realtime
-- Eslatma: O'qish (SELECT) barcha kabinetlar uchun ochiq; qo'shish/tahrirlash/o'chirish faqat Supabase Auth orqali kirgan foydalanuvchilar (authenticated) uchun.

create table if not exists public.lab_contracts (
  id text primary key,
  tr integer not null default 1,
  number text not null,
  period text not null default '',
  amount text not null default '—',
  raw_amount text not null default '',
  subject text not null,
  performers text not null default '',
  client text not null default '',
  phone text not null default '',
  status text not null default 'jarayonda',
  product_arrived boolean not null default false,
  product_arrived_date text not null default '',
  product_id text not null default '',
  analytic_list_numbers text not null default '',
  analytic_list_date text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.lab_contracts
  add column if not exists product_arrived boolean not null default false,
  add column if not exists product_arrived_date text not null default '',
  add column if not exists product_id text not null default '',
  add column if not exists analytic_list_numbers text not null default '',
  add column if not exists analytic_list_date text not null default '',
  add column if not exists payment_percent integer not null default 0,
  add column if not exists paid_amount bigint not null default 0;

grant usage on schema public to anon, authenticated;
grant select on table public.lab_contracts to anon;
grant select, insert, update, delete on table public.lab_contracts to authenticated;

alter table public.lab_contracts enable row level security;

drop policy if exists "lab_contracts_select_all" on public.lab_contracts;
create policy "lab_contracts_select_all"
  on public.lab_contracts
  for select
  to anon, authenticated
  using (true);

drop policy if exists "lab_contracts_insert_all" on public.lab_contracts;
create policy "lab_contracts_insert_all"
  on public.lab_contracts
  for insert
  to authenticated
  with check (true);

drop policy if exists "lab_contracts_update_all" on public.lab_contracts;
create policy "lab_contracts_update_all"
  on public.lab_contracts
  for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "lab_contracts_delete_all" on public.lab_contracts;
create policy "lab_contracts_delete_all"
  on public.lab_contracts
  for delete
  to authenticated
  using (true);

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'lab_contracts'
  ) then
    alter publication supabase_realtime add table public.lab_contracts;
  end if;
end $$;
