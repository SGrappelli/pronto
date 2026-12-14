'use client'

import { useCallback, useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { createClient } from '@/lib/supabase/client'
import { Download, TrendingUp, Users, Package } from 'lucide-react'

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

interface RevenueRow {
  period: string
  total_transactions: number
  gross_revenue: number
  total_discounts: number
  net_revenue: number
  avg_ticket: number
  unique_clients: number
}

interface RevenueByService {
  period: string
  service_id: string | null
  service_name: string | null
  times_sold: number
  revenue: number
}

interface RevenueByEmployee {
  period: string
  employee_id: string | null
  employee_name: string | null
  transactions: number
  revenue: number
}

interface Props {
  businessId: string
  currency: string
  employees: Employee[]
  services: Service[]
}

type Tab = 'monthly' | 'byService' | 'byEmployee'

export function RevenueTabs({ businessId, currency, employees, services }: Props) {
  const t = useTranslations('revenue')
  const supabase = createClient()
  const [tab, setTab] = useState<Tab>('monthly')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [monthly, setMonthly] = useState<RevenueRow[]>([])
  const [byService, setByService] = useState<RevenueByService[]>([])
  const [byEmployee, setByEmployee] = useState<RevenueByEmployee[]>([])

  const [period, setPeriod] = useState<string>(new Date().toISOString().slice(0, 7))

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)

    const [mRes, sRes, eRes] = await Promise.all([
      supabase
        .from('v_revenue_monthly')
        .select('period, total_transactions, gross_revenue, total_discounts, net_revenue, avg_ticket, unique_clients')
        .eq('business_id', businessId)
        .order('period', { ascending: false })
        .limit(24),
      supabase
        .from('v_revenue_by_service')
        .select('period, service_id, service_name, times_sold, revenue')
        .eq('business_id', businessId)
        .eq('period', period)
        .order('revenue', { ascending: false }),
      supabase
        .from('v_revenue_by_employee')
        .select('period, employee_id, employee_name, transactions, revenue')
        .eq('business_id', businessId)
        .eq('period', period)
        .order('revenue', { ascending: false }),
    ])

    if (mRes.error) setError(mRes.error.message)
    else setMonthly(mRes.data ?? [])

    if (sRes.error) setError(sRes.error.message)
    else setByService(sRes.data ?? [])

    if (eRes.error) setError(eRes.error.message)
    else setByEmployee(eRes.data ?? [])

    setLoading(false)
  }, [supabase, businessId, period])

  useEffect(() => { refresh() }, [refresh])

  const fmt = (n: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency }).format(n)

  const exportCSV = (data: Record<string, any>[], filename: string) => {
    if (data.length === 0) return
    const headers = Object.keys(data[0])
    const escape = (v: any) => {
      const s = String(v ?? '')
      return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s
    }
    const csv = [
      headers.join(','),
      ...data.map(row => headers.map(h => escape(row[h])).join(',')),
    ].join('\n')
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }

  const exportMonthly = () => {
    exportCSV(
      monthly.map(r => ({
        periodo: r.period,
        transacoes: r.total_transactions,
        bruto: r.gross_revenue,
        descontos: r.total_discounts,
        liquido: r.net_revenue,
        ticket_medio: r.avg_ticket,
        clientes_unicos: r.unique_clients,
      })),
      `faturamento_mensal_${period}.csv`
    )
  }

  const exportByService = () => {
    exportCSV(
      byService.map(r => ({
        periodo: r.period,
        servico: r.service_name ?? '—',
        vezes_vendidos: r.times_sold,
        receita: r.revenue,
      })),
      `faturamento_servicos_${period}.csv`
    )
  }

  const exportByEmployee = () => {
    exportCSV(
      byEmployee.map(r => ({
        periodo: r.period,
        funcionario: r.employee_name ?? '—',
        transacoes: r.transactions,
        receita: r.revenue,
      })),
      `faturamento_funcionarios_${period}.csv`
    )
  }

  return (
    <div className="space-y-6">
      {/* Period selector + Export */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <label className="text-sm font-medium text-gray-700">{t('period')}</label>
          <input
            type="month"
            value={period}
            onChange={e => setPeriod(e.target.value)}
            className="rounded-lg border px-3 py-2 text-sm"
          />
        </div>
        <button
          onClick={() => tab === 'monthly' ? exportMonthly() : tab === 'byService' ? exportByService() : exportByEmployee()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-blue-600 px-4 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50 disabled:opacity-50"
        >
          <Download className="h-4 w-4" />
          {t('exportCSV')}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b">
        {(['monthly', 'byService', 'byEmployee'] as Tab[]).map(tabKey => (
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

      {loading ? (
        <div className="flex items-center justify-center py-12 text-gray-400">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-gray-300 border-t-blue-600" />
        </div>
      ) : (
        <>
          {/* Monthly summary */}
          {tab === 'monthly' && (
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase">
                  <tr>
                    <th className="px-4 py-3">{t('period')}</th>
                    <th className="px-4 py-3 text-right">{t('transactions')}</th>
                    <th className="px-4 py-3 text-right">{t('gross')}</th>
                    <th className="px-4 py-3 text-right">{t('discounts')}</th>
                    <th className="px-4 py-3 text-right">{t('net')}</th>
                    <th className="px-4 py-3 text-right">{t('avgTicket')}</th>
                    <th className="px-4 py-3 text-right">{t('clients')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {monthly.map(row => (
                    <tr key={row.period} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium">{row.period}</td>
                      <td className="px-4 py-3 text-right">{row.total_transactions}</td>
                      <td className="px-4 py-3 text-right">{fmt(row.gross_revenue)}</td>
                      <td className="px-4 py-3 text-right text-red-500">-{fmt(row.total_discounts)}</td>
                      <td className="px-4 py-3 text-right font-semibold text-green-700">{fmt(row.net_revenue)}</td>
                      <td className="px-4 py-3 text-right">{fmt(row.avg_ticket)}</td>
                      <td className="px-4 py-3 text-right">{row.unique_clients}</td>
                    </tr>
                  ))}
                  {monthly.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-gray-400">
                        <TrendingUp className="mx-auto mb-2 h-8 w-8" />
                        {t('empty')}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* By service */}
          {tab === 'byService' && (
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase">
                  <tr>
                    <th className="px-4 py-3">{t('service')}</th>
                    <th className="px-4 py-3 text-right">{t('timesSold')}</th>
                    <th className="px-4 py-3 text-right">{t('revenue')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {byService.map((row, i) => (
                    <tr key={i} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium">
                        <Package className="mr-2 inline h-4 w-4 text-gray-400" />
                        {row.service_name ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-right">{row.times_sold}</td>
                      <td className="px-4 py-3 text-right font-semibold">{fmt(row.revenue)}</td>
                    </tr>
                  ))}
                  {byService.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-4 py-8 text-center text-gray-400">
                        <Package className="mx-auto mb-2 h-8 w-8" />
                        {t('empty')}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* By employee */}
          {tab === 'byEmployee' && (
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase">
                  <tr>
                    <th className="px-4 py-3">{t('employee')}</th>
                    <th className="px-4 py-3 text-right">{t('transactions')}</th>
                    <th className="px-4 py-3 text-right">{t('revenue')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {byEmployee.map((row, i) => (
                    <tr key={i} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium">
                        <Users className="mr-2 inline h-4 w-4 text-gray-400" />
                        {row.employee_name ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-right">{row.transactions}</td>
                      <td className="px-4 py-3 text-right font-semibold">{fmt(row.revenue)}</td>
                    </tr>
                  ))}
                  {byEmployee.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-4 py-8 text-center text-gray-400">
                        <Users className="mx-auto mb-2 h-8 w-8" />
                        {t('empty')}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  )
}
