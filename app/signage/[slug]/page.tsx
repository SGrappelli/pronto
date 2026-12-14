import { notFound } from 'next/navigation'
import { createServiceClient } from '@/lib/supabase/service'
import { SignageBoard } from './signage-board'

export const dynamic = 'force-dynamic'

export default async function SignagePage(props: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await props.params
  const supabase = createServiceClient()

  const { data: business } = await supabase
    .from('businesses')
    .select('name, logo_url, brand_color')
    .eq('slug', slug)
    .maybeSingle()

  if (!business) notFound()

  return (
    <SignageBoard
      businessName={business.name}
      logoUrl={business.logo_url}
      brandColor={business.brand_color}
      slug={slug}
    />
  )
}
