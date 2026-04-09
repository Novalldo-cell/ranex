'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { GpsPosition, Fleet } from '@/types'
import { PageHeader, Card, CardHeader, Table, Badge, Button } from '@/components/ui'
import { FLEET_STATUS_MAP, formatDate } from '@/lib/utils'
import { MapPin, Send, Truck } from 'lucide-react'

export default function TrackingPage() {
  const supabase = createClient()
  const [fleet, setFleet] = useState<Fleet[]>([])
  const [positions, setPositions] = useState<GpsPosition[]>([])
  const [selectedFleet, setSelectedFleet] = useState<string>('')
  const [form, setForm] = useState({
    fleet_id: '', latitude: '', longitude: '', speed_kmh: '',
    location_name: '', notes: '',
  })
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    async function load() {
      const { data: f } = await supabase.from('fleet').select('*').order('plate_number')
      const { data: p } = await supabase.from('gps_positions').select('*, fleet(*)').order('recorded_at', { ascending: false }).limit(50)
      setFleet(f || [])
      setPositions(p || [])
      if (f?.[0]) { setForm(x => ({ ...x, fleet_id: f[0].id })); setSelectedFleet(f[0].id) }
    }
    load()
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const { data: profile } = await supabase.from('profiles').select('id,tenant_id').single()
    await supabase.from('gps_positions').insert({
      tenant_id: profile?.tenant_id,
      fleet_id: form.fleet_id,
      latitude: parseFloat(form.latitude),
      longitude: parseFloat(form.longitude),
      speed_kmh: form.speed_kmh ? parseFloat(form.speed_kmh) : 0,
      location_name: form.location_name || null,
      notes: form.notes || null,
      recorded_by: profile?.id,
    })
    // Refresh
    const { data: p } = await supabase.from('gps_positions').select('*, fleet(*)').order('recorded_at', { ascending: false }).limit(50)
    setPositions(p || [])
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
    setLoading(false)
  }

  const set = (k: string, v: string) => setForm(x => ({ ...x, [k]: v }))

  const cols = [
    { key: 'fleet', header: 'Kendaraan', render: (r: GpsPosition) => (
      <div>
        <div className="text-white font-semibold text-xs">{(r.fleet as any)?.plate_number || '—'}</div>
        <div className="text-[#8BAAC8] text-xs capitalize">{(r.fleet as any)?.vehicle_type?.replace('_',' ')}</div>
      </div>
    )},
    { key: 'coords', header: 'Koordinat', render: (r: GpsPosition) => (
      <span className="font-mono text-xs text-[#5B9FED]">{r.latitude}, {r.longitude}</span>
    )},
    { key: 'location_name', header: 'Lokasi', render: (r: GpsPosition) => r.location_name || '—' },
    { key: 'speed_kmh', header: 'Kecepatan', render: (r: GpsPosition) => (
      r.speed_kmh ? `${r.speed_kmh} km/h` : '—'
    )},
    { key: 'recorded_at', header: 'Waktu', render: (r: GpsPosition) => (
      <span className="text-xs">{formatDate(r.recorded_at)}</span>
    )},
  ]

  return (
    <div>
      <PageHeader title="GPS Tracking Manual" subtitle="Catat posisi armada secara manual" />

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 mb-4">
        {/* Form */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader title="Input Posisi GPS" subtitle="Update lokasi kendaraan" />
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="form-label">Kendaraan *</label>
                <select className="form-input" required value={form.fleet_id} onChange={e => set('fleet_id', e.target.value)}>
                  <option value="">Pilih kendaraan...</option>
                  {fleet.map(f => (
                    <option key={f.id} value={f.id}>{f.plate_number} — {f.vehicle_type?.replace('_',' ')}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="form-label">Latitude *</label>
                  <input className="form-input font-mono text-xs" required value={form.latitude}
                    onChange={e => set('latitude', e.target.value)} placeholder="-6.2088" />
                </div>
                <div>
                  <label className="form-label">Longitude *</label>
                  <input className="form-input font-mono text-xs" required value={form.longitude}
                    onChange={e => set('longitude', e.target.value)} placeholder="106.8456" />
                </div>
              </div>
              <div>
                <label className="form-label">Nama Lokasi</label>
                <input className="form-input" value={form.location_name}
                  onChange={e => set('location_name', e.target.value)} placeholder="Jl. Sudirman, Jakarta" />
              </div>
              <div>
                <label className="form-label">Kecepatan (km/h)</label>
                <input className="form-input" type="number" min="0" max="200" value={form.speed_kmh}
                  onChange={e => set('speed_kmh', e.target.value)} placeholder="0" />
              </div>
              <div>
                <label className="form-label">Catatan</label>
                <input className="form-input" value={form.notes}
                  onChange={e => set('notes', e.target.value)} placeholder="Sedang di rest area..." />
              </div>

              <Button type="submit" loading={loading} icon={<Send size={14} />} className="w-full justify-center">
                {saved ? '✓ Posisi Disimpan!' : 'Update Posisi'}
              </Button>
            </form>
          </Card>
        </div>

        {/* Map (Static visual) */}
        <div className="lg:col-span-3">
          <Card className="h-full flex flex-col">
            <CardHeader title="Peta Posisi Armada" subtitle="Representasi visual" />
            <div className="flex-1 rounded-lg bg-[#091624] map-grid-bg relative overflow-hidden min-h-[300px]">
              <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                <polyline points="18,72 35,58 50,48 65,38 80,25" stroke="rgba(44,123,229,0.35)" strokeWidth="0.5" fill="none" strokeDasharray="2,1.5"/>
              </svg>
              {/* Origin */}
              <div className="absolute" style={{top:'70%',left:'16%'}}>
                <div className="w-3 h-3 rounded-full bg-[#22D07A] border-2 border-white" />
                <div className="text-[9px] text-[#8BAAC8] bg-[#162F50] px-1 rounded mt-0.5 whitespace-nowrap">Jakarta</div>
              </div>
              {/* Moving truck */}
              <div className="absolute" style={{top:'44%',left:'46%'}}>
                <div className="w-3 h-3 rounded-full bg-[#00CFFF] border-2 border-white gps-pulse" />
                <div className="text-[9px] text-[#8BAAC8] bg-[#162F50] px-1 rounded mt-0.5 whitespace-nowrap">B-1234-RX</div>
              </div>
              {/* Dest */}
              <div className="absolute" style={{top:'22%',left:'76%'}}>
                <div className="w-3 h-3 rounded-full bg-[#FF4C6A] border-2 border-white" />
                <div className="text-[9px] text-[#8BAAC8] bg-[#162F50] px-1 rounded mt-0.5 whitespace-nowrap">Surabaya</div>
              </div>
              <div className="absolute bottom-3 left-3 flex items-center gap-3 text-[10px]">
                {[['#22D07A','Asal'],['#00CFFF','Posisi'],['#FF4C6A','Tujuan']].map(([c,l])=>(
                  <div key={l} className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full" style={{background:c}} />
                    <span className="text-[#8BAAC8]">{l}</span>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Positions History */}
      <Card>
        <CardHeader title="Riwayat Posisi GPS" subtitle={`${positions.length} entri terbaru`} />
        <Table data={positions} columns={cols} emptyText="Belum ada data posisi" />
      </Card>
    </div>
  )
}
