-- 041_revenue_report.sql
-- Relatório de Faturamento por período (views para exportação CSV)
--
--   * v_revenue_monthly     – monthly revenue summary
--   * v_revenue_daily       – daily revenue breakdown
--   * v_revenue_by_service  – revenue per service (via appointment link)
--   * v_revenue_by_employee – revenue per employee
--
-- Schema real: transactions.amount (numeric), sem transaction_items;
-- o serviço vem de appointments.service_id quando a transação tem vínculo.

-- Monthly revenue summary
create or replace view public.v_revenue_monthly with (security_invoker = true) as
select
  t.business_id,
  to_char(t.created_at, 'YYYY-MM') as period,
  count(*) as total_transactions,
  coalesce(sum(t.amount), 0) as gross_revenue,
  0::numeric as total_discounts,
  coalesce(sum(t.amount), 0) as net_revenue,
  coalesce(avg(t.amount), 0) as avg_ticket,
  count(distinct t.client_id) as unique_clients
from public.transactions t
where t.status = 'completed'
group by t.business_id, to_char(t.created_at, 'YYYY-MM')
order by period desc;

-- Daily revenue breakdown (last 90 days)
create or replace view public.v_revenue_daily with (security_invoker = true) as
select
  t.business_id,
  to_char(t.created_at, 'YYYY-MM-DD') as day,
  count(*) as transactions,
  coalesce(sum(t.amount), 0) as gross_revenue,
  0::numeric as discounts,
  coalesce(sum(t.amount), 0) as net_revenue,
  coalesce(avg(t.amount), 0) as avg_ticket
from public.transactions t
where t.status = 'completed'
  and t.created_at >= now() - interval '90 days'
group by t.business_id, to_char(t.created_at, 'YYYY-MM-DD')
order by day desc;

-- Revenue by service (monthly)
create or replace view public.v_revenue_by_service with (security_invoker = true) as
select
  t.business_id,
  to_char(t.created_at, 'YYYY-MM') as period,
  s.id as service_id,
  s.name as service_name,
  count(*) as times_sold,
  coalesce(sum(t.amount), 0) as revenue
from public.transactions t
left join public.appointments a on a.id = t.appointment_id
left join public.services s on s.id = a.service_id
where t.status = 'completed'
group by t.business_id, to_char(t.created_at, 'YYYY-MM'), s.id, s.name
order by period desc, revenue desc;

-- Revenue by employee (monthly)
create or replace view public.v_revenue_by_employee with (security_invoker = true) as
select
  t.business_id,
  to_char(t.created_at, 'YYYY-MM') as period,
  e.id as employee_id,
  e.name as employee_name,
  count(*) as transactions,
  coalesce(sum(t.amount), 0) as revenue
from public.transactions t
left join public.employees e on e.id = t.employee_id
where t.status = 'completed'
group by t.business_id, to_char(t.created_at, 'YYYY-MM'), e.id, e.name
order by period desc, revenue desc;

-- Revenue data is internal: the dashboard reads these views as authenticated
-- tenants (security_invoker above keeps RLS in force); no anon grant.
GRANT SELECT ON TABLE public.v_revenue_monthly TO authenticated;
GRANT SELECT ON TABLE public.v_revenue_daily TO authenticated;
GRANT SELECT ON TABLE public.v_revenue_by_service TO authenticated;
GRANT SELECT ON TABLE public.v_revenue_by_employee TO authenticated;