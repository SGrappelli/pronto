'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { createClient } from '@/lib/supabase/client'
import { Plus, Trash2, ChevronLeft, ChevronRight } from 'lucide-react'

interface Employee {
  id: string
  name: string
  role: string | null
  is_active: boolean
}

interface Service {
  id: string
  name: string
  price: number | null
  is_active: boolean
}

interface Rate {
  id: string
  employee_id: string | null
  service_id: string | null
  rate_pct: number
  is_active: boolean
}

interface CommissionRow {
  id: string
  employee_id: string
  base_amount: number
  commission_value: number
  status: 'pending' | 'paid' | 'cancelled'
  source: 'auto' | 'manual'
  period: string
}

interface Props {
  businessId: string
  currency: string
  employees: Employee[]
  services: Service[]
  initialRates: Rate[]
}

type Tab = 'rates' | 'report'

export function CommissionsTabs({ businessId, currency, employees, services, initialRates }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>('rates')
  const t = useTranslations('commissions')

  return (
    <>
      {/* Tab bar */}
      <div className="flex gap-0 border-b border-gray-200 mb-5">
        {(['rates', 'report'] as Tab[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              activeTab === tab
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {t(`tabs.${tab}`)}
          </button>
        ))}
      </div>

      {activeTab === 'rates' ? (
        <RatesTab
          businessId={businessId}
          employees={employees}
          services={services}
          initialRates={initialRates}
        />
      ) : (
        <ReportTab businessId={businessId} currency={currency} employees={employees} />
      )}
    </>
  )
}

// ========================
// RATES TAB
// ========================

