import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { ShipmentStatus, Priority, FleetStatus, PaymentStatus } from '@/types'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency', currency: 'IDR', minimumFractionDigits: 0
  }).format(amount)
}

export function formatDate(date: string | null | undefined, opts?: Intl.DateTimeFormatOptions) {
  if (!date) return '—'
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium', timeStyle: 'short', ...opts
  }).format(new Date(date))
}

export function formatWeight(kg: number) {
  return kg >= 1000 ? `${(kg / 1000).toFixed(1)} ton` : `${kg} kg`
}

export const STATUS_MAP: Record<ShipmentStatus, { label: string; color: string }> = {
  pending:            { label: 'Menunggu',        color: 'bg-gray-100 text-gray-700' },
  confirmed:          { label: 'Dikonfirmasi',    color: 'bg-blue-100 text-blue-700' },
  picked_up:          { label: 'Dijemput',        color: 'bg-indigo-100 text-indigo-700' },
  in_transit:         { label: 'Dalam Perjalanan',color: 'bg-sky-100 text-sky-700' },
  at_hub:             { label: 'Di Hub',          color: 'bg-purple-100 text-purple-700' },
  out_for_delivery:   { label: 'Pengiriman Akhir',color: 'bg-orange-100 text-orange-700' },
  delivered:          { label: 'Terkirim',        color: 'bg-green-100 text-green-700' },
  failed:             { label: 'Gagal',           color: 'bg-red-100 text-red-700' },
  cancelled:          { label: 'Dibatalkan',      color: 'bg-red-100 text-red-700' },
  returned:           { label: 'Dikembalikan',    color: 'bg-yellow-100 text-yellow-700' },
}

export const PRIORITY_MAP: Record<Priority, { label: string; color: string }> = {
  low:    { label: 'Rendah',  color: 'bg-gray-100 text-gray-600' },
  normal: { label: 'Normal',  color: 'bg-blue-100 text-blue-600' },
  high:   { label: 'Tinggi', color: 'bg-orange-100 text-orange-600' },
  urgent: { label: 'Mendesak',color: 'bg-red-100 text-red-600' },
}

export const FLEET_STATUS_MAP: Record<FleetStatus, { label: string; color: string }> = {
  available:   { label: 'Tersedia',    color: 'bg-green-100 text-green-700' },
  on_trip:     { label: 'Dalam Perjalanan', color: 'bg-blue-100 text-blue-700' },
  maintenance: { label: 'Perawatan',  color: 'bg-yellow-100 text-yellow-700' },
  inactive:    { label: 'Tidak Aktif',color: 'bg-gray-100 text-gray-500' },
}

export const PAYMENT_STATUS_MAP: Record<PaymentStatus, { label: string; color: string }> = {
  unpaid:   { label: 'Belum Bayar', color: 'bg-red-100 text-red-600' },
  paid:     { label: 'Lunas',       color: 'bg-green-100 text-green-600' },
  invoiced: { label: 'Diinvoice',  color: 'bg-blue-100 text-blue-600' },
  refunded: { label: 'Dikembalikan',color: 'bg-gray-100 text-gray-600' },
}

export const VEHICLE_TYPE_LABELS: Record<string, string> = {
  pickup:       'Pickup',
  truck_medium: 'Truk Sedang',
  truck_large:  'Truk Besar',
  tronton:      'Tronton',
  container:    'Kontainer',
}

// Simple route cost estimation
export function estimateShippingCost(params: {
  weight_kg: number
  distance_km: number
  vehicle_type?: string
  is_fragile?: boolean
}) {
  const { weight_kg, distance_km, is_fragile } = params
  const base = 5000
  const per_km = distance_km * 2000
  const per_kg = weight_kg * 150
  const fragile = is_fragile ? 0.15 : 0
  const total = base + per_km + per_kg
  return Math.round(total * (1 + fragile))
}

// Simple route optimization (greedy nearest neighbor)
export function optimizeRoute(
  origin: string,
  destination: string,
  stops: string[],
  distance_matrix?: Record<string, Record<string, number>>
): string[] {
  // Return stops in given order (real implementation would use OR-Tools / Google Maps)
  return [origin, ...stops, destination]
}

export function generateTrackingNumber() {
  const date = new Date()
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  const rand = Math.floor(Math.random() * 9000 + 1000)
  return `RNX-${y}${m}${d}-${rand}`
}
