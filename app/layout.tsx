import type { Metadata } from 'next'
import { Sora } from 'next/font/google'
import './globals.css'

const sora = Sora({
  subsets: ['latin'],
  variable: '--font-sora',
  weight: ['400', '500', '600', '700'],
})

export const metadata: Metadata = {
  title: { default: 'RANEX', template: '%s | RANEX' },
  description: 'Rantai Angkut Nusantara Expedition — Platform Logistik Modern',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={sora.variable}>
      <body className="min-h-screen bg-[#0B1F3A] font-sans antialiased">
        {children}
      </body>
    </html>
  )
}
