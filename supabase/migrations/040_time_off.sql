-- 040_time_off.sql
-- Módulo de Férias/Folgas (agendamento de ausências por funcionário)
--
--   * time_off  – one row per absence (vacation, sick leave, personal day, etc.)

create table public.time_off (
  id            uuid primary key default gen_random_uuid(),
  business_id   uuid not null references public.businesses(id) on delete cascade,
  employee_id   uuid not null references public.employees(id) on delete cascade,
  type          text not null default 'vacation' check (type in ('vacation','sick','personal','unpaid','other')),
  start_date    date not null,
  end_date      date not null,
  reason        text,
  is_confirmed  boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint time_off_dates_valid check (end_date >= start_date)
);

-- Prevent overlapping absences for the same employee (optional, soft check via trigger)
create or replace function public.fn_check_overlap()
returns trigger as $$
begin
  if exists (
    select 1 from public.time_off
    where employee_id = new.employee_id
      and business_id = new.business_id
      and id != new.id
      and start_date <= new.end_date
      and end_date >= new.start_date
  ) then
    raise exception 'Overlapping time-off period for this employee';
  end if;
  return new;
end;
$$ language plpgsql;

create trigger trg_time_off_overlap
before insert or update on public.time_off
for each row execute function public.fn_check_overlap();

-- Auto-update updated_at
create or replace function public.fn_touch_time_off()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trg_time_off_touch
before update on public.time_off
for each row execute function public.fn_touch_time_off();

-- View: upcoming absences (next 30 days)
-- NB: alias must not be "to" — TO is a reserved word in PostgreSQL.
create or replace view public.v_time_off_upcoming with (security_invoker = true) as
select
  t.id,
  t.business_id,
  t.employee_id,
  e.name as employee_name,
  e.role as employee_role,
  t.type,
  t.start_date,
  t.end_date,
  t.reason,
  t.is_confirmed,
  (t.end_date - current_date + 1) as days_remaining
from public.time_off t
join public.employees e on e.id = t.employee_id
where t.end_date >= current_date
  and t.start_date <= current_date + interval '30 days'
order by t.start_date;

-- View: monthly absence summary per employee
create or replace view public.v_time_off_monthly with (security_invoker = true) as
select
  t.business_id,
  t.employee_id,
  e.name as employee_name,
  to_char(t.start_date, 'YYYY-MM') as period,
  t.type,
  count(*) as occurrences,
  -- date arithmetic, not day-of-month numbers: end/start day subtraction
  -- goes negative when the absence crosses a month boundary.
  sum(t.end_date - t.start_date + 1) as total_days
from public.time_off t
join public.employees e on e.id = t.employee_id
group by t.business_id, t.employee_id, e.name, to_char(t.start_date, 'YYYY-MM'), t.type
order by period desc, employee_name;

-- Indexes
create index idx_time_off_business on public.time_off(business_id);
create index idx_time_off_employee on public.time_off(employee_id);
create index idx_time_off_dates on public.time_off(business_id, start_date, end_date);

-- RLS
-- Tenant fencing: the canonical pattern (001/039) — a user may only touch rows
-- whose business_id belongs to them. USING(true) would let any caller read or
-- write every business's absence records.
alter table public.time_off enable row level security;

create policy "time_off_select" on public.time_off for select
  using (business_id in (select public.my_business_ids()));

create policy "time_off_insert" on public.time_off for insert
  with check (business_id in (select public.my_business_ids()));

create policy "time_off_update" on public.time_off for update
  using (business_id in (select public.my_business_ids()));

create policy "time_off_delete" on public.time_off for delete
  using (business_id in (select public.my_business_ids()));

-- Absence records are internal HR data: no anon grant.
GRANT ALL ON TABLE public.time_off TO authenticated;

-- Views (security_invoker above, so these grants stay safe under RLS).
GRANT SELECT ON TABLE public.v_time_off_upcoming TO authenticated;
GRANT SELECT ON TABLE public.v_time_off_monthly TO authenticated;
