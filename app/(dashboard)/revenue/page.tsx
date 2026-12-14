import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { Header } from '@/components/layout/header'
import { getTranslations } from 'next-intl/server'
import { RevenueTabs } from './revenue-tabs'
import { getAuthUser } from '@/lib/auth-user'

export default async function RevenuePage() {
  const supabase = await createClient()
  const t = await getTranslations('revenue')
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
  ])

  return (
    <>
      <Header title={t('title')} />
      <RevenueTabs
        businessId={business.id}
        currency={business.currency ?? 'BRL'}
        employees={employees ?? []}
        services={services ?? []}
      />
    </>
  )
}
