'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Fish, Map, PlusCircle, Trophy, User } from 'lucide-react'
import { useAuthStore } from '@/stores/authStore'
import { clsx } from 'clsx'

const navItems = [
  { href: '/app/feed', icon: Fish, label: 'Feed' },
  { href: '/app/map', icon: Map, label: 'Map' },
  { href: '/app/log/new', icon: PlusCircle, label: 'Log', isAction: true },
  { href: '/app/tournaments', icon: Trophy, label: 'Compete' },
  { href: '/app/profile', icon: User, label: 'Profile' },
]

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const { isAuthenticated } = useAuthStore()
  const pathname = usePathname()

  useEffect(() => {
    if (!isAuthenticated) router.replace('/login')
  }, [isAuthenticated, router])

  if (!isAuthenticated) return null

  return (
    <div className="flex flex-col min-h-screen bg-navy-900">
      {/* Top Header */}
      <header className="sticky top-0 z-40 glass-card rounded-none border-0 border-b border-teal-900/30 px-4 py-3">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <Link href="/app/feed" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-teal-500 rounded-xl flex items-center justify-center text-lg">🎣</div>
            <span className="font-display font-bold text-teal-100">CASTLY</span>
          </Link>

          <div className="flex items-center gap-2">
            {/* Bite alert indicator */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-teal-900/40 border border-teal-700/30 rounded-full">
              <div className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
              <span className="text-xs text-teal-300 font-medium">78/100</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-lg mx-auto">
          {children}
        </div>
      </main>

      {/* Bottom nav */}
      <nav className="sticky bottom-0 z-40 glass-card rounded-none border-0 border-t border-teal-900/30">
        <div className="max-w-lg mx-auto flex items-center justify-around px-2 py-2 safe-area-inset-bottom">
          {navItems.map(({ href, icon: Icon, label, isAction }) => {
            const active = pathname.startsWith(href) && !isAction
            return (
              <Link
                key={href}
                href={href}
                className={clsx(
                  'flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl transition-all duration-150',
                  isAction
                    ? 'bg-teal-500 text-white -mt-4 shadow-lg shadow-teal-500/30 px-4 py-3'
                    : active
                    ? 'text-teal-400 bg-teal-900/30'
                    : 'text-navy-400 hover:text-teal-400',
                )}
              >
                <Icon className={isAction ? 'w-6 h-6' : 'w-5 h-5'} />
                <span className={clsx('text-xs', isAction ? 'text-white' : '')}>{label}</span>
              </Link>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
