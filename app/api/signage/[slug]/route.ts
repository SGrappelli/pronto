import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'

export const dynamic = 'force-dynamic'

// Public read-only endpoint for the in-store digital signage board.
// Exposes only first names + service names — no phones, emails or prices.
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params
  const supabase = createServiceClient()

  const { data: business } = await supabase
    .from('businesses')
    .select('id, name, logo_url, brand_color')
    .eq('slug', slug)
    .maybeSingle()

  if (!business) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 })
  }

  const now = new Date()
  const soon = new Date(now.getTime() + 60 * 60 * 1000) // next 60 min
  const later = new Date(now.getTime() + 6 * 60 * 60 * 1000) // next 6 h

  const { data: rows } = await supabase
    .from('appointments')
    .select('starts_at, ends_at, status, clients(name), services(name), employees(name)')
    .eq('business_id', business.id)
    .in('status', ['pending', 'confirmed'])
    .gte('starts_at', now.toISOString())
    .lte('starts_at', later.toISOString())
    .order('starts_at', { ascending: true })
    .limit(30)

  const first = (name: string | null | undefined) =>
    (name ?? '').trim().split(/\s+/)[0] || 'Cliente'

  const items = (rows ?? []).map((r) => ({
    client: first(r.clients?.name),
    service: r.services?.name ?? 'Serviço',
    employee: first(r.employees?.name),
    startsAt: r.starts_at,
    endsAt: r.ends_at,
  }))

  const inService = items.filter(
    (i) => new Date(i.startsAt) <= now && new Date(i.endsAt) > now
  )
  const waiting = items.filter(
    (i) => new Date(i.startsAt) > now && new Date(i.startsAt) <= soon
  )
  const upcoming = items
    .filter((i) => new Date(i.startsAt) > soon)
    .slice(0, 6)

  return NextResponse.json({
    business: {
      name: business.name,
      logoUrl: business.logo_url,
      brandColor: business.brand_color,
    },
    serverTime: now.toISOString(),
    zones: { inService, waiting, upcoming },
  })
}
