// Plan limits — enforces per-plan quotas on entity creation.
//
// Canonical quotas live in public.plans.features (migration 038). Each check
// tries to read that row and falls back to the constants below if the catalog
// cannot be read. Entity-count errors still throw (fail-closed), so a quota is
// never bypassed because its count is unavailable. A feature value of -1 means
// Infinity; the local fallback uses Infinity directly.
//
// `plan` / `plan_expires_at` remain accepted for legacy callers. New callers
// pass plan_id plus subscription_status and its dates. Downgrade rule:
// - canceled, suspended and unknown statuses: free immediately;
// - past_due: paid plan only until grace_period_ends_at;
// - trialing: paid plan until trial_ends_at (when supplied);
// - active: paid plan until current_period_end, with any valid grace period;
// - missing dates preserve legacy subscriptions; invalid/expired dates do not.
// Free and unknown plan ids always resolve to free.

export type PlanCheck = {
  allowed: boolean
  limit: number
  current: number
  plan: string
}

export type PlanName = 'free' | 'starter' | 'pro' | 'business'
export type SubscriptionStatus = 'trialing' | 'active' | 'past_due' | 'suspended' | 'canceled'

export type PlanSubscription = {
  plan_id?: string | null
  subscription_status?: SubscriptionStatus | string | null
  trial_ends_at?: string | null
  current_period_end?: string | null
  grace_period_ends_at?: string | null
  plan_expires_at?: string | null
}

export type PlanFeatures = {
  max_employees: number
  max_services: number
  max_bookings_per_month: number
  max_clients?: number
  has_signage: boolean
  has_whatsapp: boolean
  has_stock: boolean
}

export const PLAN_FEATURES: Record<PlanName, PlanFeatures> = {
  free: {
    max_clients: 100, max_employees: 1, max_services: 3, max_bookings_per_month: 20,
    has_signage: false, has_whatsapp: false, has_stock: false,
  },
  starter: {
    max_clients: 1000, max_employees: 5, max_services: 20, max_bookings_per_month: 200,
    has_signage: false, has_whatsapp: true, has_stock: false,
  },
  pro: {
    max_clients: Infinity, max_employees: 15, max_services: 50, max_bookings_per_month: 1000,
    has_signage: true, has_whatsapp: true, has_stock: true,
  },
  business: {
    max_clients: Infinity, max_employees: Infinity, max_services: Infinity, max_bookings_per_month: Infinity,
    has_signage: true, has_whatsapp: true, has_stock: true,
  },
}

// Camel-case compatibility shape for callers that display quotas.
export const PLAN_LIMITS: Record<
  PlanName,
  { clients: number; employees: number; bookingsPerMonth: number; services: number }
> = {
  free: { clients: 100, employees: 1, bookingsPerMonth: 20, services: 3 },
  starter: { clients: 1000, employees: 5, bookingsPerMonth: 200, services: 20 },
  pro: { clients: Infinity, employees: 15, bookingsPerMonth: 1000, services: 50 },
  business: { clients: Infinity, employees: Infinity, bookingsPerMonth: Infinity, services: Infinity },
}

export const PLAN_CHANNELS: Record<PlanName, string[]> = {
  free: ['email'],
  starter: ['email', 'telegram', 'whatsapp'],
  pro: ['email', 'telegram', 'whatsapp', 'viber'],
  business: ['email', 'telegram', 'whatsapp', 'viber'],
}

function isFuture(value: string | null | undefined): boolean {
  if (!value) return false
  const time = new Date(value).getTime()
  return !Number.isNaN(time) && time > Date.now()
}

function isExpired(value: string | null | undefined): boolean {
  if (!value) return false
  const time = new Date(value).getTime()
  return Number.isNaN(time) || time <= Date.now()
}

export function effectivePlan(
  plan: string | null | undefined,
  subscriptionOrLegacyExpiry?: string | null | PlanSubscription,
): PlanName {
  const subscription = typeof subscriptionOrLegacyExpiry === 'object' && subscriptionOrLegacyExpiry !== null
    ? subscriptionOrLegacyExpiry
    : undefined
  const requested = subscription?.plan_id ?? plan ?? 'free'
  const p = requested.toLowerCase()
  if (!(p in PLAN_LIMITS) || p === 'free') return 'free'
  const paid = p as Exclude<PlanName, 'free'>

  if (!subscription) {
    return typeof subscriptionOrLegacyExpiry === 'string' && isExpired(subscriptionOrLegacyExpiry)
      ? 'free'
      : paid
  }

  switch (subscription.subscription_status ?? 'active') {
    case 'trialing':
      return isExpired(subscription.trial_ends_at) ? 'free' : paid
    case 'active': {
      const periodEnd = subscription.current_period_end ?? subscription.plan_expires_at
      if (!isExpired(periodEnd)) return paid
      return isFuture(subscription.grace_period_ends_at) ? paid : 'free'
    }
    case 'past_due':
      return isFuture(subscription.grace_period_ends_at) ? paid : 'free'
    case 'suspended':
    case 'canceled':
    default:
      return 'free'
  }
}

