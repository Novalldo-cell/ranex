import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase'

// GET /api/shipments/[id]
export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  const supabase = createServerSupabaseClient()
  const { data, error } = await supabase
    .from('shipments')
    .select('*, fleet(*), driver:profiles!driver_id(*), tracking_events(*, recorder:profiles!recorded_by(full_name))')
    .eq('id', params.id)
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 404 })
  return NextResponse.json({ data })
}

// PATCH /api/shipments/[id]
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const supabase = createServerSupabaseClient()
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { status, ...rest } = body

  // If status is changing, create a tracking event
  if (status) {
    const { data: profile } = await supabase.from('profiles').select('id,tenant_id').eq('id', session.user.id).single()
    const { data: current } = await supabase.from('shipments').select('status,tenant_id').eq('id', params.id).single()

    if (current && status !== current.status) {
      await supabase.from('tracking_events').insert({
        shipment_id: params.id,
        tenant_id: profile?.tenant_id,
        status,
        description: `Status diubah dari ${current.status} menjadi ${status}`,
        recorded_by: profile?.id,
      })
    }
    if (status === 'delivered') rest.delivered_at = new Date().toISOString()
  }

  const { data, error } = await supabase
    .from('shipments')
    .update({ status, ...rest })
    .eq('id', params.id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ data })
}

// DELETE /api/shipments/[id]
export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  const supabase = createServerSupabaseClient()
  const { error } = await supabase.from('shipments').delete().eq('id', params.id)
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ success: true })
}
