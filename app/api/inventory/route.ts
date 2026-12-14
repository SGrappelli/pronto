import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { checkProductLimit } from '@/lib/plan-limits'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const { data: business } = await supabase
    .from('businesses')
    .select('id, plan, plan_id, plan_expires_at, subscription_status, trial_ends_at, current_period_end, grace_period_ends_at')
    .eq('owner_id', user.id)
    .order('created_at', { ascending: true }).limit(1).maybeSingle()
  if (!business) {
    console.error('[inventory] authenticated owner has no business row:', user.id)
    return NextResponse.json({ error: 'not_found' }, { status: 404 })
  }

  const body = await request.json()

  // Plan quota check (fail-closed: if the count can't be read, block creation)
  try {
    const check = await checkProductLimit(supabase, business.id, business.plan_id ?? business.plan ?? 'free', {
      plan_id: business.plan_id,
      subscription_status: business.subscription_status,
      trial_ends_at: business.trial_ends_at,
      current_period_end: business.current_period_end,
      grace_period_ends_at: business.grace_period_ends_at,
      plan_expires_at: business.plan_expires_at,
    })
    if (!check.allowed) {
      return NextResponse.json(
        {
          error: 'plan_limit',
          message: `Your ${check.plan} plan includes up to ${check.limit} products (you have ${check.current}). Upgrade in Settings to add more.`,
        },
        { status: 403 },
      )
    }
  } catch (err) {
    console.error('[inventory] plan limit check failed:', err)
    return NextResponse.json({ error: 'limit_check_failed', message: 'Could not verify your plan limits. Please try again.' }, { status: 500 })
  }

  const { data: item, error } = await supabase.from('inventory_items').insert({
    business_id: business.id,
    name: (body.name as string)?.trim(),
    sku: (body.sku as string) || null,
    category: (body.category as string) || null,
    unit: (body.unit as string) || 'pcs',
    quantity: Number(body.quantity) || 0,
    cost_price: body.cost_price ? Number(body.cost_price) : null,
    sell_price: body.sell_price ? Number(body.sell_price) : null,
    low_stock_threshold: Number(body.low_stock_threshold) || 5,
  }).select('id').single()

  if (error) {
    if (error.code === '23505') {
      return NextResponse.json(
        { error: 'sku_taken', message: 'An item with this SKU already exists.' },
        { status: 409 },
      )
    }
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ id: item.id }, { status: 201 })
}
