'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import { CreateShipmentPayload } from '@/types'
import { PageHeader, Card, Button } from '@/components/ui'
import { estimateShippingCost, generateTrackingNumber } from '@/lib/utils'
import { ArrowLeft, Package } from 'lucide-react'

const VEHICLE_TYPES = ['pickup','truck_medium','truck_large','tronton','container']
const VEHICLE_LABELS: Record<string,string> = {
  pickup:'Pickup', truck_medium:'Truk Sedang', truck_large:'Truk Besar', tronton:'Tronton', container:'Kontainer'
}

const PROVINCES = [
  'DKI Jakarta','Jawa Barat','Jawa Tengah','DI Yogyakarta','Jawa Timur','Banten',
  'Sumatera Utara','Sumatera Barat','Riau','Jambi','Sumatera Selatan','Bengkulu',
  'Lampung','Kepulauan Bangka Belitung','Kepulauan Riau','Kalimantan Barat',
  'Kalimantan Tengah','Kalimantan Selatan','Kalimantan Timur','Kalimantan Utara',
  'Sulawesi Utara','Sulawesi Tengah','Sulawesi Selatan','Sulawesi Tenggara',
  'Gorontalo','Sulawesi Barat','Maluku','Maluku Utara','Papua','Papua Barat',
  'Bali','Nusa Tenggara Barat','Nusa Tenggara Timur','Aceh'
]

