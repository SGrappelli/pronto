import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { Header } from '@/components/layout/header'
import { getTranslations } from 'next-intl/server'
import { TimeOffTabs } from './time-off-tabs'
import { getAuthUser } from '@/lib/auth-user'

export default async function TimeOffPage() {
  const supabase = await createClient()
  const t = await getTranslations('timeOff')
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
    { data: timeOffs },
  ] = await Promise.all([
    supabase
      .from('employees')
      .select('id, name, role, is_active')
      .eq('business_id', business.id)
      .order('name'),
    supabase
      .from('time_off')
      .select('id, employee_id, type, start_date, end_date, reason, is_confirmed, created_at')
      .eq('business_id', business.id)
      .order('start_date', { ascending: false }),
  ])

  return (
    <>
      <Header title={t('title')} />
      <TimeOffTabs
        businessId={business.id}
        employees={employees ?? []}
        initialTimeOffs={timeOffs ?? []}
      />
    </>
  )
}
