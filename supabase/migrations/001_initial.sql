-- ============================================================
-- RANEX — Rantai Angkut Nusantara Expedition
-- Database Schema + RLS Policies
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- TENANTS (Multi-tenant)
-- ============================================================
CREATE TABLE tenants (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        TEXT NOT NULL,
  slug        TEXT NOT NULL UNIQUE,
  logo_url    TEXT,
  plan        TEXT NOT NULL DEFAULT 'starter' CHECK (plan IN ('starter','pro','enterprise')),
  is_active   BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- PROFILES (extends Supabase auth.users)
-- ============================================================
CREATE TABLE profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  tenant_id   UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  full_name   TEXT NOT NULL,
  email       TEXT NOT NULL,
  role        TEXT NOT NULL DEFAULT 'operator' CHECK (role IN ('superadmin','admin','operator','driver','viewer')),
  avatar_url  TEXT,
  phone       TEXT,
  is_active   BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- FLEET (Armada)
-- ============================================================
CREATE TABLE fleet (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id     UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  plate_number  TEXT NOT NULL,
  vehicle_type  TEXT NOT NULL CHECK (vehicle_type IN ('pickup','truck_medium','truck_large','tronton','container')),
  brand         TEXT,
  model         TEXT,
  year          INT,
  capacity_kg   NUMERIC(10,2) NOT NULL DEFAULT 1000,
  status        TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available','on_trip','maintenance','inactive')),
  driver_id     UUID REFERENCES profiles(id),
  fuel_type     TEXT NOT NULL DEFAULT 'solar' CHECK (fuel_type IN ('solar','bensin','gas')),
  last_service  DATE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- CUSTOMERS
-- ============================================================
CREATE TABLE customers (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id   UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  type        TEXT NOT NULL DEFAULT 'individual' CHECK (type IN ('individual','company')),
  email       TEXT,
  phone       TEXT NOT NULL,
  address     TEXT,
  city        TEXT,
  province    TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- SHIPMENTS
-- ============================================================
CREATE TABLE shipments (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id       UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  tracking_number TEXT NOT NULL UNIQUE,
  
  -- Parties
  sender_id       UUID REFERENCES customers(id),
  sender_name     TEXT NOT NULL,
  sender_phone    TEXT NOT NULL,
  sender_address  TEXT NOT NULL,
  sender_city     TEXT NOT NULL,

  recipient_id    UUID REFERENCES customers(id),
  recipient_name  TEXT NOT NULL,
  recipient_phone TEXT NOT NULL,
  recipient_addr  TEXT NOT NULL,
  recipient_city  TEXT NOT NULL,

  -- Cargo
  cargo_desc      TEXT NOT NULL,
  weight_kg       NUMERIC(10,2) NOT NULL,
  volume_m3       NUMERIC(10,4),
  package_count   INT NOT NULL DEFAULT 1,
  cargo_value     NUMERIC(15,2),
  is_fragile      BOOLEAN NOT NULL DEFAULT false,
  special_notes   TEXT,

  -- Assignment
  fleet_id        UUID REFERENCES fleet(id),
  driver_id       UUID REFERENCES profiles(id),
  operator_id     UUID REFERENCES profiles(id),

  -- Status & Timing
  status          TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
    'pending','confirmed','picked_up','in_transit','at_hub',
    'out_for_delivery','delivered','failed','cancelled','returned'
  )),
  priority        TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low','normal','high','urgent')),
  
  pickup_date     TIMESTAMPTZ,
  estimated_at    TIMESTAMPTZ,
  delivered_at    TIMESTAMPTZ,

  -- Finance
  shipping_cost   NUMERIC(15,2) NOT NULL DEFAULT 0,
  insurance_cost  NUMERIC(15,2) NOT NULL DEFAULT 0,
  total_cost      NUMERIC(15,2) GENERATED ALWAYS AS (shipping_cost + insurance_cost) STORED,
  payment_status  TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid','paid','invoiced','refunded')),

  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- SHIPMENT TRACKING HISTORY
-- ============================================================
CREATE TABLE tracking_events (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shipment_id   UUID NOT NULL REFERENCES shipments(id) ON DELETE CASCADE,
  tenant_id     UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  
  status        TEXT NOT NULL,
  description   TEXT NOT NULL,
  location_name TEXT,
  latitude      NUMERIC(10,7),
  longitude     NUMERIC(10,7),
  
  recorded_by   UUID REFERENCES profiles(id),
  recorded_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- GPS TRACKING (Live positions)
-- ============================================================
CREATE TABLE gps_positions (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id   UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  fleet_id    UUID NOT NULL REFERENCES fleet(id) ON DELETE CASCADE,
  shipment_id UUID REFERENCES shipments(id),
  
  latitude    NUMERIC(10,7) NOT NULL,
  longitude   NUMERIC(10,7) NOT NULL,
  speed_kmh   NUMERIC(6,2) DEFAULT 0,
  heading     NUMERIC(6,2),
  location_name TEXT,
  notes       TEXT,
  
  recorded_by UUID REFERENCES profiles(id),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- ROUTES
-- ============================================================
CREATE TABLE routes (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id       UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  origin_city     TEXT NOT NULL,
  dest_city       TEXT NOT NULL,
  distance_km     NUMERIC(10,2),
  est_hours       NUMERIC(6,2),
  waypoints       JSONB DEFAULT '[]',
  is_active       BOOLEAN NOT NULL DEFAULT true,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- ROUTE OPTIMIZATION LOGS
-- ============================================================
CREATE TABLE route_optimizations (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id       UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  shipment_ids    UUID[] NOT NULL,
  fleet_id        UUID REFERENCES fleet(id),
  
  origin          TEXT NOT NULL,
  destination     TEXT NOT NULL,
  waypoints       JSONB DEFAULT '[]',
  
  total_distance  NUMERIC(10,2),
  total_hours     NUMERIC(6,2),
  fuel_estimate_l NUMERIC(8,2),
  priority        TEXT DEFAULT 'shortest',
  
  result          JSONB,
  created_by      UUID REFERENCES profiles(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX idx_profiles_tenant        ON profiles(tenant_id);
CREATE INDEX idx_fleet_tenant           ON fleet(tenant_id);
CREATE INDEX idx_fleet_status           ON fleet(status);
CREATE INDEX idx_customers_tenant       ON customers(tenant_id);
CREATE INDEX idx_shipments_tenant       ON shipments(tenant_id);
CREATE INDEX idx_shipments_status       ON shipments(status);
CREATE INDEX idx_shipments_tracking     ON shipments(tracking_number);
CREATE INDEX idx_shipments_created      ON shipments(created_at DESC);
CREATE INDEX idx_tracking_shipment      ON tracking_events(shipment_id);
CREATE INDEX idx_gps_fleet              ON gps_positions(fleet_id);
CREATE INDEX idx_gps_recorded           ON gps_positions(recorded_at DESC);

-- ============================================================
-- FUNCTIONS
-- ============================================================

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_tenants_updated    BEFORE UPDATE ON tenants    FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_profiles_updated   BEFORE UPDATE ON profiles   FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_fleet_updated      BEFORE UPDATE ON fleet      FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_customers_updated  BEFORE UPDATE ON customers  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_shipments_updated  BEFORE UPDATE ON shipments  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Generate tracking number: RNX-YYYYMMDD-XXXX
CREATE OR REPLACE FUNCTION generate_tracking_number()
RETURNS TEXT AS $$
DECLARE
  seq INT;
  today TEXT;
BEGIN
  today := TO_CHAR(NOW(), 'YYYYMMDD');
  SELECT COUNT(*) + 1 INTO seq FROM shipments WHERE DATE(created_at) = CURRENT_DATE;
  RETURN 'RNX-' || today || '-' || LPAD(seq::TEXT, 4, '0');
END;
$$ LANGUAGE plpgsql;

-- Get tenant_id of current user
CREATE OR REPLACE FUNCTION my_tenant_id()
RETURNS UUID AS $$
  SELECT tenant_id FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Dashboard stats
CREATE OR REPLACE FUNCTION get_dashboard_stats(p_tenant_id UUID)
RETURNS JSON AS $$
DECLARE result JSON;
BEGIN
  SELECT json_build_object(
    'total_shipments',     COUNT(*),
    'active_shipments',    COUNT(*) FILTER (WHERE status IN ('in_transit','picked_up','at_hub','out_for_delivery')),
    'delivered_today',     COUNT(*) FILTER (WHERE status = 'delivered' AND DATE(delivered_at) = CURRENT_DATE),
    'pending',             COUNT(*) FILTER (WHERE status = 'pending'),
    'delayed',             COUNT(*) FILTER (WHERE status IN ('in_transit','out_for_delivery') AND estimated_at < NOW()),
    'revenue_month',       COALESCE(SUM(total_cost) FILTER (WHERE DATE_TRUNC('month', created_at) = DATE_TRUNC('month', NOW())), 0)
  ) INTO result FROM shipments WHERE tenant_id = p_tenant_id;
  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================
ALTER TABLE tenants              ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles             ENABLE ROW LEVEL SECURITY;
ALTER TABLE fleet                ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers            ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipments            ENABLE ROW LEVEL SECURITY;
ALTER TABLE tracking_events      ENABLE ROW LEVEL SECURITY;
ALTER TABLE gps_positions        ENABLE ROW LEVEL SECURITY;
ALTER TABLE routes               ENABLE ROW LEVEL SECURITY;
ALTER TABLE route_optimizations  ENABLE ROW LEVEL SECURITY;

-- TENANTS: only own tenant
CREATE POLICY tenants_select ON tenants FOR SELECT USING (id = my_tenant_id());

-- PROFILES: same tenant
CREATE POLICY profiles_select ON profiles FOR SELECT USING (tenant_id = my_tenant_id());
CREATE POLICY profiles_update ON profiles FOR UPDATE USING (id = auth.uid());

-- FLEET: same tenant
CREATE POLICY fleet_all ON fleet FOR ALL USING (tenant_id = my_tenant_id());

-- CUSTOMERS: same tenant
CREATE POLICY customers_all ON customers FOR ALL USING (tenant_id = my_tenant_id());

-- SHIPMENTS: same tenant
CREATE POLICY shipments_all ON shipments FOR ALL USING (tenant_id = my_tenant_id());

-- TRACKING EVENTS: same tenant
CREATE POLICY tracking_all ON tracking_events FOR ALL USING (tenant_id = my_tenant_id());

-- GPS: same tenant
CREATE POLICY gps_all ON gps_positions FOR ALL USING (tenant_id = my_tenant_id());

-- ROUTES: same tenant
CREATE POLICY routes_all ON routes FOR ALL USING (tenant_id = my_tenant_id());

-- ROUTE OPTIMIZATIONS: same tenant
CREATE POLICY routeopt_all ON route_optimizations FOR ALL USING (tenant_id = my_tenant_id());

-- ============================================================
-- SEED DATA
-- ============================================================

-- Demo tenant
INSERT INTO tenants (id, name, slug, plan) VALUES
  ('11111111-1111-1111-1111-111111111111', 'PT. Nusantara Logistik', 'nusantara', 'pro'),
  ('22222222-2222-2222-2222-222222222222', 'CV. Maju Ekspedisi', 'maju', 'starter');

-- Demo routes
INSERT INTO routes (tenant_id, name, origin_city, dest_city, distance_km, est_hours) VALUES
  ('11111111-1111-1111-1111-111111111111', 'Jakarta - Surabaya', 'Jakarta', 'Surabaya', 800, 14),
  ('11111111-1111-1111-1111-111111111111', 'Surabaya - Denpasar', 'Surabaya', 'Denpasar', 323, 7.5),
  ('11111111-1111-1111-1111-111111111111', 'Makassar - Palu', 'Makassar', 'Palu', 620, 11),
  ('11111111-1111-1111-1111-111111111111', 'Medan - Jakarta', 'Medan', 'Jakarta', 1750, 28);