async function countRows(
  supabase: any,
  table: string,
  businessId: string,
  extra?: (q: any) => any,
): Promise<number> {
  let query = supabase
    .from(table)
    .select('*', { count: 'exact', head: true })
    .eq('business_id', businessId)
  if (extra) query = extra(query)
  const { count, error } = await query
  if (error) throw new Error(`plan-limits: count failed for ${table}: ${error.message}`)
  return count ?? 0
}

function normalizeLimit(value: unknown, fallback: number): number {
  if (value === -1) return Infinity
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback
}

/** Read the canonical catalog, retaining a safe local copy for outages/mock clients. */
export async function readPlanFeatures(supabase: any, plan: PlanName): Promise<PlanFeatures> {
  const fallback = PLAN_FEATURES[plan]
  try {
    const { data, error } = await supabase
      .from('plans')
      .select('features')
      .eq('id', plan)
      .maybeSingle()
    if (error || !data?.features || typeof data.features !== 'object') return fallback
    const remote = data.features as Partial<PlanFeatures>
    return {
      max_clients: normalizeLimit(remote.max_clients, fallback.max_clients ?? Infinity),
      max_employees: normalizeLimit(remote.max_employees, fallback.max_employees),
      max_services: normalizeLimit(remote.max_services, fallback.max_services),
      max_bookings_per_month: normalizeLimit(
        remote.max_bookings_per_month,
        fallback.max_bookings_per_month,
      ),
      has_signage: typeof remote.has_signage === 'boolean' ? remote.has_signage : fallback.has_signage,
      has_whatsapp: typeof remote.has_whatsapp === 'boolean' ? remote.has_whatsapp : fallback.has_whatsapp,
      has_stock: typeof remote.has_stock === 'boolean' ? remote.has_stock : fallback.has_stock,
    }
  } catch {
    return fallback
  }
}

function monthStartIso(now: Date = new Date()): string {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString()
}

export async function checkClientLimit(
  supabase: any,
  businessId: string,
  plan: string,
  subscription?: string | null | PlanSubscription,
): Promise<PlanCheck> {
  const p = effectivePlan(plan, subscription)
  const features = await readPlanFeatures(supabase, p)
  const limit = features.max_clients ?? PLAN_LIMITS[p].clients
  const current = limit === Infinity ? 0 : await countRows(supabase, 'clients', businessId)
  return { allowed: current < limit, limit, current, plan: p }
}

export async function checkEmployeeLimit(
  supabase: any,
  businessId: string,
  plan: string,
  subscription?: string | null | PlanSubscription,
): Promise<PlanCheck> {
  const p = effectivePlan(plan, subscription)
  const features = await readPlanFeatures(supabase, p)
  const limit = features.max_employees
  const current = limit === Infinity ? 0 : await countRows(supabase, 'employees', businessId)
  return { allowed: current < limit, limit, current, plan: p }
}

export async function checkBookingLimit(
  supabase: any,
  businessId: string,
  plan: string,
  subscription?: string | null | PlanSubscription,
): Promise<PlanCheck> {
  const p = effectivePlan(plan, subscription)
  const features = await readPlanFeatures(supabase, p)
  const limit = features.max_bookings_per_month
  const current = limit === Infinity
    ? 0
    : await countRows(supabase, 'appointments', businessId, (q) => q.gte('starts_at', monthStartIso()))
  return { allowed: current < limit, limit, current, plan: p }
}

export async function checkServiceLimit(
  supabase: any,
  businessId: string,
  plan: string,
  subscription?: string | null | PlanSubscription,
): Promise<PlanCheck> {
  const p = effectivePlan(plan, subscription)
  const features = await readPlanFeatures(supabase, p)
  const limit = features.max_services
  const current = limit === Infinity ? 0 : await countRows(supabase, 'services', businessId)
  return { allowed: current < limit, limit, current, plan: p }
}

/** Inventory retains its existing API name, but now follows the spec's max_services quota. */
export async function checkProductLimit(
  supabase: any,
  businessId: string,
  plan: string,
  subscription?: string | null | PlanSubscription,
): Promise<PlanCheck> {
  const p = effectivePlan(plan, subscription)
  const features = await readPlanFeatures(supabase, p)
  const limit = features.max_services
  const current = limit === Infinity ? 0 : await countRows(supabase, 'inventory_items', businessId)
  return { allowed: current < limit, limit, current, plan: p }
}

export function checkNotificationChannel(
  plan: string,
  channel: string,
  subscription?: string | null | PlanSubscription,
): boolean {
  const p = effectivePlan(plan, subscription)
  return PLAN_CHANNELS[p].includes(channel.toLowerCase())
}
