# RANEX — Rantai Angkut Nusantara Expedition

Platform SaaS logistik modern dibangun dengan **Next.js 14 + Supabase + TypeScript + Tailwind CSS**.

---

## Fitur

| Modul | Deskripsi |
|---|---|
| Auth + Multi-tenant | Login per perusahaan, RLS Supabase, role-based access |
| Shipment Management | Buat, lacak, update, dan filter pengiriman |
| GPS Tracking Manual | Input koordinat armada, riwayat posisi, realtime via Supabase |
| Route Optimization | Algoritma Nearest-Neighbor, estimasi jarak & BBM |
| Dashboard | Statistik real-time, armada, pendapatan, notifikasi |
| Fleet Management | CRUD armada, status dinamis, assignment driver |
| REST API | Endpoint lengkap untuk integrasi mobile/third-party |

---

## Tech Stack

```
Frontend  : Next.js 14 (App Router) + TypeScript
Styling   : Tailwind CSS + CSS Variables
Backend   : Next.js API Routes (serverless)
Database  : Supabase (PostgreSQL)
Auth      : Supabase Auth (JWT)
Realtime  : Supabase Realtime (WebSocket)
Security  : Row Level Security (RLS) per tenant
```

---

## Struktur Proyek

```
ranex/
├── app/
│   ├── (auth)/
│   │   └── login/           # Halaman login multi-tenant
│   ├── (dashboard)/
│   │   ├── layout.tsx       # Layout dengan sidebar
│   │   ├── dashboard/       # Dashboard utama
│   │   ├── shipments/       # Manajemen pengiriman
│   │   │   ├── page.tsx     # List + filter
│   │   │   ├── new/         # Form order baru
│   │   │   └── [id]/        # Detail + timeline
│   │   ├── tracking/        # GPS tracking manual
│   │   ├── routes/          # Optimasi rute
│   │   └── fleet/           # Manajemen armada
│   └── api/
│       ├── shipments/       # GET list, POST create
│       ├── shipments/[id]/  # GET, PATCH, DELETE
│       ├── tracking/        # GPS positions CRUD
│       ├── routes/optimize/ # POST route optimization
│       ├── fleet/           # GET, POST fleet
│       └── dashboard/       # GET aggregated stats
├── components/
│   ├── Sidebar.tsx
│   ├── TopBar.tsx
│   └── ui/
│       └── index.tsx        # Badge, Button, Card, Table, dll
├── hooks/
│   └── index.ts             # useShipments, useFleet, useGpsPositions, dll
├── lib/
│   ├── supabase.ts          # Browser + Server + Admin client
│   └── utils.ts             # formatCurrency, STATUS_MAP, estimator, dll
├── types/
│   └── index.ts             # TypeScript interfaces lengkap
├── supabase/
│   └── migrations/
│       └── 001_initial.sql  # Schema + RLS + Functions + Seed
└── middleware.ts             # Auth guard + redirect
```

---

## Setup & Instalasi

### 1. Clone & Install

```bash
git clone <repo-url> ranex
cd ranex
npm install
```

### 2. Setup Supabase

1. Buat project baru di [supabase.com](https://supabase.com)
2. Masuk ke **SQL Editor**
3. Copy-paste isi file `supabase/migrations/001_initial.sql` dan jalankan
4. Catat: **Project URL**, **anon key**, **service_role key**

### 3. Environment Variables

```bash
cp .env.example .env.local
# Edit .env.local dengan nilai Supabase Anda
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

### 4. Buat User Demo

Di Supabase Dashboard → **Authentication → Users → Add user**:
- Email: `admin@nusantara.id`
- Password: `ranex2026`

Lalu di SQL Editor:
```sql
INSERT INTO profiles (id, tenant_id, full_name, email, role)
VALUES (
  'id-dari-user-yang-baru-dibuat',
  '11111111-1111-1111-1111-111111111111',
  'Admin Nusantara',
  'admin@nusantara.id',
  'admin'
);
```

### 5. Jalankan Dev Server

```bash
npm run dev
# Buka http://localhost:3000
```

---

## API Endpoints

### Shipments
| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| GET | `/api/shipments` | List pengiriman (filter: status, priority, search, page) |
| POST | `/api/shipments` | Buat pengiriman baru |
| GET | `/api/shipments/[id]` | Detail pengiriman + tracking |
| PATCH | `/api/shipments/[id]` | Update status / data |
| DELETE | `/api/shipments/[id]` | Hapus pengiriman |

### GPS Tracking
| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| GET | `/api/tracking` | Posisi GPS (filter: fleet_id, shipment_id) |
| POST | `/api/tracking` | Catat posisi GPS baru |

### Route Optimization
| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| POST | `/api/routes/optimize` | Hitung rute optimal (nearest-neighbor) |

### Fleet
| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| GET | `/api/fleet` | List armada (filter: status) |
| POST | `/api/fleet` | Tambah kendaraan baru |

### Dashboard
| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| GET | `/api/dashboard` | Stats, fleet summary, popular routes |

---

## Multi-Tenant Architecture

Setiap tabel memiliki kolom `tenant_id`. Row Level Security (RLS) memastikan setiap user hanya bisa melihat data milik tenant-nya sendiri:

```sql
-- Contoh RLS policy
CREATE POLICY shipments_all ON shipments
  FOR ALL USING (tenant_id = my_tenant_id());

-- my_tenant_id() mengambil tenant dari user yang login
CREATE FUNCTION my_tenant_id() RETURNS UUID AS $$
  SELECT tenant_id FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;
```

---

## Role Hierarchy

| Role | Akses |
|------|-------|
| `superadmin` | Semua tenant |
| `admin` | Full akses dalam tenant |
| `operator` | Buat & kelola pengiriman |
| `driver` | View & update status perjalanan |
| `viewer` | Read-only |

---

## Deployment

### Vercel (Rekomendasi)

```bash
npm i -g vercel
vercel deploy
# Set environment variables di Vercel Dashboard
```

### Docker

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

---

## Roadmap

- [ ] Google Maps integration untuk tracking visual
- [ ] Mobile app (React Native / Expo)
- [ ] OCR untuk scan dokumen pengiriman
- [ ] Invoice & billing otomatis
- [ ] Notifikasi WhatsApp / SMS (Twilio)
- [ ] Driver mobile app (GPS auto-update)
- [ ] Analytics & laporan Excel
- [ ] Integrasi marketplace (Tokopedia, Shopee)

---

© 2026 RANEX · Rantai Angkut Nusantara Expedition
