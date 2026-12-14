import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { Header } from '@/components/layout/header'
import { getTranslations } from 'next-intl/server'
import { OccupancyTabs } from './occupancy-tabs'
import { getAuthUser } from '@/lib/auth-user'
import { isoDayOffset } from '@/lib/date-window'

export default async function OccupancyPage() {
  const supabase = await createClient()
  const t = await getTranslations('occupancy')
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

  const todayStr = new Date().toISOString().slice(0, 10)
  const weekStart = new Date()
  weekStart.setDate(weekStart.getDate() - weekStart.getDay() + 1) // Monday
  const weekEnd = new Date(weekStart)
  weekEnd.setDate(weekEnd.getDate() + 6) // Sunday
  const weekStartStr = weekStart.toISOString().slice(0, 10)
  const weekEndStr = weekEnd.toISOString().slice(0, 10)

  const [
    { data: employees },
    { data: todayAppointments },
    { data: weekAppointments },
    { data: timeOffs },
    { data: businessHours },
  ] = await Promise.all([
    supabase
      .from('employees')
      .select('id, name, role, is_active, avatar_url')
      .eq('business_id', business.id)
      .order('name'),
    supabase
      .from('appointments')
      .select('id, employee_id, starts_at, ends_at, status, price')
      .eq('business_id', business.id)
      .gte('starts_at', todayStr)
      .lt('starts_at', isoDayOffset(1))
      .in('status', ['pending', 'confirmed', 'completed']),
    supabase
      .from('appointments')
      .select('id, employee_id, starts_at, ends_at, status, price')
      .eq('business_id', business.id)
      .gte('starts_at', weekStartStr)
      .lte('starts_at', weekEndStr)
      .in('status', ['pending', 'confirmed', 'completed']),
    supabase
      .from('time_off')
      .select('id, employee_id, type, start_date, end_date, is_confirmed')
      .eq('business_id', business.id)
      .gte('start_date', todayStr)
      .lte('end_date', weekEndStr),
    supabase
      .from('business_hours')
      .select('day_of_week, is_open, open_time, close_time, break_start, break_end')
      .eq('business_id', business.id),
  ])

  return (
    <>
      <Header title={t('title')} />
      <OccupancyTabs
        businessId={business.id}
        employees={employees ?? []}
        todayAppointments={todayAppointments ?? []}
        weekAppointments={weekAppointments ?? []}
        timeOffs={timeOffs ?? []}
        businessHours={businessHours ?? []}
        todayStr={todayStr}
        weekStartStr={weekStartStr}
        weekEndStr={weekEndStr}
      />
    </>
  )
}
