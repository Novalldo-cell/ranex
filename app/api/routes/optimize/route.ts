import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase'

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLon = (lon2 - lon1) * Math.PI / 180
  const a = Math.sin(dLat/2)**2
    + Math.cos(lat1 * Math.PI/180) * Math.cos(lat2 * Math.PI/180) * Math.sin(dLon/2)**2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)) * 1.3 // road factor
}

const CITY_COORDS: Record<string, [number, number]> = {
  Jakarta:    [-6.2088, 106.8456],
  Surabaya:   [-7.2575, 112.7521],
  Bandung:    [-6.9175, 107.6191],
  Semarang:   [-6.9667, 110.4167],
  Yogyakarta: [-7.8014, 110.3644],
  Malang:     [-7.9667, 112.6333],
  Medan:      [3.5897,  98.6731],
  Denpasar:   [-8.6500, 115.2167],
  Makassar:   [-5.1477, 119.4327],
  Palu:       [-0.9003, 119.8779],
  Manado:     [1.4931,  124.8413],
  Palembang:  [-2.9761, 104.7754],
  Balikpapan: [-1.2675, 116.8289],
  Pontianak:  [-0.0333, 109.3333],
  Samarinda:  [-0.5022, 117.1536],
  Pekanbaru:  [0.5333,  101.4500],
  Padang:     [-0.9500, 100.3500],
  Jambi:      [-1.6000, 103.6167],
  Kendari:    [-3.9450, 122.5000],
}

// Nearest-neighbor greedy algorithm
function nearestNeighborRoute(cities: string[]): string[] {
  if (cities.length <= 2) return cities
  const origin = cities[0]
  const dest = cities[cities.length - 1]
  const middle = cities.slice(1, -1)
  if (middle.length === 0) return cities

  const ordered: string[] = [origin]
  const remaining = [...middle]

  while (remaining.length > 0) {
    const current = ordered[ordered.length - 1]
    const [curLat, curLon] = CITY_COORDS[current] || [-6, 106]
    let nearestIdx = 0
    let nearestDist = Infinity
    remaining.forEach((city, i) => {
      const [lat, lon] = CITY_COORDS[city] || [-6, 106]
      const d = haversineKm(curLat, curLon, lat, lon)
      if (d < nearestDist) { nearestDist = d; nearestIdx = i }
    })
    ordered.push(remaining[nearestIdx])
    remaining.splice(nearestIdx, 1)
  }
  ordered.push(dest)
  return ordered
}

export async function POST(req: NextRequest) {
  const supabase = createServerSupabaseClient()
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase
    .from('profiles').select('id,tenant_id').eq('id', session.user.id).single()

  const body = await req.json()
  const {
    origin, destination, waypoints = [],
    vehicle_type = 'truck_large', priority = 'shortest',
    fleet_id, shipment_ids = []
  } = body

  if (!origin || !destination) {
    return NextResponse.json({ error: 'origin dan destination diperlukan' }, { status: 422 })
  }

  // Build city list & optimize
  const allCities = [origin, ...waypoints, destination]
  const optimized = priority === 'shortest' ? nearestNeighborRoute(allCities) : allCities

  // Build legs
  const fuelRates: Record<string, number> = {
    pickup: 0.12, truck_medium: 0.18, truck_large: 0.25, tronton: 0.30, container: 0.35
  }
  const fuelRate = fuelRates[vehicle_type] || 0.2
  const avgSpeed = vehicle_type === 'pickup' ? 80 : 65

  let totalDist = 0
  const legs = []
  for (let i = 0; i < optimized.length - 1; i++) {
    const from = optimized[i]
    const to   = optimized[i + 1]
    const [fLat, fLon] = CITY_COORDS[from] || [-6, 106]
    const [tLat, tLon] = CITY_COORDS[to]   || [-6, 106]
    const dist = Math.round(haversineKm(fLat, fLon, tLat, tLon))
    const hours = +(dist / avgSpeed).toFixed(2)
    totalDist += dist
    legs.push({ from, to, distance_km: dist, est_hours: hours })
  }

  const totalHours     = +(totalDist / avgSpeed).toFixed(2)
  const fuelEstimate   = +(totalDist * fuelRate).toFixed(1)
  const optimizedWaypoints = optimized.slice(1, -1).map(city => ({ city }))

  const result = {
    origin,
    destination,
    waypoints: optimizedWaypoints,
    total_distance_km: totalDist,
    total_hours: totalHours,
    fuel_estimate_l: fuelEstimate,
    legs,
  }

  // Save to DB
  await supabase.from('route_optimizations').insert({
    tenant_id: profile?.tenant_id,
    shipment_ids,
    fleet_id: fleet_id || null,
    origin, destination,
    waypoints: optimizedWaypoints,
    total_distance: totalDist,
    total_hours: totalHours,
    fuel_estimate_l: fuelEstimate,
    priority,
    result,
    created_by: profile?.id,
  })

  return NextResponse.json({ data: result })
}
