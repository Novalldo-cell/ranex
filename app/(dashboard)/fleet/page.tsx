'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { Fleet } from '@/types'
import { PageHeader, Card, CardHeader, Table, Badge, Button, StatCard } from '@/components/ui'
import { FLEET_STATUS_MAP, VEHICLE_TYPE_LABELS, formatDate } from '@/lib/utils'
import { Truck, Plus, X, Edit } from 'lucide-react'

const INITIAL_FORM = {
  plate_number: '', vehicle_type: 'truck_large', brand: '', model: '',
  year: '', capacity_kg: '10000', fuel_type: 'solar', last_service: '',
}

export default function FleetPage() {
  const supabase = createClient()
  const [fleet, setFleet] = useState<Fleet[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState(INITIAL_FORM)
  const [editId, setEditId] = useState<string | null>(null)

  async function load() {
    setLoading(true)
    const { data } = await supabase.from('fleet').select('*, driver:profiles!driver_id(full_name,phone)').order('plate_number')
    setFleet(data || [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const set = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }))

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    const { data: profile } = await supabase.from('profiles').select('tenant_id').single()
    const payload = {
      tenant_id: profile?.tenant_id,
      plate_number: form.plate_number.toUpperCase(),
      vehicle_type: form.vehicle_type,
      brand: form.brand || null,
      model: form.model || null,
      year: form.year ? parseInt(form.year) : null,
      capacity_kg: parseFloat(form.capacity_kg),
      fuel_type: form.fuel_type,
      last_service: form.last_service || null,
    }
    if (editId) {
      await supabase.from('fleet').update(payload).eq('id', editId)
    } else {
      await supabase.from('fleet').insert(payload)
    }
    await load()
    setShowForm(false)
    setEditId(null)
    setForm(INITIAL_FORM)
    setSaving(false)
  }

  async function updateStatus(id: string, status: string) {
    await supabase.from('fleet').update({ status }).eq('id', id)
    load()
  }

  function startEdit(f: Fleet) {
    setForm({
      plate_number: f.plate_number, vehicle_type: f.vehicle_type,
      brand: f.brand || '', model: f.model || '',
      year: f.year?.toString() || '', capacity_kg: f.capacity_kg.toString(),
      fuel_type: f.fuel_type, last_service: f.last_service || '',
    })
    setEditId(f.id)
    setShowForm(true)
  }

  const available = fleet.filter(f => f.status === 'available').length
  const onTrip    = fleet.filter(f => f.status === 'on_trip').length
  const maintenance = fleet.filter(f => f.status === 'maintenance').length

  const cols = [
    { key: 'plate', header: 'No. Plat', render: (r: Fleet) => (
      <span className="font-mono font-bold text-[#5B9FED] text-sm">{r.plate_number}</span>
    )},
    { key: 'vehicle', header: 'Kendaraan', render: (r: Fleet) => (
      <div>
        <div className="text-white text-sm font-medium">{VEHICLE_TYPE_LABELS[r.vehicle_type]}</div>
        <div className="text-[#8BAAC8] text-xs">{r.brand} {r.model} {r.year}</div>
      </div>
    )},
    { key: 'capacity', header: 'Kapasitas', render: (r: Fleet) => (
      <span className="text-sm">{r.capacity_kg.toLocaleString('id-ID')} kg</span>
    )},
    { key: 'fuel_type', header: 'BBM', render: (r: Fleet) => (
      <Badge className="bg-[rgba(44,123,229,0.15)] text-[#5B9FED]">{r.fuel_type}</Badge>
    )},
    { key: 'status', header: 'Status', render: (r: Fleet) => {
      const s = FLEET_STATUS_MAP[r.status]
      return (
        <select
          value={r.status}
          onChange={e => updateStatus(r.id, e.target.value)}
          onClick={e => e.stopPropagation()}
          className="bg-transparent border-none text-xs font-semibold cursor-pointer outline-none"
          style={{ color: r.status === 'available' ? '#22D07A' : r.status === 'on_trip' ? '#5B9FED' : r.status === 'maintenance' ? '#F5A623' : '#8BAAC8' }}
        >
          <option value="available">Tersedia</option>
          <option value="on_trip">Dalam Perjalanan</option>
          <option value="maintenance">Perawatan</option>
          <option value="inactive">Tidak Aktif</option>
        </select>
      )
    }},
    { key: 'driver', header: 'Driver', render: (r: Fleet) => (
      <span className="text-xs">{(r.driver as any)?.full_name || '—'}</span>
    )},
    { key: 'last_service', header: 'Service Terakhir', render: (r: Fleet) => (
      <span className="text-xs">{r.last_service ? new Date(r.last_service).toLocaleDateString('id-ID') : '—'}</span>
    )},
    { key: 'actions', header: '', render: (r: Fleet) => (
      <Button size="sm" variant="ghost" icon={<Edit size={12} />} onClick={() => startEdit(r)}>Edit</Button>
    )},
  ]

  return (
    <div>
      <PageHeader
        title="Manajemen Armada"
        subtitle={`${fleet.length} unit terdaftar`}
        actions={
          <Button icon={<Plus size={14} />} onClick={() => { setShowForm(true); setEditId(null); setForm(INITIAL_FORM) }}>
            Tambah Kendaraan
          </Button>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
        <StatCard label="Total Armada"      value={fleet.length}  icon={<Truck size={18}/>} />
        <StatCard label="Tersedia"          value={available}      sub={`${Math.round(available/Math.max(fleet.length,1)*100)}% dari total`} subColor="text-[#22D07A]" icon={<Truck size={18}/>} />
        <StatCard label="Dalam Perjalanan"  value={onTrip}         icon={<Truck size={18}/>} />
        <StatCard label="Perawatan"         value={maintenance}    subColor="text-[#F5A623]" icon={<Truck size={18}/>} />
      </div>

      {/* Add/Edit Form */}
      {showForm && (
        <Card className="mb-4 border-[#2C7BE5]/40">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-white font-semibold text-sm">{editId ? 'Edit Kendaraan' : 'Tambah Kendaraan Baru'}</h3>
            <button onClick={() => setShowForm(false)} className="text-[#8BAAC8] hover:text-white"><X size={16}/></button>
          </div>
          <form onSubmit={handleSave}>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 mb-4">
              {[
                { label: 'No. Plat *', key: 'plate_number', placeholder: 'B-1234-AB' },
                { label: 'Merk', key: 'brand', placeholder: 'Hino' },
                { label: 'Model', key: 'model', placeholder: 'Dutro' },
                { label: 'Tahun', key: 'year', placeholder: '2022', type: 'number' },
                { label: 'Kapasitas (kg) *', key: 'capacity_kg', placeholder: '10000', type: 'number' },
                { label: 'Service Terakhir', key: 'last_service', type: 'date' },
              ].map(({ label, key, placeholder, type = 'text' }) => (
                <div key={key}>
                  <label className="form-label">{label}</label>
                  <input className="form-input" type={type} required={label.includes('*')}
                    value={(form as any)[key]} onChange={e => set(key, e.target.value)}
                    placeholder={placeholder} />
                </div>
              ))}
              <div>
                <label className="form-label">Jenis *</label>
                <select className="form-input" value={form.vehicle_type} onChange={e => set('vehicle_type', e.target.value)}>
                  {Object.entries(VEHICLE_TYPE_LABELS).map(([v,l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Bahan Bakar</label>
                <select className="form-input" value={form.fuel_type} onChange={e => set('fuel_type', e.target.value)}>
                  <option value="solar">Solar</option>
                  <option value="bensin">Bensin</option>
                  <option value="gas">Gas</option>
                </select>
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="secondary" type="button" onClick={() => setShowForm(false)}>Batal</Button>
              <Button type="submit" loading={saving}>{editId ? 'Simpan Perubahan' : 'Tambah Kendaraan'}</Button>
            </div>
          </form>
        </Card>
      )}

      <Card>
        <Table data={fleet} columns={cols} loading={loading} emptyText="Belum ada armada terdaftar" />
      </Card>
    </div>
  )
}
