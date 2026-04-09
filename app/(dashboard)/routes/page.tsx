'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { Fleet, RouteOptimizationResult } from '@/types'
import { PageHeader, Card, CardHeader, Button, Badge } from '@/components/ui'
import { optimizeRoute } from '@/lib/utils'
import { Route, Clock, Fuel, MapPin, Plus, X } from 'lucide-react'

const MAJOR_CITIES = [
  'Jakarta','Surabaya','Bandung','Medan','Semarang','Makassar','Palembang',
  'Tangerang','Depok','Bekasi','Denpasar','Yogyakarta','Malang','Pekanbaru',
  'Banjarmasin','Padang','Pontianak','Samarinda','Balikpapan','Manado',
  'Ambon','Kupang','Jayapura','Sorong','Palu','Kendari',
]

// Simulated distance matrix (km)
function estimateDist(from: string, to: string): number {
  const coords: Record<string, [number, number]> = {
    Jakarta: [-6.21, 106.85], Surabaya: [-7.25, 112.75], Bandung: [-6.91, 107.61],
    Semarang: [-6.97, 110.42], Yogyakarta: [-7.80, 110.36], Malang: [-7.97, 112.63],
    Medan: [3.59, 98.67], Denpasar: [-8.65, 115.22], Makassar: [-5.15, 119.43],
    Palu: [-0.90, 119.87], Manado: [1.49, 124.84],
  }
  const a = coords[from] || [-6, 106]
  const b = coords[to] || [-6, 106]
  const R = 6371
  const dLat = (b[0] - a[0]) * Math.PI / 180
  const dLon = (b[1] - a[1]) * Math.PI / 180
  const x = Math.sin(dLat/2)**2 + Math.cos(a[0]*Math.PI/180)*Math.cos(b[0]*Math.PI/180)*Math.sin(dLon/2)**2
  return Math.round(R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1-x)) * 1.3) // road factor 1.3
}

