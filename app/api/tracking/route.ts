import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase'

// GET /api/tracking?fleet_id=xxx
export async function GET(req: NextRequest) {
  const supabase = createServerSupabaseClient()
  const { searchParams } = new URL(req.url)
  const fleet_id    = searchParams.get('fleet_id')
  const shipment_id = searchParams.get('shipment_id')
  const limit       = parseInt(searchParams.get('limit') || '50')

  let q = supabase
    .from('gps_positions')
    .select('*, fleet(plate_number, vehicle_type)')
    .order('recorded_at', { ascending: false })
    .limit(limit)

  if (fleet_id)    q = q.eq('fleet_id', fleet_id)
  if (shipment_id) q = q.eq('shipment_id', shipment_id)

  const { data, error } = await q
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ data })
}

// POST /api/tracking — record new GPS position
export async function POST(req: NextRequest) {
  const supabase = createServerSupabaseClient()
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase
    .from('profiles').select('id,tenant_id').eq('id', session.user.id).single()

  const body = await req.json()
  const { fleet_id, latitude, longitude, speed_kmh, heading, location_name, notes, shipment_id } = body

  if (!fleet_id || latitude == null || longitude == null) {
    return NextResponse.json({ error: 'fleet_id, latitude, longitude diperlukan' }, { status: 422 })
  }

  const { data, error } = await supabase.from('gps_positions').insert({
    tenant_id: profile?.tenant_id,
    fleet_id, latitude, longitude,
    speed_kmh: speed_kmh || 0,
    heading: heading || null,
    location_name: location_name || null,
    notes: notes || null,
    shipment_id: shipment_id || null,
    recorded_by: profile?.id,
  }).select().single()

  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ data }, { status: 201 })
}
