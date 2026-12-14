'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { CalendarDays, Clock, UserCheck, UserX } from 'lucide-react'

interface Employee {
  id: string
  name: string
  role: string | null
  is_active: boolean
  avatar_url: string | null
}

interface Appointment {
  id: string
  employee_id: string | null
  starts_at: string
  ends_at: string
  status: string
  price: number | null
}

interface TimeOff {
  id: string
  employee_id: string
  type: string
  start_date: string
  end_date: string
  is_confirmed: boolean
}

interface BusinessHour {
  day_of_week: number
  is_open: boolean
  open_time: string | null
  close_time: string | null
  break_start: string | null
  break_end: string | null
}

interface Props {
  businessId: string
  employees: Employee[]
  todayAppointments: Appointment[]
  weekAppointments: Appointment[]
  timeOffs: TimeOff[]
  businessHours: BusinessHour[]
  todayStr: string
  weekStartStr: string
  weekEndStr: string
}

type Tab = 'today' | 'week'

export function OccupancyTabs({
  employees,
  todayAppointments,
  weekAppointments,
  timeOffs,
  businessHours,
  todayStr,
  weekStartStr,
  weekEndStr,
}: Props) {
  const t = useTranslations('occupancy')
  const [tab, setTab] = useState<Tab>('today')

  const activeEmployees = employees.filter(e => e.is_active)

  function getEmployeeAppointments(empId: string, dateStr: string): Appointment[] {
    return (tab === 'today' ? todayAppointments : weekAppointments).filter(
      a => a.employee_id === empId && a.starts_at.startsWith(dateStr)
    )
  }

  function getWeekAppointments(empId: string): Appointment[] {
    return weekAppointments.filter(a => a.employee_id === empId)
  }

  function isOnTimeOff(empId: string, dateStr: string): boolean {
    return timeOffs.some(
      to =>
        to.employee_id === empId &&
        to.is_confirmed &&
        to.start_date <= dateStr &&
        to.end_date >= dateStr
    )
  }

  function getBusinessHoursForDate(dateStr: string): BusinessHour | null {
    const dayOfWeek = new Date(dateStr + 'T12:00:00').getDay()
    return businessHours.find(bh => bh.day_of_week === dayOfWeek) ?? null
  }

  function calcOccupancyPct(empId: string): number | null {
    const dateStr = tab === 'today' ? todayStr : weekStartStr
    const bh = getBusinessHoursForDate(dateStr)
    if (!bh || !bh.is_open || !bh.open_time || !bh.close_time) return null

    const openMin = timeToMinutes(bh.open_time)
    const closeMin = timeToMinutes(bh.close_time)
    let workMinutes = closeMin - openMin

    // Subtract break
    if (bh.break_start && bh.break_end) {
      workMinutes -= timeToMinutes(bh.break_end) - timeToMinutes(bh.break_start)
    }

    if (workMinutes <= 0) return null

    const appts = tab === 'today'
      ? todayAppointments.filter(a => a.employee_id === empId)
      : weekAppointments.filter(a => a.employee_id === empId)

    const bookedMinutes = appts.reduce((sum, a) => {
      const start = new Date(a.starts_at)
      const end = new Date(a.ends_at)
      return sum + Math.max(0, (end.getTime() - start.getTime()) / 60000)
    }, 0)

    return Math.min(100, Math.round((bookedMinutes / workMinutes) * 100))
  }

  function timeToMinutes(time: string): number {
    const [h, m] = time.split(':').map(Number)
    return h * 60 + m
  }

  function occupancyColor(pct: number | null): string {
    if (pct === null) return 'bg-gray-100 text-gray-500'
    if (pct >= 80) return 'bg-green-100 text-green-700'
    if (pct >= 50) return 'bg-yellow-100 text-yellow-700'
    return 'bg-red-100 text-red-700'
  }

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex gap-1 border-b border-gray-200">
        {(['today', 'week'] as Tab[]).map(tabKey => (
          <button
            key={tabKey}
            onClick={() => setTab(tabKey)}
            className={`px-4 py-2 text-sm font-medium rounded-t-md transition-colors ${
              tab === tabKey
                ? 'bg-white text-gray-900 border border-b-0 border-gray-200'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {t(`tabs.${tabKey}`)}
          </button>
        ))}
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <UserCheck className="h-4 w-4" />
            {t('activeEmployees')}
          </div>
          <p className="mt-1 text-2xl font-bold text-gray-900">{activeEmployees.length}</p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <CalendarDays className="h-4 w-4" />
            {t('appointments')}
          </div>
          <p className="mt-1 text-2xl font-bold text-gray-900">
            {tab === 'today' ? todayAppointments.length : weekAppointments.length}
          </p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <UserX className="h-4 w-4" />
            {t('onTimeOff')}
          </div>
          <p className="mt-1 text-2xl font-bold text-gray-900">
            {timeOffs.filter(to => to.is_confirmed).length}
          </p>
        </div>
      </div>

      {/* Employee occupancy table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('employee')}</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('role')}</th>
              <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">{t('appointments')}</th>
              <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">{t('status')}</th>
              <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">{t('occupancy')}</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {activeEmployees.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                  {t('empty')}
                </td>
              </tr>
            )}
            {activeEmployees.map(emp => {
              const onTimeOff = tab === 'today'
                ? isOnTimeOff(emp.id, todayStr)
                : timeOffs.some(to => to.employee_id === emp.id && to.is_confirmed)
              const apptCount = tab === 'today'
                ? todayAppointments.filter(a => a.employee_id === emp.id).length
                : weekAppointments.filter(a => a.employee_id === emp.id).length
              const pct = onTimeOff ? null : calcOccupancyPct(emp.id)

              return (
                <tr key={emp.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{emp.name}</td>
                  <td className="px-4 py-3 text-gray-500">{emp.role ?? '—'}</td>
                  <td className="px-4 py-3 text-center">{apptCount}</td>
                  <td className="px-4 py-3 text-center">
                    {onTimeOff ? (
                      <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-orange-100 text-orange-700">
                        {t('onTimeOff')}
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-green-100 text-green-700">
                        {t('available')}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {pct !== null ? (
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${occupancyColor(pct)}`}>
                        {pct}%
                      </span>
                    ) : (
                      <span className="text-gray-400 text-sm">—</span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