function RatesTab({
  businessId,
  employees,
  services,
  initialRates,
}: {
  businessId: string
  employees: Employee[]
  services: Service[]
  initialRates: Rate[]
}) {
  const t = useTranslations('commissions')
  const supabase = createClient()
  const [rates, setRates] = useState<Rate[]>(initialRates)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // New rate form
  const [newEmployee, setNewEmployee] = useState('')
  const [newService, setNewService] = useState('')
  const [newRate, setNewRate] = useState('')

  const employeeName = useCallback(
    (id: string | null) =>
      id ? employees.find((e) => e.id === id)?.name ?? '—' : t('rates.allEmployees'),
    [employees, t]
  )
  const serviceName = useCallback(
    (id: string | null) =>
      id ? services.find((s) => s.id === id)?.name ?? '—' : t('rates.allServices'),
    [services, t]
  )

  async function refresh() {
    const { data } = await supabase
      .from('commission_rates')
      .select('id, employee_id, service_id, rate_pct, is_active')
      .eq('business_id', businessId)
      .order('created_at', { ascending: false })
    if (data) setRates(data as Rate[])
  }

  async function handleAdd() {
    const pct = parseFloat(newRate)
    if (isNaN(pct) || pct < 0 || pct > 100) {
      setError(t('rates.invalidRate'))
      return
    }
    setSaving(true)
    setError(null)
    const { error: err } = await supabase.from('commission_rates').insert({
      business_id: businessId,
      employee_id: newEmployee || null,
      service_id: newService || null,
      rate_pct: pct,
      is_active: true,
    })
    setSaving(false)
    if (err) {
      setError(err.message)
      return
    }
    setNewRate('')
    setNewEmployee('')
    setNewService('')
    await refresh()
  }

  async function handleToggleActive(rate: Rate) {
    await supabase
      .from('commission_rates')
      .update({ is_active: !rate.is_active })
      .eq('id', rate.id)
    setRates((prev) =>
      prev.map((r) => (r.id === rate.id ? { ...r, is_active: !r.is_active } : r))
    )
  }

  async function handleDelete(rate: Rate) {
    await supabase.from('commission_rates').delete().eq('id', rate.id)
    setRates((prev) => prev.filter((r) => r.id !== rate.id))
  }

  return (
    <div className="space-y-5">
      {/* Add rate form */}
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <h3 className="text-sm font-semibold text-gray-900 mb-3">{t('rates.addRate')}</h3>
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs text-gray-500">{t('rates.employee')}</label>
            <select
              value={newEmployee}
              onChange={(e) => setNewEmployee(e.target.value)}
              className="border border-gray-300 rounded-md px-3 py-1.5 text-sm min-w-40"
            >
              <option value="">{t('rates.allEmployees')}</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-gray-500">{t('rates.service')}</label>
            <select
              value={newService}
              onChange={(e) => setNewService(e.target.value)}
              className="border border-gray-300 rounded-md px-3 py-1.5 text-sm min-w-40"
            >
              <option value="">{t('rates.allServices')}</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-gray-500">{t('rates.ratePct')}</label>
            <input
              type="number"
              min="0"
              max="100"
              step="0.5"
              value={newRate}
              onChange={(e) => setNewRate(e.target.value)}
              placeholder="10"
              className="border border-gray-300 rounded-md px-3 py-1.5 text-sm w-24"
            />
          </div>
          <button
            onClick={handleAdd}
            disabled={saving}
            className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium px-4 py-2 rounded-md transition-colors"
          >
            <Plus className="w-4 h-4" />
            {t('rates.add')}
          </button>
        </div>
        {error && <p className="text-sm text-red-600 mt-2">{error}</p>}
      </div>

      {/* Rates table */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
              <th className="px-4 py-3">{t('rates.employee')}</th>
              <th className="px-4 py-3">{t('rates.service')}</th>
              <th className="px-4 py-3 text-right">{t('rates.ratePct')}</th>
              <th className="px-4 py-3">{t('rates.status')}</th>
              <th className="px-4 py-3 text-right">{t('rates.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {rates.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                  {t('rates.empty')}
                </td>
              </tr>
            )}
            {rates.map((r) => (
              <tr key={r.id} className="border-b border-gray-100 last:border-0">
                <td className="px-4 py-3 text-gray-900">{employeeName(r.employee_id)}</td>
                <td className="px-4 py-3 text-gray-900">{serviceName(r.service_id)}</td>
                <td className="px-4 py-3 text-right font-medium text-gray-900">
                  {r.rate_pct}%
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => handleToggleActive(r)}
                    className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                      r.is_active
                        ? 'bg-green-100 text-green-700 hover:bg-green-200'
                        : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                    }`}
                  >
                    {r.is_active ? t('rates.active') : t('rates.inactive')}
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => handleDelete(r)}
                    className="p-1.5 text-gray-400 hover:text-red-600 transition-colors"
                    title={t('rates.delete')}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ========================
// REPORT TAB
// ========================

function ReportTab({
  businessId,
  currency,
  employees,
}: {
  businessId: string
  currency: string
  employees: Employee[]
}) {
  const t = useTranslations('commissions')
  const supabase = createClient()

  const [month, setMonth] = useState(() => {
    const d = new Date()
    return { year: d.getFullYear(), month: d.getMonth() }
  })
  const [rows, setRows] = useState<CommissionRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const monthStart = useMemo(() => {
    const d = new Date(month.year, month.month, 1)
    return d.toISOString().slice(0, 10)
  }, [month])
  const monthEnd = useMemo(() => {
    const d = new Date(month.year, month.month + 1, 0)
    return d.toISOString().slice(0, 10)
  }, [month])

  const monthLabel = useMemo(() => {
    return new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' }).format(
      new Date(month.year, month.month, 1)
    )
  }, [month])

  const fmt = useMemo(
    () =>
      new Intl.NumberFormat('en', { style: 'currency', currency }).format,
    [currency]
  )

  async function load() {
    setLoading(true)
    setError(null)
    const { data, error: err } = await supabase
      .from('commissions')
      .select('id, employee_id, base_amount, commission_value, status, source, period')
      .eq('business_id', businessId)
      .gte('period', monthStart)
      .lte('period', monthEnd)
      .order('period', { ascending: false })
    if (err) {
      setError(err.message)
      setRows([])
    } else {
      setRows((data ?? []) as CommissionRow[])
    }
    setLoading(false)
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monthStart, monthEnd])

  async function handleStatus(row: CommissionRow, status: string) {
    await supabase.from('commissions').update({ status }).eq('id', row.id)
    setRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, status: status as CommissionRow['status'] } : r)))
  }

  // Aggregate per employee
  const summary = useMemo(() => {
    const map = new Map<string, { tx: number; base: number; commission: number; paid: number; pending: number; cancelled: number }>()
    for (const r of rows) {
      const s = map.get(r.employee_id) ?? { tx: 0, base: 0, commission: 0, paid: 0, pending: 0, cancelled: 0 }
      s.tx += 1
      s.base += Number(r.base_amount)
      s.commission += Number(r.commission_value)
      if (r.status === 'paid') s.paid += Number(r.commission_value)
      else if (r.status === 'pending') s.pending += Number(r.commission_value)
      else s.cancelled += Number(r.commission_value)
      map.set(r.employee_id, s)
    }
    return map
  }, [rows])

  const totals = useMemo(() => {
    let tx = 0, base = 0, commission = 0
    for (const s of summary.values()) {
      tx += s.tx
      base += s.base
      commission += s.commission
    }
    return { tx, base, commission }
  }, [summary])

  function shiftMonth(delta: number) {
    setMonth((m) => {
      const d = new Date(m.year, m.month + delta, 1)
      return { year: d.getFullYear(), month: d.getMonth() }
    })
  }

  const employeeName = (id: string) => employees.find((e) => e.id === id)?.name ?? '—'

  return (
    <div className="space-y-5">
      {/* Month navigation */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={() => shiftMonth(-1)}
            className="p-1.5 border border-gray-300 rounded-md text-gray-500 hover:bg-gray-50 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-semibold text-gray-900 min-w-36 text-center">
            {monthLabel}
          </span>
          <button
            onClick={() => shiftMonth(1)}
            className="p-1.5 border border-gray-300 rounded-md text-gray-500 hover:bg-gray-50 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <div className="text-sm text-gray-500">
          {t('report.totalTx')}: <span className="font-medium text-gray-900">{totals.tx}</span>
          <span className="mx-2">·</span>
          {t('report.totalCommission')}: <span className="font-medium text-gray-900">{fmt(totals.commission)}</span>
        </div>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {/* Per-employee summary */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
              <th className="px-4 py-3">{t('report.employee')}</th>
              <th className="px-4 py-3 text-right">{t('report.transactions')}</th>
              <th className="px-4 py-3 text-right">{t('report.baseAmount')}</th>
              <th className="px-4 py-3 text-right">{t('report.commission')}</th>
              <th className="px-4 py-3 text-right">{t('report.paid')}</th>
              <th className="px-4 py-3 text-right">{t('report.pending')}</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-400">
                  …
                </td>
              </tr>
            )}
            {!loading && summary.size === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-400">
                  {t('report.empty')}
                </td>
              </tr>
            )}
            {[...summary.entries()]
              .sort((a, b) => b[1].commission - a[1].commission)
              .map(([empId, s]) => (
                <tr key={empId} className="border-b border-gray-100 last:border-0">
                  <td className="px-4 py-3 font-medium text-gray-900">{employeeName(empId)}</td>
                  <td className="px-4 py-3 text-right text-gray-900">{s.tx}</td>
                  <td className="px-4 py-3 text-right text-gray-900">{fmt(s.base)}</td>
                  <td className="px-4 py-3 text-right font-semibold text-gray-900">{fmt(s.commission)}</td>
                  <td className="px-4 py-3 text-right text-green-700">{fmt(s.paid)}</td>
                  <td className="px-4 py-3 text-right text-amber-600">{fmt(s.pending)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {/* Detail rows */}
      {!loading && rows.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                <th className="px-4 py-3">{t('report.date')}</th>
                <th className="px-4 py-3">{t('report.employee')}</th>
                <th className="px-4 py-3 text-right">{t('report.baseAmount')}</th>
                <th className="px-4 py-3 text-right">{t('report.commission')}</th>
                <th className="px-4 py-3">{t('report.source')}</th>
                <th className="px-4 py-3">{t('report.status')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-gray-100 last:border-0">
                  <td className="px-4 py-3 text-gray-900">{r.period}</td>
                  <td className="px-4 py-3 text-gray-900">{employeeName(r.employee_id)}</td>
                  <td className="px-4 py-3 text-right text-gray-900">{fmt(Number(r.base_amount))}</td>
                  <td className="px-4 py-3 text-right font-medium text-gray-900">{fmt(Number(r.commission_value))}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                      r.source === 'auto' ? 'bg-blue-50 text-blue-700' : 'bg-purple-50 text-purple-700'
                    }`}>
                      {t(`report.source_${r.source}`)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={r.status}
                      onChange={(e) => handleStatus(r, e.target.value)}
                      className={`border rounded-md px-2 py-1 text-xs font-medium ${
                        r.status === 'paid'
                          ? 'border-green-200 bg-green-50 text-green-700'
                          : r.status === 'cancelled'
                            ? 'border-red-200 bg-red-50 text-red-700'
                            : 'border-amber-200 bg-amber-50 text-amber-700'
                      }`}
                    >
                      <option value="pending">{t('report.statusPending')}</option>
                      <option value="paid">{t('report.statusPaid')}</option>
                      <option value="cancelled">{t('report.statusCancelled')}</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