export default function NewShipmentPage() {
  const router = useRouter()
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [form, setForm] = useState({
    sender_name: '', sender_phone: '', sender_address: '', sender_city: '',
    recipient_name: '', recipient_phone: '', recipient_addr: '', recipient_city: '',
    cargo_desc: '', weight_kg: '', volume_m3: '', package_count: '1',
    cargo_value: '', is_fragile: false, special_notes: '',
    priority: 'normal', pickup_date: '', estimated_at: '',
    vehicle_type: 'truck_medium', shipping_cost: '', insurance_cost: '0',
  })

  const set = (k: string, v: any) => setForm(p => ({ ...p, [k]: v }))

  // Auto-estimate cost when weight changes
  function handleWeightChange(v: string) {
    set('weight_kg', v)
    const w = parseFloat(v) || 0
    if (w > 0) {
      const est = estimateShippingCost({ weight_kg: w, distance_km: 500, is_fragile: form.is_fragile })
      set('shipping_cost', String(est))
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const { data: profile } = await supabase.from('profiles').select('tenant_id,id').single()

    const payload = {
      tenant_id: profile?.tenant_id,
      tracking_number: generateTrackingNumber(),
      sender_name: form.sender_name,
      sender_phone: form.sender_phone,
      sender_address: form.sender_address,
      sender_city: form.sender_city,
      recipient_name: form.recipient_name,
      recipient_phone: form.recipient_phone,
      recipient_addr: form.recipient_addr,
      recipient_city: form.recipient_city,
      cargo_desc: form.cargo_desc,
      weight_kg: parseFloat(form.weight_kg),
      volume_m3: form.volume_m3 ? parseFloat(form.volume_m3) : null,
      package_count: parseInt(form.package_count),
      cargo_value: form.cargo_value ? parseFloat(form.cargo_value) : null,
      is_fragile: form.is_fragile,
      special_notes: form.special_notes || null,
      priority: form.priority,
      pickup_date: form.pickup_date || null,
      estimated_at: form.estimated_at || null,
      shipping_cost: parseFloat(form.shipping_cost) || 0,
      insurance_cost: parseFloat(form.insurance_cost) || 0,
      operator_id: profile?.id,
      status: 'pending',
    }

    const { data, error: err } = await supabase.from('shipments').insert(payload).select().single()
    if (err) { setError(err.message); setLoading(false); return }

    // Create initial tracking event
    await supabase.from('tracking_events').insert({
      shipment_id: data.id,
      tenant_id: profile?.tenant_id,
      status: 'pending',
      description: 'Order pengiriman dibuat dan menunggu konfirmasi',
      recorded_by: profile?.id,
    })

    router.push(`/shipments/${data.id}`)
  }

  const InputGroup = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <div><label className="form-label">{label}</label>{children}</div>
  )

  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Order Pengiriman Baru"
        subtitle="Isi detail pengirim, penerima, dan muatan"
        actions={
          <Button variant="secondary" icon={<ArrowLeft size={14} />} onClick={() => router.back()}>
            Kembali
          </Button>
        }
      />

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Sender */}
        <Card>
          <h3 className="text-white font-semibold text-sm mb-4 flex items-center gap-2">
            <Package size={14} className="text-[#5B9FED]" /> Data Pengirim
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <InputGroup label="Nama Pengirim *">
              <input className="form-input" required value={form.sender_name} onChange={e => set('sender_name', e.target.value)} placeholder="PT. Sumber Jaya" />
            </InputGroup>
            <InputGroup label="No. Telepon Pengirim *">
              <input className="form-input" required value={form.sender_phone} onChange={e => set('sender_phone', e.target.value)} placeholder="0812xxxxxxxx" />
            </InputGroup>
            <InputGroup label="Kota Asal *">
              <input className="form-input" required value={form.sender_city} onChange={e => set('sender_city', e.target.value)} placeholder="Jakarta" />
            </InputGroup>
            <InputGroup label="Alamat Pengirim *">
              <input className="form-input" required value={form.sender_address} onChange={e => set('sender_address', e.target.value)} placeholder="Jl. Sudirman No. 1" />
            </InputGroup>
          </div>
        </Card>

        {/* Recipient */}
        <Card>
          <h3 className="text-white font-semibold text-sm mb-4 flex items-center gap-2">
            <Package size={14} className="text-[#22D07A]" /> Data Penerima
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <InputGroup label="Nama Penerima *">
              <input className="form-input" required value={form.recipient_name} onChange={e => set('recipient_name', e.target.value)} placeholder="CV. Maju Bersama" />
            </InputGroup>
            <InputGroup label="No. Telepon Penerima *">
              <input className="form-input" required value={form.recipient_phone} onChange={e => set('recipient_phone', e.target.value)} placeholder="0813xxxxxxxx" />
            </InputGroup>
            <InputGroup label="Kota Tujuan *">
              <input className="form-input" required value={form.recipient_city} onChange={e => set('recipient_city', e.target.value)} placeholder="Surabaya" />
            </InputGroup>
            <InputGroup label="Alamat Penerima *">
              <input className="form-input" required value={form.recipient_addr} onChange={e => set('recipient_addr', e.target.value)} placeholder="Jl. Ahmad Yani No. 5" />
            </InputGroup>
          </div>
        </Card>

        {/* Cargo */}
        <Card>
          <h3 className="text-white font-semibold text-sm mb-4">Detail Muatan</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <InputGroup label="Deskripsi Muatan *">
                <input className="form-input" required value={form.cargo_desc} onChange={e => set('cargo_desc', e.target.value)} placeholder="Elektronik, pakaian, furnitur..." />
              </InputGroup>
            </div>
            <InputGroup label="Berat (kg) *">
              <input className="form-input" type="number" required min="0.1" step="0.1" value={form.weight_kg} onChange={e => handleWeightChange(e.target.value)} placeholder="100" />
            </InputGroup>
            <InputGroup label="Volume (m³)">
              <input className="form-input" type="number" min="0" step="0.01" value={form.volume_m3} onChange={e => set('volume_m3', e.target.value)} placeholder="1.5" />
            </InputGroup>
            <InputGroup label="Jumlah Koli">
              <input className="form-input" type="number" min="1" value={form.package_count} onChange={e => set('package_count', e.target.value)} />
            </InputGroup>
            <InputGroup label="Nilai Barang (Rp)">
              <input className="form-input" type="number" min="0" value={form.cargo_value} onChange={e => set('cargo_value', e.target.value)} placeholder="5000000" />
            </InputGroup>
            <div className="flex items-center gap-3">
              <input type="checkbox" id="fragile" checked={form.is_fragile} onChange={e => set('is_fragile', e.target.checked)} className="w-4 h-4 rounded accent-[#2C7BE5]" />
              <label htmlFor="fragile" className="text-sm text-[#C8DCEF]">Barang Fragile / Mudah Pecah</label>
            </div>
            <InputGroup label="Catatan Khusus">
              <input className="form-input" value={form.special_notes} onChange={e => set('special_notes', e.target.value)} placeholder="Simpan di tempat sejuk..." />
            </InputGroup>
          </div>
        </Card>

        {/* Logistik & Biaya */}
        <Card>
          <h3 className="text-white font-semibold text-sm mb-4">Logistik & Biaya</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <InputGroup label="Prioritas">
              <select className="form-input" value={form.priority} onChange={e => set('priority', e.target.value)}>
                <option value="low">Rendah</option>
                <option value="normal">Normal</option>
                <option value="high">Tinggi</option>
                <option value="urgent">Mendesak</option>
              </select>
            </InputGroup>
            <InputGroup label="Tanggal Jemput">
              <input className="form-input" type="datetime-local" value={form.pickup_date} onChange={e => set('pickup_date', e.target.value)} />
            </InputGroup>
            <InputGroup label="Estimasi Tiba">
              <input className="form-input" type="datetime-local" value={form.estimated_at} onChange={e => set('estimated_at', e.target.value)} />
            </InputGroup>
            <InputGroup label="Biaya Pengiriman (Rp) *">
              <input className="form-input" type="number" required min="0" value={form.shipping_cost} onChange={e => set('shipping_cost', e.target.value)} placeholder="Otomatis dihitung" />
            </InputGroup>
            <InputGroup label="Biaya Asuransi (Rp)">
              <input className="form-input" type="number" min="0" value={form.insurance_cost} onChange={e => set('insurance_cost', e.target.value)} />
            </InputGroup>
            <div className="flex items-end">
              <div className="bg-[rgba(44,123,229,0.1)] border border-[rgba(44,123,229,0.2)] rounded-lg p-3 w-full">
                <p className="text-xs text-[#8BAAC8] mb-1">Total Biaya</p>
                <p className="text-lg font-bold text-white">
                  Rp {((parseFloat(form.shipping_cost)||0)+(parseFloat(form.insurance_cost)||0)).toLocaleString('id-ID')}
                </p>
              </div>
            </div>
          </div>
        </Card>

        {error && (
          <div className="text-[#FF4C6A] text-sm bg-[rgba(255,76,106,0.1)] border border-[rgba(255,76,106,0.2)] rounded-lg px-4 py-3">
            {error}
          </div>
        )}

        <div className="flex gap-3 justify-end">
          <Button variant="secondary" type="button" onClick={() => router.back()}>Batal</Button>
          <Button type="submit" loading={loading}>Simpan Order</Button>
        </div>
      </form>
    </div>
  )
}
