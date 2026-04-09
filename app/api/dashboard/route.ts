import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase'

export async function GET() {
  const supabase = createServerSupabaseClient()
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase
    .from('profiles').select('tenant_id').eq('id', session.user.id).single()

  if (!profile) return NextResponse.json({ error: 'Profile not found' }, { status: 404 })

  const [
    { data: stats },
    { data: fleetStats },
    { data: recentShipments },
    { data: topRoutes },
  ] = await Promise.all([
    supabase.rpc('get_dashboard_stats', { p_tenant_id: profile.tenant_id }),
    supabase.from('fleet').select('status').eq('tenant_id', profile.tenant_id),
    supabase.from('shipments').select('*').eq('tenant_id', profile.tenant_id)
      .order('created_at', { ascending: false }).limit(5),
    supabase.from('shipments').select('sender_city, recipient_city')
      .eq('tenant_id', profile.tenant_id).limit(100),
  ])

  // Count route frequency
  const routeCount: Record<string, number> = {}
  topRoutes?.forEach(s => {
    const key = `${s.sender_city} → ${s.recipient_city}`
    routeCount[key] = (routeCount[key] || 0) + 1
  })
  const popularRoutes = Object.entries(routeCount)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 5)
    .map(([route, count]) => ({ route, count }))

  const fleetSummary = {
    total:       fleetStats?.length || 0,
    available:   fleetStats?.filter(f => f.status === 'available').length || 0,
    on_trip:     fleetStats?.filter(f => f.status === 'on_trip').length || 0,
    maintenance: fleetStats?.filter(f => f.status === 'maintenance').length || 0,
  }

  return NextResponse.json({
    data: {
      stats,
      fleet: fleetSummary,
      recent_shipments: recentShipments,
      popular_routes: popularRoutes,
    }
  })
}
