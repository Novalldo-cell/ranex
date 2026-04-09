'use client'
import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import { Shipment, TrackingEvent } from '@/types'
import { PageHeader, Card, Badge, Button } from '@/components/ui'
import { STATUS_MAP, PRIORITY_MAP, PAYMENT_STATUS_MAP, formatCurrency, formatDate } from '@/lib/utils'
import { ArrowLeft, MapPin, Package, User, Truck, Clock, CheckCircle, Edit } from 'lucide-react'

const STATUS_SEQUENCE = [
  'pending','confirmed','picked_up','in_transit','at_hub','out_for_delivery','delivered'
] as const

const STATUS_ICONS: Record<string, typeof Package> = {
  pending: Clock, confirmed: CheckCircle, picked_up: Package,
  in_transit: Truck, at_hub: MapPin, out_for_delivery: Truck, delivered: CheckCircle,
}

export default function ShipmentDetailPage() {
  const router = useRouter()
  const { id } = useParams<{ id: string }>()
  const supabase = createClient()

  const [shipment, setShipment] = useState<Shipment | null>(null)
  const [events, setEvents] = useState<TrackingEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [updatingStatus, setUpdatingStatus] = useState('')

  useEffect(() => {
    async function load() {
      const [{ data: s }, { data: e }] = await Promise.all([
        supabase.from('shipments').select('*, fleet(*), driver:profiles!driver_id(*)').eq('id', id).single(),
        supabase.from('tracking_events').select('*, recorder:profiles!recorded_by(*)').eq('shipment_id', id).order('recorded_at', { ascending: false }),
      ])
      setShipment(s)
      setEvents(e || [])
      setLoading(false)
    }
    load()
  }, [id])

  async function updateStatus(newStatus: string) {
    setUpdatingStatus(newStatus)
    const statusLabel = STATUS_MAP[newStatus as keyof typeof STATUS_MAP]?.label || newStatus
    const { data: profile } = await supabase.from('profiles').select('id').single()

    await Promise.all([
      supabase.from('shipments').update({ status: newStatus }).eq('id', id),
      supabase.from('tracking_events').insert({
        shipment_id: id,
        tenant_id: shipment?.tenant_id,
        status: newStatus,
        description: `Status diperbarui menjadi: ${statusLabel}`,
        recorded_by: profile?.id,
      }),
    ])

    setShipment(p => p ? { ...p, status: newStatus as any } : null)
    const { data: e } = await supabase.from('tracking_events').select('*').eq('shipment_id', id).order('recorded_at', { ascending: false })
    setEvents(e || [])
    setUpdatingStatus('')
  }

  if (loading) return <div className="flex items-center justify-center h-64"><div className="spinner" /></div>
  if (!shipment) return <div className="text-center py-16 text-[#8BAAC8]">Pengiriman tidak ditemukan</div>

  const st = STATUS_MAP[shipment.status]
  const pr = PRIORITY_MAP[shipment.priority]
  const py = PAYMENT_STATUS_MAP[shipment.payment_status]
  const curIdx = STATUS_SEQUENCE.indexOf(shipment.status as any)

  const nextStatus = curIdx >= 0 && curIdx < STATUS_SEQUENCE.length - 1
    ? STATUS_SEQUENCE[curIdx + 1] : null

  return (
    <div className="max-w-5xl">
      <PageHeader
        title={shipment.tracking_number}
        subtitle={`${shipment.sender_city} → ${shipment.recipient_city}`}
        actions={
          <Button variant="secondary" icon={<ArrowLeft size={14} />} onClick={() => router.back()}>
            Kembali
          </Button>
        }
      />

      {/* Status bar */}
      <Card className="mb-4">
        <div className="flex flex-wrap items-center gap-3">
          <Badge className={st.color}>{st.label}</Badge>
          <Badge className={pr.color}>{pr.label}</Badge>
          <Badge className={py.color}>{py.label}</Badge>
          <div className="flex-1" />
          {nextStatus && (
            <Button
              size="sm"
              loading={!!updatingStatus}
              onClick={() => updateStatus(nextStatus)}
            >
              {updatingStatus ? 'Memperbarui...' : `→ ${STATUS_MAP[nextStatus]?.label}`}
            </Button>
          )}
          {shipment.status === 'pending' && (
            <Button size="sm" variant="danger" onClick={() => updateStatus('cancelled')}>
              Batalkan
            </Button>
          )}
        </div>

        {/* Progress steps */}
        <div className="mt-4 flex items-center gap-1 overflow-x-auto pb-1">
          {STATUS_SEQUENCE.map((s, i) => {
            const done = curIdx >= i
            const current = curIdx === i
            const Icon = STATUS_ICONS[s] || Package
            return (
              <div key={s} className="flex items-center gap-1 flex-shrink-0">
                <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  current ? 'bg-[#2C7BE5] text-white' :
                  done ? 'bg-[rgba(34,208,122,0.15)] text-[#22D07A]' :
                  'bg-[#0B1F3A] text-[#8BAAC8]'
                }`}>
                  <Icon size={12} />
                  <span>{STATUS_MAP[s]?.label}</span>
                </div>
                {i < STATUS_SEQUENCE.length - 1 && (
                  <div className={`w-4 h-0.5 ${done && curIdx > i ? 'bg-[#22D07A]' : 'bg-[rgba(44,123,229,0.18)]'}`} />
                )}
              </div>
            )
          })}
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left: Details */}
        <div className="lg:col-span-2 space-y-4">
          {/* Sender & Recipient */}
          <Card>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="form-label mb-2 flex items-center gap-1.5"><User size={11} /> Pengirim</p>
                <p className="text-white font-semibold">{shipment.sender_name}</p>
                <p className="text-[#8BAAC8] text-sm">{shipment.sender_phone}</p>
                <p className="text-[#8BAAC8] text-sm mt-1">{shipment.sender_address}</p>
                <p className="text-[#5B9FED] text-sm font-medium">{shipment.sender_city}</p>
              </div>
              <div>
                <p className="form-label mb-2 flex items-center gap-1.5"><User size={11} /> Penerima</p>
                <p className="text-white font-semibold">{shipment.recipient_name}</p>
                <p className="text-[#8BAAC8] text-sm">{shipment.recipient_phone}</p>
                <p className="text-[#8BAAC8] text-sm mt-1">{shipment.recipient_addr}</p>
                <p className="text-[#5B9FED] text-sm font-medium">{shipment.recipient_city}</p>
              </div>
            </div>
          </Card>

          {/* Cargo */}
          <Card>
            <p className="form-label mb-3 flex items-center gap-1.5"><Package size={11} /> Detail Muatan</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Deskripsi', value: shipment.cargo_desc },
                { label: 'Berat', value: `${shipment.weight_kg} kg` },
                { label: 'Jumlah Koli', value: `${shipment.package_count} koli` },
                { label: 'Nilai Barang', value: shipment.cargo_value ? formatCurrency(shipment.cargo_value) : '—' },
              ].map(({ label, value }) => (
                <div key={label}>
                  <p className="text-xs text-[#8BAAC8] mb-1">{label}</p>
                  <p className="text-sm text-white font-medium">{value}</p>
                </div>
              ))}
              {shipment.is_fragile && (
                <div className="col-span-2 bg-[rgba(245,166,35,0.1)] border border-[rgba(245,166,35,0.2)] rounded-lg px-3 py-2 text-xs text-[#F5A623]">
                  ⚠️ Barang Fragile — Harap Hati-Hati
                </div>
              )}
            </div>
            {shipment.special_notes && (
              <div className="mt-3 pt-3 border-t border-[rgba(44,123,229,0.12)]">
                <p className="text-xs text-[#8BAAC8] mb-1">Catatan Khusus</p>
                <p className="text-sm text-[#C8DCEF]">{shipment.special_notes}</p>
              </div>
            )}
          </Card>

          {/* Timeline */}
          <Card>
            <p className="form-label mb-4 flex items-center gap-1.5"><Clock size={11} /> Riwayat Tracking</p>
            <div className="space-y-0">
              {events.map((ev, i) => (
                <div key={ev.id} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <div className={`w-3 h-3 rounded-full flex-shrink-0 mt-1 ${i === 0 ? 'bg-[#2C7BE5]' : 'bg-[#1E3F6A]'}`} />
                    {i < events.length - 1 && <div className="w-0.5 flex-1 bg-[rgba(44,123,229,0.15)] my-1 min-h-[20px]" />}
                  </div>
                  <div className="pb-4">
                    <p className="text-xs text-[#8BAAC8] mb-0.5">{formatDate(ev.recorded_at)}</p>
                    <p className="text-sm text-white font-medium">{ev.description}</p>
                    {ev.location_name && (
                      <p className="text-xs text-[#8BAAC8] flex items-center gap-1 mt-0.5">
                        <MapPin size={10} /> {ev.location_name}
                      </p>
                    )}
                  </div>
                </div>
              ))}
              {events.length === 0 && (
                <p className="text-[#8BAAC8] text-sm">Belum ada history tracking</p>
              )}
            </div>
          </Card>
        </div>

        {/* Right: Summary */}
        <div className="space-y-4">
          <Card>
            <p className="form-label mb-3">Ringkasan Biaya</p>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-[#8BAAC8]">Biaya Pengiriman</span>
                <span className="text-white">{formatCurrency(shipment.shipping_cost)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[#8BAAC8]">Biaya Asuransi</span>
                <span className="text-white">{formatCurrency(shipment.insurance_cost)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold pt-2 border-t border-[rgba(44,123,229,0.12)]">
                <span className="text-white">Total</span>
                <span className="text-[#00CFFF]">{formatCurrency(shipment.total_cost)}</span>
              </div>
            </div>
          </Card>

          <Card>
            <p className="form-label mb-3">Jadwal</p>
            <div className="space-y-3">
              {[
                { label: 'Tanggal Order', value: formatDate(shipment.created_at) },
                { label: 'Jemput', value: formatDate(shipment.pickup_date) },
                { label: 'Estimasi Tiba', value: formatDate(shipment.estimated_at) },
                { label: 'Terkirim', value: formatDate(shipment.delivered_at) },
              ].map(({ label, value }) => (
                <div key={label}>
                  <p className="text-xs text-[#8BAAC8]">{label}</p>
                  <p className="text-sm text-white font-medium">{value}</p>
                </div>
              ))}
            </div>
          </Card>

          {shipment.fleet && (
            <Card>
              <p className="form-label mb-3 flex items-center gap-1.5"><Truck size={11} /> Armada</p>
              <p className="text-white font-semibold">{(shipment.fleet as any).plate_number}</p>
              <p className="text-[#8BAAC8] text-sm capitalize">{(shipment.fleet as any).vehicle_type?.replace('_',' ')}</p>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
