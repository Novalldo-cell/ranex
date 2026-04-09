'use client'
import { useState, useEffect, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import { Shipment, ShipmentStatus } from '@/types'
import { PageHeader, Table, Badge, Button, Card } from '@/components/ui'
import { STATUS_MAP, PRIORITY_MAP, formatCurrency, formatDate } from '@/lib/utils'
import { Plus, Search, Filter, RefreshCw } from 'lucide-react'

const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: 'Semua Status' },
  { value: 'pending', label: 'Menunggu' },
  { value: 'confirmed', label: 'Dikonfirmasi' },
  { value: 'in_transit', label: 'Dalam Perjalanan' },
  { value: 'delivered', label: 'Terkirim' },
  { value: 'failed', label: 'Gagal' },
  { value: 'cancelled', label: 'Dibatalkan' },
]

const PRIORITY_OPTIONS = [
  { value: '', label: 'Semua Prioritas' },
  { value: 'urgent', label: 'Mendesak' },
  { value: 'high', label: 'Tinggi' },
  { value: 'normal', label: 'Normal' },
  { value: 'low', label: 'Rendah' },
]

export default function ShipmentsPage() {
  const router = useRouter()
  const params = useSearchParams()
  const supabase = createClient()

  const [shipments, setShipments] = useState<Shipment[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState(params.get('status') || '')
  const [priorityFilter, setPriorityFilter] = useState('')
  const [total, setTotal] = useState(0)
  const PAGE_SIZE = 20

  const fetchShipments = useCallback(async () => {
    setLoading(true)
    let q = supabase
      .from('shipments')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .limit(PAGE_SIZE)

    if (statusFilter) q = q.eq('status', statusFilter)
    if (priorityFilter) q = q.eq('priority', priorityFilter)
    if (search) q = q.or(`tracking_number.ilike.%${search}%,sender_name.ilike.%${search}%,recipient_name.ilike.%${search}%,sender_city.ilike.%${search}%,recipient_city.ilike.%${search}%`)

    const { data, count } = await q
    setShipments(data || [])
    setTotal(count || 0)
    setLoading(false)
  }, [search, statusFilter, priorityFilter])

  useEffect(() => {
    const t = setTimeout(fetchShipments, 300)
    return () => clearTimeout(t)
  }, [fetchShipments])

  const columns = [
    {
      key: 'tracking_number', header: 'No. Resi',
      render: (r: Shipment) => (
        <span className="font-mono text-xs font-semibold text-[#5B9FED]">{r.tracking_number}</span>
      )
    },
    {
      key: 'sender', header: 'Pengirim',
      render: (r: Shipment) => (
        <div>
          <div className="text-sm font-medium text-white">{r.sender_name}</div>
          <div className="text-xs text-[#8BAAC8]">{r.sender_city}</div>
        </div>
      )
    },
    {
      key: 'recipient', header: 'Penerima',
      render: (r: Shipment) => (
        <div>
          <div className="text-sm font-medium text-white">{r.recipient_name}</div>
          <div className="text-xs text-[#8BAAC8]">{r.recipient_city}</div>
        </div>
      )
    },
    {
      key: 'cargo', header: 'Muatan',
      render: (r: Shipment) => (
        <div>
          <div className="text-xs">{r.cargo_desc}</div>
          <div className="text-xs text-[#8BAAC8]">{r.weight_kg} kg · {r.package_count} koli</div>
        </div>
      )
    },
    {
      key: 'priority', header: 'Prioritas',
      render: (r: Shipment) => {
        const p = PRIORITY_MAP[r.priority]
        return <Badge className={p.color}>{p.label}</Badge>
      }
    },
    {
      key: 'status', header: 'Status',
      render: (r: Shipment) => {
        const s = STATUS_MAP[r.status]
        return <Badge className={s.color}>{s.label}</Badge>
      }
    },
    {
      key: 'total_cost', header: 'Total Biaya',
      render: (r: Shipment) => (
        <div>
          <div className="text-sm font-semibold">{formatCurrency(r.total_cost)}</div>
          <div className="text-xs text-[#8BAAC8]">{r.payment_status === 'paid' ? '✓ Lunas' : '✗ Belum Bayar'}</div>
        </div>
      )
    },
    {
      key: 'created_at', header: 'Tanggal',
      render: (r: Shipment) => <span className="text-xs">{formatDate(r.created_at)}</span>
    },
  ]

  return (
    <div>
      <PageHeader
        title="Manajemen Pengiriman"
        subtitle={`${total} total pengiriman`}
        actions={
          <>
            <Button icon={<RefreshCw size={14} />} variant="secondary" onClick={fetchShipments} size="sm">
              Refresh
            </Button>
            <Button icon={<Plus size={14} />} onClick={() => router.push('/shipments/new')}>
              Order Baru
            </Button>
          </>
        }
      />

      {/* Filters */}
      <Card className="mb-4">
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8BAAC8]" />
            <input
              className="form-input pl-8"
              placeholder="Cari resi, pengirim, penerima, kota..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select
            className="form-input w-44"
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <select
            className="form-input w-44"
            value={priorityFilter}
            onChange={e => setPriorityFilter(e.target.value)}
          >
            {PRIORITY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <div className="flex items-center gap-1 text-xs text-[#8BAAC8]">
            <Filter size={12} />
            <span>{total} hasil</span>
          </div>
        </div>
      </Card>

      <Card>
        <Table
          data={shipments}
          columns={columns}
          loading={loading}
          emptyText="Tidak ada pengiriman ditemukan"
          onRowClick={r => router.push(`/shipments/${r.id}`)}
        />
      </Card>
    </div>
  )
}