export default function RoutesPage() {
  const supabase = createClient()
  const [fleet, setFleet] = useState<Fleet[]>([])
  const [form, setForm] = useState({
    origin: 'Jakarta', destination: 'Surabaya',
    waypoints: [] as string[],
    vehicle_type: 'truck_large', priority: 'shortest',
  })
  const [result, setResult] = useState<RouteOptimizationResult | null>(null)
  const [calculating, setCalculating] = useState(false)
  const [newStop, setNewStop] = useState('')

  useEffect(() => {
    supabase.from('fleet').select('*').eq('status','available').then(({ data }) => setFleet(data || []))
  }, [])

  function addWaypoint() {
    if (newStop && !form.waypoints.includes(newStop)) {
      setForm(p => ({ ...p, waypoints: [...p.waypoints, newStop] }))
      setNewStop('')
    }
  }

  function removeWaypoint(i: number) {
    setForm(p => ({ ...p, waypoints: p.waypoints.filter((_,j) => j !== i) }))
  }

  async function calculate() {
    setCalculating(true)
    await new Promise(r => setTimeout(r, 800)) // simulate processing

    const stops = optimizeRoute(form.origin, form.destination, form.waypoints)
    const legs = []
    let totalDist = 0
    for (let i = 0; i < stops.length - 1; i++) {
      const d = estimateDist(stops[i], stops[i+1])
      totalDist += d
      legs.push({
        from: stops[i], to: stops[i+1],
        distance_km: d,
        est_hours: +(d / 70).toFixed(1),
      })
    }
    const totalHours = +(totalDist / 70).toFixed(1)
    const fuelPerKm = form.vehicle_type === 'truck_large' ? 0.25 :
                      form.vehicle_type === 'tronton'     ? 0.3 :
                      form.vehicle_type === 'pickup'      ? 0.12 : 0.2

    setResult({
      origin: form.origin,
      destination: form.destination,
      waypoints: form.waypoints.map(w => ({ city: w })),
      total_distance_km: totalDist,
      total_hours: totalHours,
      fuel_estimate_l: +(totalDist * fuelPerKm).toFixed(1),
      legs,
    })

    // Save to DB
    const { data: profile } = await supabase.from('profiles').select('id,tenant_id').single()
    await supabase.from('route_optimizations').insert({
      tenant_id: profile?.tenant_id,
      shipment_ids: [],
      origin: form.origin,
      destination: form.destination,
      waypoints: form.waypoints,
      total_distance: totalDist,
      total_hours: totalHours,
      fuel_estimate_l: totalDist * fuelPerKm,
      priority: form.priority,
      result: { legs },
      created_by: profile?.id,
    })

    setCalculating(false)
  }

  return (
    <div>
      <PageHeader title="Optimasi Rute" subtitle="Temukan rute pengiriman paling efisien" />

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Form */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader title="Parameter Rute" />
            <div className="space-y-3">
              <div>
                <label className="form-label">Kota Asal *</label>
                <select className="form-input" value={form.origin} onChange={e => setForm(p=>({...p,origin:e.target.value}))}>
                  {MAJOR_CITIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Kota Tujuan *</label>
                <select className="form-input" value={form.destination} onChange={e => setForm(p=>({...p,destination:e.target.value}))}>
                  {MAJOR_CITIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>

              {/* Waypoints */}
              <div>
                <label className="form-label">Titik Singgah</label>
                <div className="flex gap-2 mb-2">
                  <select className="form-input flex-1" value={newStop} onChange={e => setNewStop(e.target.value)}>
                    <option value="">Pilih kota...</option>
                    {MAJOR_CITIES.filter(c => c !== form.origin && c !== form.destination && !form.waypoints.includes(c))
                      .map(c => <option key={c}>{c}</option>)}
                  </select>
                  <Button size="sm" variant="secondary" icon={<Plus size={14} />} onClick={addWaypoint}>Tambah</Button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {form.waypoints.map((w, i) => (
                    <div key={w} className="flex items-center gap-1 bg-[rgba(44,123,229,0.1)] border border-[rgba(44,123,229,0.2)] rounded-lg px-2 py-1">
                      <span className="text-xs text-[#5B9FED]">{w}</span>
                      <button onClick={() => removeWaypoint(i)} className="text-[#8BAAC8] hover:text-[#FF4C6A]">
                        <X size={10} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="form-label">Jenis Kendaraan</label>
                <select className="form-input" value={form.vehicle_type} onChange={e => setForm(p=>({...p,vehicle_type:e.target.value}))}>
                  <option value="pickup">Pickup (~1 ton)</option>
                  <option value="truck_medium">Truk Sedang (~5 ton)</option>
                  <option value="truck_large">Truk Besar (~10 ton)</option>
                  <option value="tronton">Tronton (~20 ton)</option>
                </select>
              </div>

              <div>
                <label className="form-label">Prioritas Optimasi</label>
                <select className="form-input" value={form.priority} onChange={e => setForm(p=>({...p,priority:e.target.value}))}>
                  <option value="shortest">Jarak Terpendek</option>
                  <option value="fastest">Waktu Tercepat</option>
                  <option value="fuel">Hemat BBM</option>
                </select>
              </div>

              <Button onClick={calculate} loading={calculating} className="w-full justify-center" icon={<Route size={14} />}>
                {calculating ? 'Menghitung Rute...' : 'Hitung Rute Optimal'}
              </Button>
            </div>
          </Card>
        </div>

        {/* Result */}
        <div className="lg:col-span-3 space-y-4">
          {result ? (
            <>
              {/* Summary Stats */}
              <div className="grid grid-cols-3 gap-3">
                {[
                  { icon: Route,  label: 'Total Jarak', value: `${result.total_distance_km.toLocaleString('id-ID')} km` },
                  { icon: Clock,  label: 'Est. Waktu',  value: `${result.total_hours} jam` },
                  { icon: Fuel,   label: 'Est. BBM',    value: `${result.fuel_estimate_l} L` },
                ].map(({ icon: Icon, label, value }) => (
                  <Card key={label}>
                    <div className="flex items-center gap-2 mb-2">
                      <Icon size={14} className="text-[#5B9FED]" />
                      <span className="text-xs text-[#8BAAC8] uppercase tracking-wide">{label}</span>
                    </div>
                    <p className="text-xl font-bold text-white">{value}</p>
                  </Card>
                ))}
              </div>

              {/* Route Legs */}
              <Card>
                <CardHeader title="Detail Perjalanan" />
                <div className="space-y-0">
                  <div className="flex items-start gap-3 pb-3">
                    <div className="flex flex-col items-center">
                      <div className="w-4 h-4 rounded-full bg-[#22D07A] border-2 border-white flex-shrink-0" />
                      <div className="w-0.5 flex-1 bg-[rgba(44,123,229,0.15)] mt-1 min-h-[20px]" />
                    </div>
                    <div>
                      <p className="text-white font-semibold text-sm">{result.origin}</p>
                      <p className="text-xs text-[#8BAAC8]">Titik keberangkatan</p>
                    </div>
                  </div>

                  {result.legs.map((leg, i) => (
                    <div key={i} className="flex items-start gap-3 pb-3">
                      <div className="flex flex-col items-center">
                        <div className={`w-4 h-4 rounded-full flex-shrink-0 flex items-center justify-center text-[8px] font-bold text-white ${
                          i === result.legs.length - 1 ? 'bg-[#FF4C6A]' : 'bg-[#2C7BE5]'
                        }`}>
                          {i === result.legs.length - 1 ? '✓' : i+1}
                        </div>
                        {i < result.legs.length - 1 && <div className="w-0.5 flex-1 bg-[rgba(44,123,229,0.15)] mt-1 min-h-[20px]" />}
                      </div>
                      <div className="flex-1">
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="text-white font-semibold text-sm">{leg.to}</p>
                            <p className="text-xs text-[#8BAAC8]">dari {leg.from}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-[#00CFFF] font-semibold text-sm">{leg.distance_km} km</p>
                            <p className="text-xs text-[#8BAAC8]">~{leg.est_hours} jam</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </>
          ) : (
            <Card className="flex flex-col items-center justify-center py-20 text-center">
              <Route size={40} className="text-[#1E3F6A] mb-4" />
              <p className="text-white font-semibold mb-1">Belum ada rute dihitung</p>
              <p className="text-[#8BAAC8] text-sm">Isi parameter di sebelah kiri dan klik "Hitung Rute Optimal"</p>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
