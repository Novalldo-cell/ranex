import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase'
import { generateTrackingNumber } from '@/lib/utils'

// GET /api/shipments — list with filters
export async function GET(req: NextRequest) {
  const supabase = createServerSupabaseClient()
  const { searchParams } = new URL(req.url)

  const status   = searchParams.get('status')
  const priority = searchParams.get('priority')
  const search   = searchParams.get('search')
  const page     = parseInt(searchParams.get('page') || '1')
  const limit    = parseInt(searchParams.get('limit') || '20')
  const from     = (page - 1) * limit
  const to       = from + limit - 1

  let q = supabase
    .from('shipments')
    .select('*, fleet(plate_number,vehicle_type), driver:profiles!driver_id(full_name)', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to)

  if (status)   q = q.eq('status', status)
  if (priority) q = q.eq('priority', priority)
  if (search)   q = q.or(`tracking_number.ilike.%${search}%,sender_name.ilike.%${search}%,recipient_name.ilike.%${search}%`)

  const { data, count, error } = await q

  if (error) return NextResponse.json({ error: error.message }, { status: 400 })

  return NextResponse.json({
    data,
    total: count || 0,
    page,
    limit,
    total_pages: Math.ceil((count || 0) / limit),
  })
}

// POST /api/shipments — create
export async function POST(req: NextRequest) {
  const supabase = createServerSupabaseClient()
  const { data: { session } } = await supabase.auth.getSession()

  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, tenant_id')
    .eq('id', session.user.id)
    .single()

  if (!profile) return NextResponse.json({ error: 'Profile not found' }, { status: 404 })

  const body = await req.json()

  const payload = {
    ...body,
    tenant_id: profile.tenant_id,
    tracking_number: generateTrackingNumber(),
    operator_id: profile.id,
    status: 'pending',
  }

  const { data, error } = await supabase
    .from('shipments')
    .insert(payload)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 400 })

  // Create initial tracking event
  await supabase.from('tracking_events').insert({
    shipment_id: data.id,
    tenant_id: profile.tenant_id,
    status: 'pending',
    description: 'Order pengiriman dibuat melalui API',
    recorded_by: profile.id,
  })

  return NextResponse.json({ data }, { status: 201 })
}
