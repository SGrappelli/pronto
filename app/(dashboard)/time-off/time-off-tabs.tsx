'use client'

import { useCallback, useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { createClient } from '@/lib/supabase/client'
import { Plus, Trash2, CheckCircle, XCircle, CalendarDays } from 'lucide-react'

interface Employee {
  id: string
  name: string
  role: string | null
  is_active: boolean
}

interface TimeOffRow {
  id: string
  employee_id: string
  type: 'vacation' | 'sick' | 'personal' | 'unpaid' | 'other'
  start_date: string
  end_date: string
  reason: string | null
  is_confirmed: boolean
  created_at: string
}

interface Props {
  businessId: string
  employees: Employee[]
  initialTimeOffs: TimeOffRow[]
}

type Tab = 'list' | 'upcoming'

export function TimeOffTabs({ businessId, employees, initialTimeOffs }: Props) {
  const t = useTranslations('timeOff')
  const supabase = createClient()
  const [tab, setTab] = useState<Tab>('list')
  const [rows, setRows] = useState<TimeOffRow[]>(initialTimeOffs)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Form state
  const [showForm, setShowForm] = useState(false)
  const [formEmployee, setFormEmployee] = useState('')
  const [formType, setFormType] = useState<'vacation' | 'sick' | 'personal' | 'unpaid' | 'other'>('vacation')
  const [formStart, setFormStart] = useState('')
  const [formEnd, setFormEnd] = useState('')
  const [formReason, setFormReason] = useState('')

  const refresh = useCallback(async () => {
    const { data, error: err } = await supabase
      .from('time_off')
      .select('id, employee_id, type, start_date, end_date, reason, is_confirmed, created_at')
      .eq('business_id', businessId)
      .order('start_date', { ascending: false })
    if (err) setError(err.message)
    else setRows(data ?? [])
  }, [supabase, businessId])

  // Load data once after mount, via a deferred call to avoid synchronous
  // setState inside the effect body (react-hooks/set-state-in-effect).
  useEffect(() => {
    const id = window.setTimeout(() => { refresh() }, 0)
    return () => window.clearTimeout(id)
  }, [refresh])

  const handleAdd = async () => {
    if (!formEmployee || !formStart || !formEnd) return
    setLoading(true)
    setError(null)
    const { error: err } = await supabase.from('time_off').insert({
      business_id: businessId,
      employee_id: formEmployee,
      type: formType,
      start_date: formStart,
      end_date: formEnd,
      reason: formReason || null,
    })
    setLoading(false)
    if (err) { setError(err.message); return }
    setShowForm(false)
    setFormEmployee('')
    setFormType('vacation')
    setFormStart('')
    setFormEnd('')
    setFormReason('')
    await refresh()
  }

  const handleDelete = async (id: string) => {
    setLoading(true)
    const { error: err } = await supabase.from('time_off').delete().eq('id', id)
    setLoading(false)
    if (err) { setError(err.message); return }
    await refresh()
  }

  const handleToggleConfirm = async (row: TimeOffRow) => {
    setLoading(true)
    const { error: err } = await supabase
      .from('time_off')
      .update({ is_confirmed: !row.is_confirmed })
      .eq('id', row.id)
    setLoading(false)
    if (err) { setError(err.message); return }
    await refresh()
  }

  const employeeName = (id: string) => employees.find(e => e.id === id)?.name ?? '—'

  const typeLabel = (type: string) => {
    const map: Record<string, string> = {
      vacation: t('types.vacation'),
      sick: t('types.sick'),
      personal: t('types.personal'),
      unpaid: t('types.unpaid'),
      other: t('types.other'),
    }
    return map[type] ?? type
  }

  const upcoming = rows.filter(r => {
    const end = new Date(r.end_date)
    const now = new Date()
    return end >= now
  })

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex gap-2 border-b">
        {(['list', 'upcoming'] as Tab[]).map(tabKey => (
          <button
            key={tabKey}
            onClick={() => setTab(tabKey)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              tab === tabKey
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {t(`tabs.${tabKey}`)}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Add button */}
      <div className="flex justify-end">
        <button
          onClick={() => setShowForm(!showForm)}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          {t('add')}
        </button>
      </div>

      {/* Form */}
      {showForm && (
        <div className="rounded-lg border bg-white p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('employee')}</label>
              <select
                value={formEmployee}
                onChange={e => setFormEmployee(e.target.value)}
                className="w-full rounded-lg border px-3 py-2 text-sm"
              >
                <option value="">{t('selectEmployee')}</option>
                {employees.filter(e => e.is_active).map(e => (
                  <option key={e.id} value={e.id}>{e.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('type')}</label>
              <select
                value={formType}
                onChange={e => setFormType(e.target.value as any)}
                className="w-full rounded-lg border px-3 py-2 text-sm"
              >
                <option value="vacation">{t('types.vacation')}</option>
                <option value="sick">{t('types.sick')}</option>
                <option value="personal">{t('types.personal')}</option>
                <option value="unpaid">{t('types.unpaid')}</option>
                <option value="other">{t('types.other')}</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('startDate')}</label>
              <input
                type="date"
                value={formStart}
                onChange={e => setFormStart(e.target.value)}
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('endDate')}</label>
              <input
                type="date"
                value={formEnd}
                onChange={e => setFormEnd(e.target.value)}
                min={formStart}
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('reason')}</label>
              <input
                type="text"
                value={formReason}
                onChange={e => setFormReason(e.target.value)}
                placeholder={t('reasonPlaceholder')}
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setShowForm(false)}
              className="rounded-lg border px-4 py-2 text-sm text-gray-600 hover:bg-gray-50"
            >
              {t('cancel')}
            </button>
            <button
              onClick={handleAdd}
              disabled={loading || !formEmployee || !formStart || !formEnd}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {t('save')}
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase">
            <tr>
              <th className="px-4 py-3">{t('employee')}</th>
              <th className="px-4 py-3">{t('type')}</th>
              <th className="px-4 py-3">{t('period')}</th>
              <th className="px-4 py-3">{t('reason')}</th>
              <th className="px-4 py-3">{t('status')}</th>
              <th className="px-4 py-3 text-right">{t('actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {(tab === 'upcoming' ? upcoming : rows).map(row => (
              <tr key={row.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{employeeName(row.employee_id)}</td>
                <td className="px-4 py-3">
                  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                    row.type === 'vacation' ? 'bg-blue-100 text-blue-700' :
                    row.type === 'sick' ? 'bg-red-100 text-red-700' :
                    row.type === 'personal' ? 'bg-purple-100 text-purple-700' :
                    'bg-gray-100 text-gray-700'
                  }`}>
                    {typeLabel(row.type)}
                  </span>
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  {new Date(row.start_date).toLocaleDateString()} — {new Date(row.end_date).toLocaleDateString()}
                </td>
                <td className="px-4 py-3 text-gray-500">{row.reason || '—'}</td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => handleToggleConfirm(row)}
                    disabled={loading}
                    className={`inline-flex items-center gap-1 text-xs font-medium ${
                      row.is_confirmed ? 'text-green-600' : 'text-yellow-600'
                    }`}
                  >
                    {row.is_confirmed ? <CheckCircle className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                    {row.is_confirmed ? t('confirmed') : t('pending')}
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => handleDelete(row.id)}
                    disabled={loading}
                    className="text-red-500 hover:text-red-700 disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
            {(tab === 'upcoming' ? upcoming : rows).length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-400">
                  <CalendarDays className="mx-auto mb-2 h-8 w-8" />
                  {t('empty')}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
