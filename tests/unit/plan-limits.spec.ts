import { describe, expect, it } from 'vitest'
import {
  checkBookingLimit,
  checkEmployeeLimit,
  checkProductLimit,
  effectivePlan,
  PLAN_LIMITS,
} from '@/lib/plan-limits'

const future = '2099-01-01T00:00:00.000Z'
const past = '2000-01-01T00:00:00.000Z'

function supabaseMock(features: unknown, count = 0, countError: Error | null = null) {
  return {
    from(table: string) {
      if (table === 'plans') {
        return {
          select: () => ({
            eq: () => ({ maybeSingle: async () => ({ data: features ? { features } : null, error: null }) }),
          }),
        }
      }
      return {
        select: () => {
          const query = {
            eq: () => query,
            gte: async () => ({ count, error: countError }),
            then: (resolve: (value: { count: number; error: Error | null }) => unknown) =>
              Promise.resolve({ count, error: countError }).then(resolve),
          }
          return query
        },
      }
    },
  }
}

describe('plan catalog limits', () => {
  it('matches the canonical spec fallback', () => {
    expect(PLAN_LIMITS).toEqual({
      free: { clients: 100, employees: 1, bookingsPerMonth: 20, services: 3 },
      starter: { clients: 1000, employees: 5, bookingsPerMonth: 200, services: 20 },
      pro: { clients: Infinity, employees: 15, bookingsPerMonth: 1000, services: 50 },
      business: { clients: Infinity, employees: Infinity, bookingsPerMonth: Infinity, services: Infinity },
    })
  })

  it('reads database features and treats -1 as unlimited', async () => {
    const result = await checkEmployeeLimit(supabaseMock({ max_employees: -1 }), 'biz', 'business')
    expect(result).toEqual({ allowed: true, limit: Infinity, current: 0, plan: 'business' })
  })

  it.each([
    ['free', 1, 1],
    ['starter', 5, 5],
  ])('enforces the %s employee cap from the catalog', async (plan, remoteLimit, count) => {
    const result = await checkEmployeeLimit(supabaseMock({ max_employees: remoteLimit }, count), 'biz', plan)
    expect(result.allowed).toBe(false)
    expect(result.limit).toBe(remoteLimit)
  })

  it('uses the 20 booking free cap and max_services for inventory', async () => {
    const booking = await checkBookingLimit(supabaseMock({ max_bookings_per_month: 20 }, 20), 'biz', 'free')
    const product = await checkProductLimit(supabaseMock({ max_services: 3 }, 3), 'biz', 'free')
    expect(booking.allowed).toBe(false)
    expect(booking.limit).toBe(20)
    expect(product.allowed).toBe(false)
    expect(product.limit).toBe(3)
  })

  it('falls back locally when catalog reading fails, but not when counting fails', async () => {
    const base = supabaseMock(null, 4)
    const brokenCatalog = {
      from: (table: string) => table === 'plans'
        ? { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: new Error('catalog unavailable') }) }) }) }
        : base.from(table),
    }
    await expect(checkEmployeeLimit(brokenCatalog, 'biz', 'starter')).resolves.toEqual({
      allowed: true, limit: 5, current: 4, plan: 'starter',
    })
    await expect(
      checkEmployeeLimit(supabaseMock({ max_employees: 5 }, 0, new Error('count unavailable')), 'biz', 'starter'),
    ).rejects.toThrow('count unavailable')
  })
})

describe('effective subscription plan', () => {
  it('downgrades canceled, suspended and unknown plans immediately', () => {
    expect(effectivePlan('pro', { subscription_status: 'canceled', current_period_end: future })).toBe('free')
    expect(effectivePlan('pro', { subscription_status: 'suspended', current_period_end: future })).toBe('free')
    expect(effectivePlan('legacy-top', { subscription_status: 'active' })).toBe('free')
  })

  it('honors active periods and their grace period', () => {
    expect(effectivePlan('pro', { subscription_status: 'active', current_period_end: future })).toBe('pro')
    expect(effectivePlan('pro', {
      subscription_status: 'active', current_period_end: past, grace_period_ends_at: future,
    })).toBe('pro')
    expect(effectivePlan('pro', {
      subscription_status: 'active', current_period_end: past, grace_period_ends_at: past,
    })).toBe('free')
  })

  it('requires a current grace period while past_due', () => {
    expect(effectivePlan('starter', { subscription_status: 'past_due', grace_period_ends_at: future })).toBe('starter')
    expect(effectivePlan('starter', { subscription_status: 'past_due', grace_period_ends_at: past })).toBe('free')
    expect(effectivePlan('starter', { subscription_status: 'past_due' })).toBe('free')
  })

  it('expires trials and keeps the legacy expiration argument compatible', () => {
    expect(effectivePlan('pro', { subscription_status: 'trialing', trial_ends_at: future })).toBe('pro')
    expect(effectivePlan('pro', { subscription_status: 'trialing', trial_ends_at: past })).toBe('free')
    expect(effectivePlan('pro', past)).toBe('free')
  })
})
