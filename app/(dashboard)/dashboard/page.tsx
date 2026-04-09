import { createServerSupabaseClient } from '@/lib/supabase'
import { Metadata } from 'next'
import { Package, Truck, CheckCircle, Clock, AlertTriangle, TrendingUp } from 'lucide-react'
import { StatCard, Card, CardHeader, ProgressBar, Badge, Table } from '@/components/ui'
import { Shipment } from '@/types'
import { STATUS_MAP, formatCurrency, formatDate } from '@/lib/utils'
import Link from 'next/link'

export const metadata: Metadata = { title: 'Dashboard' }

export const revalidate = 30

export default async function DashboardPage() {
  const supabase = createServerSupabaseClient()

  const [
    { data: statsRaw },
    { data: recentShipments },
    { data: fleetStats },
    { data: activeShipments },
  ] = await Promise.all([
    supabase.rpc('get_dashboard_stats', { p_tenant_id: (await supabase.from('profiles').select('tenant_id').single()).data?.tenant_id }),
    supabase.from('shipments').select('*').order('created_at', { ascending: false }).limit(6),
    supabase.from('fleet').select('status'),
    supabase.from('shipments').select('status').in('status', ['in_transit', 'out_for_delivery', 'picked_up']),
  ])

  const stats = statsRaw as any || {}

  const fleetAvailable = fleetStats?.filter(f => f.status === 'available').length || 0
  const fleetTotal = fleetStats?.length || 0
  const fleetOnTrip = fleetStats?.filter(f => f.status === 'on_trip').length || 0
  const fleetMaintenance = fleetStats?.filter(f => f.status === 'maintenance').length || 0

  const recentCols = [
    { key: 'tracking_number', header: 'No. Resi', render: (r: Shipment) => (
      <Link href={`/shipments/${r.id}`} className="text-[#5B9FED] hover:text-[#00CFFF] font-mono text-xs font-semibold transition-colors">
        {r.tracking_number}
      </Link>
    )},
    { key: 'route', header: 'Rute', render: (r: Shipment) => (
      <span className="text-xs">{r.sender_city} → {r.recipient_city}</span>
    )},
    { key: 'status', header: 'Status', render: (r: Shipment) => {
      const s = STATUS_MAP[r.status]
      return <Badge className={s.color}>{s.label}</Badge>
    }},
    { key: 'total_cost', header: 'Nilai', render: (r: Shipment) => formatCurrency(r.total_cost) },
    { key: 'created_at', header: 'Dibuat', render: (r: Shipment) => (
      <span className="text-xs">{formatDate(r.created_at)}</span>
    )},
  ]

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          label="Total Pengiriman"
          value={(stats.total_shipments || 0).toLocaleString('id-ID')}
          sub="Sepanjang masa"
          icon={<Package size={18} />}
        />
        <StatCard
          label="Sedang Dikirim"
          value={activeShipments?.length || 0}
          sub={`${stats.delayed || 0} terlambat`}
          subColor={stats.delayed > 0 ? 'text-[#F5A623]' : 'text-[#22D07A]'}
          icon={<Truck size={18} />}
        />
        <StatCard
          label="Terkirim Hari Ini"
          value={stats.delivered_today || 0}
          sub="On-time"
          subColor="text-[#22D07A]"
          icon={<CheckCircle size={18} />}
        />
        <StatCard
          label="Menunggu Proses"
          value={stats.pending || 0}
          sub="Perlu dikonfirmasi"
          subColor={stats.pending > 0 ? 'text-[#F5A623]' : 'text-[#8BAAC8]'}
          icon={<Clock size={18} />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Recent Shipments */}
        <div className="lg:col-span-2 card">
          <CardHeader
            title="Pengiriman Terkini"
            subtitle="6 order terbaru"
            action={
              <Link href="/shipments" className="text-xs text-[#5B9FED] hover:text-[#00CFFF] transition-colors">
                Lihat semua →
              </Link>
            }
          />
          <Table
            data={recentShipments || []}
            columns={recentCols}
            emptyText="Belum ada pengiriman"
          />
        </div>

        {/* Fleet Status */}
        <div className="card">
          <CardHeader title="Status Armada" subtitle={`${fleetTotal} unit total`} />
          <div className="space-y-4">
            <ProgressBar
              value={fleetTotal > 0 ? (fleetAvailable / fleetTotal) * 100 : 0}
              label="Tersedia"
              sublabel={`${fleetAvailable}/${fleetTotal}`}
              color="bg-[#22D07A]"
            />
            <ProgressBar
              value={fleetTotal > 0 ? (fleetOnTrip / fleetTotal) * 100 : 0}
              label="Dalam Perjalanan"
              sublabel={`${fleetOnTrip}`}
              color="bg-[#2C7BE5]"
            />
            <ProgressBar
              value={fleetTotal > 0 ? (fleetMaintenance / fleetTotal) * 100 : 0}
              label="Perawatan"
              sublabel={`${fleetMaintenance}`}
              color="bg-[#F5A623]"
            />
          </div>

          <div className="mt-6 pt-4 border-t border-[rgba(44,123,229,0.12)]">
            <CardHeader title="Pendapatan Bulan Ini" />
            <p className="text-2xl font-bold text-white">{formatCurrency(stats.revenue_month || 0)}</p>
            <p className="text-xs text-[#22D07A] mt-1 flex items-center gap-1">
              <TrendingUp size={12} /> Dari {stats.total_shipments || 0} pengiriman
            </p>
          </div>
        </div>
      </div>

      {/* Alerts */}
      {(stats.delayed || 0) > 0 && (
        <Card>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-[rgba(245,166,35,0.15)] rounded-lg flex items-center justify-center flex-shrink-0">
              <AlertTriangle size={16} className="text-[#F5A623]" />
            </div>
            <div>
              <p className="text-white font-semibold text-sm">
                {stats.delayed} pengiriman terlambat
              </p>
              <p className="text-[#8BAAC8] text-xs">
                Segera tindak lanjuti untuk menjaga kepuasan pelanggan.{' '}
                <Link href="/shipments?status=in_transit" className="text-[#5B9FED]">Lihat sekarang →</Link>
              </p>
            </div>
          </div>
        </Card>
      )}
    </div>
  )
}
