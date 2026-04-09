export type VehicleType = 'pickup' | 'truck_medium' | 'truck_large' | 'tronton' | 'container'
export type FleetStatus = 'available' | 'on_trip' | 'maintenance' | 'inactive'
export type ShipmentStatus =
  | 'pending' | 'confirmed' | 'picked_up' | 'in_transit'
  | 'at_hub' | 'out_for_delivery' | 'delivered' | 'failed' | 'cancelled' | 'returned'
export type Priority = 'low' | 'normal' | 'high' | 'urgent'
export type PaymentStatus = 'unpaid' | 'paid' | 'invoiced' | 'refunded'
export type UserRole = 'superadmin' | 'admin' | 'operator' | 'driver' | 'viewer'
export type Plan = 'starter' | 'pro' | 'enterprise'

export interface Tenant {
  id: string
  name: string
  slug: string
  logo_url?: string
  plan: Plan
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface Profile {
  id: string
  tenant_id: string
  full_name: string
  email: string
  role: UserRole
  avatar_url?: string
  phone?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface Fleet {
  id: string
  tenant_id: string
  plate_number: string
  vehicle_type: VehicleType
  brand?: string
  model?: string
  year?: number
  capacity_kg: number
  status: FleetStatus
  driver_id?: string
  fuel_type: 'solar' | 'bensin' | 'gas'
  last_service?: string
  created_at: string
  updated_at: string
  driver?: Profile
}

export interface Customer {
  id: string
  tenant_id: string
  name: string
  type: 'individual' | 'company'
  email?: string
  phone: string
  address?: string
  city?: string
  province?: string
  created_at: string
  updated_at: string
}

export interface Shipment {
  id: string
  tenant_id: string
  tracking_number: string
  sender_name: string
  sender_phone: string
  sender_address: string
  sender_city: string
  recipient_name: string
  recipient_phone: string
  recipient_addr: string
  recipient_city: string
  cargo_desc: string
  weight_kg: number
  volume_m3?: number
  package_count: number
  cargo_value?: number
  is_fragile: boolean
  special_notes?: string
  fleet_id?: string
  driver_id?: string
  operator_id?: string
  status: ShipmentStatus
  priority: Priority
  pickup_date?: string
  estimated_at?: string
  delivered_at?: string
  shipping_cost: number
  insurance_cost: number
  total_cost: number
  payment_status: PaymentStatus
  created_at: string
  updated_at: string
  fleet?: Fleet
  driver?: Profile
}

export interface TrackingEvent {
  id: string
  shipment_id: string
  tenant_id: string
  status: string
  description: string
  location_name?: string
  latitude?: number
  longitude?: number
  recorded_by?: string
  recorded_at: string
  recorder?: Profile
}

export interface GpsPosition {
  id: string
  tenant_id: string
  fleet_id: string
  shipment_id?: string
  latitude: number
  longitude: number
  speed_kmh?: number
  heading?: number
  location_name?: string
  notes?: string
  recorded_by?: string
  recorded_at: string
  fleet?: Fleet
}

export interface Route {
  id: string
  tenant_id: string
  name: string
  origin_city: string
  dest_city: string
  distance_km?: number
  est_hours?: number
  waypoints: Waypoint[]
  is_active: boolean
  created_at: string
}

export interface Waypoint {
  city: string
  lat?: number
  lng?: number
  notes?: string
  stop_minutes?: number
}

export interface RouteOptimizationResult {
  origin: string
  destination: string
  waypoints: Waypoint[]
  total_distance_km: number
  total_hours: number
  fuel_estimate_l: number
  legs: RouteLeg[]
}

export interface RouteLeg {
  from: string
  to: string
  distance_km: number
  est_hours: number
  notes?: string
}

export interface DashboardStats {
  total_shipments: number
  active_shipments: number
  delivered_today: number
  pending: number
  delayed: number
  revenue_month: number
}

export type ApiResponse<T> = { data: T; error: null } | { data: null; error: string }

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  limit: number
  total_pages: number
}

export interface CreateShipmentPayload {
  sender_name: string
  sender_phone: string
  sender_address: string
  sender_city: string
  recipient_name: string
  recipient_phone: string
  recipient_addr: string
  recipient_city: string
  cargo_desc: string
  weight_kg: number
  volume_m3?: number
  package_count?: number
  cargo_value?: number
  is_fragile?: boolean
  special_notes?: string
  fleet_id?: string
  driver_id?: string
  priority?: Priority
  pickup_date?: string
  estimated_at?: string
  shipping_cost: number
  insurance_cost?: number
}
