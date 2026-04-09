import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase'
import { Shipment, Fleet, GpsPosition, DashboardStats, Profile } from '@/types'

// ── useProfile ──
export function useProfile() {
  const supabase = createClient()
  const [profile, setProfile] = useState<(Profile & { tenants?: any }) | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.from('profiles').select('*, tenants(*)').single().then(({ data }) => {
      setProfile(data)
      setLoading(false)
    })
  }, [])

  return { profile, loading }
}

// ── useShipments ──
export function useShipments(filters?: {
  status?: string; priority?: string; search?: string; limit?: number
}) {
  const supabase = createClient()
  const [shipments, setShipments] = useState<Shipment[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    setLoading(true)
    let q = supabase
      .from('shipments')
      .select('*, fleet(plate_number)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .limit(filters?.limit || 20)

    if (filters?.status)   q = q.eq('status', filters.status)
    if (filters?.priority) q = q.eq('priority', filters.priority)
    if (filters?.search)   q = q.or(
      `tracking_number.ilike.%${filters.search}%,sender_name.ilike.%${filters.search}%,recipient_name.ilike.%${filters.search}%`
    )

    const { data, count } = await q
    setShipments(data || [])
    setTotal(count || 0)
    setLoading(false)
  }, [JSON.stringify(filters)])

  useEffect(() => { fetch() }, [fetch])

  return { shipments, total, loading, refetch: fetch }
}

// ── useFleet ──
export function useFleet(status?: string) {
  const supabase = createClient()
  const [fleet, setFleet] = useState<Fleet[]>([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    setLoading(true)
    let q = supabase.from('fleet').select('*, driver:profiles!driver_id(full_name)').order('plate_number')
    if (status) q = q.eq('status', status)
    const { data } = await q
    setFleet(data || [])
    setLoading(false)
  }, [status])

  useEffect(() => { fetch() }, [fetch])
  return { fleet, loading, refetch: fetch }
}

// ── useGpsPositions ──
export function useGpsPositions(fleetId?: string) {
  const supabase = createClient()
  const [positions, setPositions] = useState<GpsPosition[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      let q = supabase
        .from('gps_positions')
        .select('*, fleet(plate_number, vehicle_type)')
        .order('recorded_at', { ascending: false })
        .limit(100)
      if (fleetId) q = q.eq('fleet_id', fleetId)
      const { data } = await q
      setPositions(data || [])
      setLoading(false)
    }
    load()

    // Realtime subscription
    const channel = supabase
      .channel('gps-realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'gps_positions' }, payload => {
        setPositions(prev => [payload.new as GpsPosition, ...prev.slice(0, 99)])
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [fleetId])

  return { positions, loading }
}

// ── useRealtimeShipment ──
export function useRealtimeShipment(shipmentId: string) {
  const supabase = createClient()
  const [shipment, setShipment] = useState<Shipment | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('shipments')
        .select('*, fleet(*), driver:profiles!driver_id(*), tracking_events(*)')
        .eq('id', shipmentId)
        .single()
      setShipment(data)
      setLoading(false)
    }
    load()

    // Realtime updates
    const channel = supabase
      .channel(`shipment-${shipmentId}`)
      .on('postgres_changes', {
        event: 'UPDATE', schema: 'public', table: 'shipments',
        filter: `id=eq.${shipmentId}`
      }, payload => setShipment(prev => prev ? { ...prev, ...payload.new } : null))
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [shipmentId])

  return { shipment, loading }
}
