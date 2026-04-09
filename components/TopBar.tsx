'use client'
import { Bell, Search } from 'lucide-react'
import { useState } from 'react'
import { Profile, Tenant } from '@/types'

interface TopBarProps {
  profile?: Profile & { tenants?: Tenant }
  tenant?: Tenant
}

export default function TopBar({ profile, tenant }: TopBarProps) {
  const [search, setSearch] = useState('')

  const initials = profile?.full_name
    ?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || 'US'

  return (
    <header className="h-14 bg-[#162F50] border-b border-[rgba(44,123,229,0.18)] flex items-center px-6 gap-4 flex-shrink-0">
      {/* Tenant badge */}
      <div className="flex items-center gap-2 mr-2">
        <span className="text-xs text-[#8BAAC8] bg-[#0B1F3A] border border-[rgba(44,123,229,0.2)] px-2.5 py-1 rounded-full">
          {tenant?.name || 'RANEX Tenant'}
        </span>
        <span className="text-[10px] text-[#00CFFF] font-semibold bg-[rgba(0,207,255,0.08)] px-2 py-0.5 rounded-full">
          {tenant?.plan?.toUpperCase() || 'PRO'}
        </span>
      </div>

      {/* Search */}
      <div className="flex-1 max-w-sm relative">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8BAAC8]" />
        <input
          className="w-full bg-[#0B1F3A] border border-[rgba(44,123,229,0.18)] rounded-lg py-1.5 pl-8 pr-3 text-sm text-white placeholder-[#8BAAC8] focus:border-[#2C7BE5] outline-none transition-colors"
          placeholder="Cari resi, pelanggan..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      <div className="flex-1" />

      {/* Notification */}
      <button className="relative p-2 rounded-lg hover:bg-[#1E3F6A] transition-colors">
        <Bell size={18} className="text-[#8BAAC8]" />
        <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#FF4C6A] rounded-full" />
      </button>

      {/* Avatar */}
      <div className="flex items-center gap-2.5">
        <div className="text-right hidden sm:block">
          <div className="text-sm font-semibold text-white leading-none">{profile?.full_name || 'User'}</div>
          <div className="text-xs text-[#8BAAC8] mt-0.5 capitalize">{profile?.role || 'operator'}</div>
        </div>
        <div className="w-8 h-8 rounded-full bg-[#2C7BE5] flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
          {initials}
        </div>
      </div>
    </header>
  )
}
