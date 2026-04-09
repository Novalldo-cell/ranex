'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, Truck, MapPin, Route, Package,
  Users, Settings, LogOut, ChevronRight
} from 'lucide-react'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'

const NAV = [
  { href: '/dashboard',  icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/shipments',  icon: Package,          label: 'Pengiriman' },
  { href: '/tracking',   icon: MapPin,           label: 'Tracking GPS' },
  { href: '/routes',     icon: Route,            label: 'Optimasi Rute' },
  { href: '/fleet',      icon: Truck,            label: 'Armada' },
  { href: '/customers',  icon: Users,            label: 'Pelanggan' },
]

const BOTTOM_NAV = [
  { href: '/settings', icon: Settings, label: 'Pengaturan' },
]

export default function Sidebar({ role }: { role?: string }) {
  const path = usePathname()
  const router = useRouter()
  const supabase = createClient()

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <aside className="w-56 flex-shrink-0 bg-[#162F50] border-r border-[rgba(44,123,229,0.18)] flex flex-col">
      {/* Logo */}
      <div className="h-14 flex items-center px-4 border-b border-[rgba(44,123,229,0.18)]">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 bg-[#2C7BE5] rounded-lg flex items-center justify-center flex-shrink-0">
            <Package size={14} className="text-white" />
          </div>
          <span className="text-base font-bold text-white tracking-wider">
            RAN<span className="text-[#00CFFF]">EX</span>
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-3 px-2 space-y-0.5 overflow-y-auto">
        {NAV.map(({ href, icon: Icon, label }) => {
          const active = path === href || path.startsWith(href + '/')
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all group',
                active
                  ? 'bg-[#2C7BE5] text-white nav-active'
                  : 'text-[#8BAAC8] hover:bg-[#1E3F6A] hover:text-white'
              )}
            >
              <Icon size={16} className={active ? 'text-white' : 'text-[#8BAAC8] group-hover:text-white'} />
              <span>{label}</span>
              {active && <ChevronRight size={12} className="ml-auto opacity-60" />}
            </Link>
          )
        })}
      </nav>

      {/* Bottom */}
      <div className="py-3 px-2 border-t border-[rgba(44,123,229,0.18)] space-y-0.5">
        {BOTTOM_NAV.map(({ href, icon: Icon, label }) => (
          <Link
            key={href}
            href={href}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-[#8BAAC8] hover:bg-[#1E3F6A] hover:text-white transition-all"
          >
            <Icon size={16} />
            <span>{label}</span>
          </Link>
        ))}
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-[#8BAAC8] hover:bg-[rgba(255,76,106,0.1)] hover:text-[#FF4C6A] transition-all"
        >
          <LogOut size={16} />
          <span>Keluar</span>
        </button>
      </div>
    </aside>
  )
}
