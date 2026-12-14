import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { Header } from '@/components/layout/header'
import { getTranslations } from 'next-intl/server'
import { CommissionsTabs } from './commissions-tabs'
import { getAuthUser } from '@/lib/auth-user'

export default async function CommissionsPage() {
  const supabase = await createClient()
  const t = await getTranslations('commissions')
  const user = await getAuthUser()
  if (!user) redirect('/login')

  const { data: business } = await supabase
    .from('businesses')
    .select('id, name, slug, currency')
    .eq('owner_id', user.id)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle()

  if (!business) redirect('/onboarding')

  const [
    { data: employees },
    { data: services },
    { data: rates },
  ] = await Promise.all([
    supabase
      .from('employees')
      .select('id, name, role, is_active')
      .eq('business_id', business.id)
      .order('name'),
    supabase
      .from('services')
      .select('id, name, price, is_active')
      .eq('business_id', business.id)
      .order('name'),
    supabase
      .from('commission_rates')
      .select('id, employee_id, service_id, rate_pct, is_active')
      .eq('business_id', business.id)
      .order('created_at', { ascending: false }),
  ])

  return (
    <>
      <Header title={t('title')} />
      <CommissionsTabs
        businessId={business.id}
        currency={business.currency ?? 'USD'}
        employees={employees ?? []}
        services={services ?? []}
        initialRates={rates ?? []}
      />
    </>
  )
}
