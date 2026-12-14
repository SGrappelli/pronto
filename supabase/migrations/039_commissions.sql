-- ============================================================
-- 039_commissions.sql
-- Commissions module:
--   * commission_rates  – per-employee / per-service rates (with business default)
--   * commissions       – one row per completed transaction (auto) or manual
--   * auto-calculation  – trigger on transactions insert
--   * report            – monthly totals per employee
-- ============================================================

-- ========================
-- COMMISSION RATES
-- ========================
-- employee_id null  = applies to all employees (business default)
-- service_id  null  = applies to all services
-- Specificity order: (employee, service) > (employee) > (service) > (default)
create table public.commission_rates (
  id            uuid primary key default uuid_generate_v4(),
  business_id   uuid not null references public.businesses(id) on delete cascade,
  employee_id   uuid references public.employees(id) on delete cascade,
  service_id    uuid references public.services(id) on delete cascade,
  rate_pct      numeric(5,2) not null default 0 check (rate_pct >= 0 and rate_pct <= 100),
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  unique (business_id, employee_id, service_id)
);

-- ========================
-- COMMISSIONS
-- ========================
create table public.commissions (
  id               uuid primary key default uuid_generate_v4(),
  business_id      uuid not null references public.businesses(id) on delete cascade,
  employee_id      uuid not null references public.employees(id) on delete cascade,
  transaction_id   uuid references public.transactions(id) on delete set null,
  service_id       uuid references public.services(id) on delete set null,
  base_amount      numeric(10,2) not null default 0,
  rate_pct         numeric(5,2) not null default 0,
  commission_value numeric(10,2) not null default 0,
  period           date not null default current_date,
  status           text not null default 'pending'
                     check (status in ('pending','paid','cancelled')),
  source           text not null default 'auto'
                     check (source in ('auto','manual')),
  notes            text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (transaction_id)
);

-- ========================
-- RATE RESOLUTION
-- ========================
create or replace function public.resolve_commission_rate(
  p_business_id uuid,
  p_employee_id uuid,
  p_service_id  uuid
)
returns numeric
language sql stable security definer as $$
  select coalesce(
    (select rate_pct from public.commission_rates
      where business_id = p_business_id and is_active
        and employee_id = p_employee_id and service_id = p_service_id
      limit 1),
    (select rate_pct from public.commission_rates
      where business_id = p_business_id and is_active
        and employee_id = p_employee_id and service_id is null
      limit 1),
    (select rate_pct from public.commission_rates
      where business_id = p_business_id and is_active
        and employee_id is null and service_id = p_service_id
      limit 1),
    (select rate_pct from public.commission_rates
      where business_id = p_business_id and is_active
        and employee_id is null and service_id is null
      limit 1),
    0
  )
$$;

-- ========================
-- AUTO-COMMISSION (idempotent per transaction)
-- ========================
create or replace function public.ensure_commission_for_transaction(p_tx_id uuid)
returns void
language plpgsql security definer as $$
declare
  v_tx public.transactions%rowtype;
  v_rate numeric;
begin
  select * into v_tx from public.transactions where id = p_tx_id;
  if not found then return; end if;
  if v_tx.status <> 'completed' or v_tx.employee_id is null then return; end if;

  v_rate := public.resolve_commission_rate(v_tx.business_id, v_tx.employee_id, null);
  insert into public.commissions (
    business_id, employee_id, transaction_id, base_amount, rate_pct, commission_value, period, source
  ) values (
    v_tx.business_id,
    v_tx.employee_id,
    v_tx.id,
    v_tx.amount,
    v_rate,
    round(v_tx.amount * v_rate / 100.0, 2),
    (v_tx.created_at at time zone 'UTC')::date,
    'auto'
  )
  on conflict (transaction_id) do nothing;
end
$$;

create or replace function public.handle_transaction_commission()
returns trigger
language plpgsql security definer as $$
begin
  perform public.ensure_commission_for_transaction(new.id);
  return new;
end
$$;

create trigger trg_transaction_commission
  after insert on public.transactions
  for each row execute function public.handle_transaction_commission();

-- Also handle status transitions (pending -> completed, completed -> refunded)
create or replace function public.handle_transaction_commission_update()
returns trigger
language plpgsql security definer as $$
begin
  if new.status = 'completed' and old.status <> 'completed' then
    perform public.ensure_commission_for_transaction(new.id);
  elsif new.status = 'refunded' and old.status <> 'refunded' then
    update public.commissions set status = 'cancelled', updated_at = now()
     where transaction_id = new.id and status <> 'cancelled';
  end if;
  return new;
end
$$;

create trigger trg_transaction_commission_update
  after update on public.transactions
  for each row execute function public.handle_transaction_commission_update();

-- ========================
-- MONTHLY REPORT
-- ========================
create or replace function public.commission_report(
  p_business_id uuid,
  p_month_start date,
  p_month_end   date
)
returns table (
  employee_id      uuid,
  employee_name    text,
  transactions     integer,
  base_amount      numeric,
  commission_value numeric,
  paid_value       numeric
)
language sql stable security definer as $$
  select
    c.employee_id,
    coalesce(e.name, '—') as employee_name,
    count(distinct c.transaction_id)::integer as transactions,
    coalesce(sum(c.base_amount), 0) as base_amount,
    coalesce(sum(c.commission_value), 0) as commission_value,
    coalesce(sum(case when c.status = 'paid' then c.commission_value else 0 end), 0) as paid_value
  from public.commissions c
  left join public.employees e on e.id = c.employee_id
  where c.business_id = p_business_id
    and c.period between p_month_start and p_month_end
    and c.status <> 'cancelled'
  group by c.employee_id, e.name
  order by commission_value desc
$$;

-- ========================
-- INDEXES
-- ========================
create index idx_commission_rates_business on public.commission_rates(business_id);
create index idx_commissions_business on public.commissions(business_id);
create index idx_commissions_period on public.commissions(business_id, period);
create index idx_commissions_employee on public.commissions(employee_id);

-- ========================
-- TABLE GRANTS
-- ========================
-- Commission data is internal payroll: no anon grant (an unauthenticated
-- visitor must never read rates/earnings); tenants are fenced by the RLS
-- policies below.
GRANT ALL ON TABLE public.commission_rates TO authenticated;
GRANT ALL ON TABLE public.commissions TO authenticated;

-- ========================
-- ROW LEVEL SECURITY
-- ========================
alter table public.commission_rates enable row level security;
alter table public.commissions enable row level security;

create policy "tenant_access_commission_rates" on public.commission_rates
  for all using (business_id in (select public.my_business_ids()));

create policy "tenant_access_commissions" on public.commissions
  for all using (business_id in (select public.my_business_ids()));
