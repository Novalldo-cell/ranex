'use client'
import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import { Package, Eye, EyeOff, AlertCircle } from 'lucide-react'

const DEMO_TENANTS = [
  { id: '11111111-1111-1111-1111-111111111111', name: 'PT Nusantara Logistik', code: '#001' },
  { id: '22222222-2222-2222-2222-222222222222', name: 'CV Maju Ekspedisi', code: '#002' },
  { id: '33333333-3333-3333-3333-333333333333', name: 'PT Delta Kargo', code: '#003' },
]

export default function LoginPage() {
  const router = useRouter()
  const params = useSearchParams()
  const supabase = createClient()

  const [selectedTenant, setSelectedTenant] = useState(DEMO_TENANTS[0].id)
  const [email, setEmail] = useState('admin@nusantara.id')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) { setError(error.message); setLoading(false); return }
    const redirect = params.get('redirect') || '/dashboard'
    router.push(redirect)
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      {/* Background decoration */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] right-[-10%] w-96 h-96 rounded-full bg-blue-600/5 blur-3xl" />
        <div className="absolute bottom-[-10%] left-[-5%] w-80 h-80 rounded-full bg-cyan-400/5 blur-3xl" />
      </div>

      <div className="w-full max-w-sm relative">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-[#2C7BE5] rounded-xl flex items-center justify-center">
              <Package size={20} className="text-white" />
            </div>
            <span className="text-2xl font-bold text-white tracking-wide">
              RAN<span className="text-[#00CFFF]">EX</span>
            </span>
          </div>
          <p className="text-[#8BAAC8] text-sm">Rantai Angkut Nusantara Expedition</p>
        </div>

        {/* Card */}
        <div className="card p-6">
          <h1 className="text-white font-bold text-lg mb-1">Masuk ke Akun Anda</h1>
          <p className="text-[#8BAAC8] text-sm mb-6">Pilih perusahaan dan masukkan kredensial</p>

          {/* Tenant Selector */}
          <div className="mb-5">
            <label className="form-label">Perusahaan</label>
            <div className="grid grid-cols-3 gap-2">
              {DEMO_TENANTS.map(t => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTenant(t.id)}
                  className={`p-3 rounded-lg border text-xs text-center transition-all cursor-pointer ${
                    selectedTenant === t.id
                      ? 'border-[#2C7BE5] bg-[rgba(44,123,229,0.12)] text-[#5B9FED]'
                      : 'border-[rgba(44,123,229,0.18)] bg-[#0B1F3A] text-[#8BAAC8] hover:border-[#2C7BE5]/50'
                  }`}
                >
                  <div className="font-semibold truncate">{t.name.split(' ')[0]}</div>
                  <div className="text-[#00CFFF] font-bold mt-0.5">{t.code}</div>
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="form-label">Email</label>
              <input
                className="form-input"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="admin@perusahaan.id"
                required
              />
            </div>

            <div>
              <label className="form-label">Password</label>
              <div className="relative">
                <input
                  className="form-input pr-10"
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8BAAC8] hover:text-white"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 text-[#FF4C6A] text-sm bg-[rgba(255,76,106,0.1)] border border-[rgba(255,76,106,0.2)] rounded-lg px-3 py-2">
                <AlertCircle size={14} />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full flex items-center justify-center gap-2 py-2.5"
            >
              {loading ? <div className="spinner" /> : 'Masuk Sekarang'}
            </button>
          </form>

          <div className="mt-4 text-center">
            <a href="/forgot-password" className="text-xs text-[#8BAAC8] hover:text-[#5B9FED] transition-colors">
              Lupa password?
            </a>
          </div>
        </div>

        <p className="text-center text-xs text-[#8BAAC8]/60 mt-6">
          © 2026 RANEX · Rantai Angkut Nusantara Expedition
        </p>
      </div>
    </div>
  )
}
