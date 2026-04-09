import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase'

export async function GET(req: NextRequest) {
  const supabase = createServerSupabaseClient()
  const { searchParams } = new URL(req.url)
  const status = searchParams.get('status')

  let q = supabase
    .from('fleet')
    .select('*, driver:profiles!driver_id(full_name, phone)')
    .order('plate_number')

  if (status) q = q.eq('status', status)

  const { data, error } = await q
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ data })
}

export async function POST(req: NextRequest) {
  const supabase = createServerSupabaseClient()
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase
    .from('profiles').select('tenant_id').eq('id', session.user.id).single()

  const body = await req.json()
  const { data, error } = await supabase.from('fleet').insert({
    ...body,
    tenant_id: profile?.tenant_id,
    plate_number: body.plate_number?.toUpperCase(),
  }).select().single()

  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ data }, { status: 201 })
}
