'use client'

import { useQuery } from '@tanstack/react-query'
import { tournamentApi } from '@/lib/api'
import { Trophy, Calendar, Users, Coins } from 'lucide-react'
import Link from 'next/link'
import { clsx } from 'clsx'

const FORMAT_LABELS: Record<string, { label: string; color: string; emoji: string }> = {
  daily_flash: { label: 'Flash', color: 'text-amber-400', emoji: '⚡' },
  weekend: { label: 'Weekend', color: 'text-teal-400', emoji: '🏕️' },
  season_league: { label: 'League', color: 'text-purple-400', emoji: '🏆' },
  club_cup: { label: 'Club Cup', color: 'text-blue-400', emoji: '🥇' },
  branded: { label: 'Sponsored', color: 'text-amber-300', emoji: '⭐' },
  charity: { label: 'Charity', color: 'text-green-400', emoji: '💚' },
}

const STATUS_COLORS: Record<string, string> = {
  open: 'bg-teal-900/40 text-teal-400 border-teal-700/30',
  active: 'bg-amber-900/40 text-amber-400 border-amber-700/30',
  draft: 'bg-navy-700/40 text-teal-600 border-navy-600/30',
  completed: 'bg-navy-700/40 text-teal-700 border-navy-600/30',
}

export default function TournamentsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['tournaments'],
    queryFn: () => tournamentApi.list().then(r => r.data.data),
  })

  const { data: active } = useQuery({
    queryKey: ['tournaments', 'active'],
    queryFn: () => tournamentApi.list({ status: 'active' }).then(r => r.data.data),
  })

  return (
    <div className="px-4 py-4 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-teal-100">Tournaments</h1>
          <p className="text-teal-500 text-sm">Compete. Win. Earn glory.</p>
        </div>
        <Link href="/app/tournaments/create" className="btn-primary text-sm py-2 px-4">
          + Create
        </Link>
      </div>

      {/* Active tournaments */}
      {active?.length > 0 && (
        <div>
          <h2 className="text-xs text-teal-600 uppercase tracking-wide mb-3 font-semibold">🔴 Live Now</h2>
          <div className="space-y-3">
            {active.map((t: any) => <TournamentCard key={t.id} tournament={t} />)}
          </div>
        </div>
      )}

      {/* All tournaments */}
      <div>
        <h2 className="text-xs text-teal-600 uppercase tracking-wide mb-3 font-semibold">All Tournaments</h2>
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="glass-card p-4 animate-pulse h-24" />
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {data?.map((t: any) => <TournamentCard key={t.id} tournament={t} />)}
          </div>
        )}
      </div>
    </div>
  )
}

function TournamentCard({ tournament: t }: { tournament: any }) {
  const format = FORMAT_LABELS[t.format] ?? { label: t.format, color: 'text-teal-400', emoji: '🎣' }
  const now = new Date()
  const starts = new Date(t.startsAt)
  const ends = new Date(t.endsAt)
  const isActive = t.status === 'active'
  const startsIn = Math.ceil((starts.getTime() - now.getTime()) / 86400000)

  return (
    <Link href={`/app/tournaments/${t.id}`}>
      <div className={clsx(
        'glass-card p-4 hover:border-teal-700/40 transition-all duration-200 active:scale-[0.99]',
        isActive && 'border-amber-700/30',
      )}>
        <div className="flex items-start justify-between mb-2">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span>{format.emoji}</span>
              <span className={clsx('text-xs font-semibold', format.color)}>{format.label}</span>
              <span className={clsx('badge border', STATUS_COLORS[t.status])}>
                {t.status}
              </span>
            </div>
            <h3 className="font-semibold text-teal-100 leading-tight">{t.name}</h3>
          </div>
          <Trophy className="w-5 h-5 text-amber-400 flex-shrink-0 mt-1" />
        </div>

        <div className="flex items-center gap-4 text-xs text-teal-500 mt-2">
          <div className="flex items-center gap-1">
            <Users className="w-3.5 h-3.5" />
            <span>{t.participantCount} anglers</span>
          </div>
          <div className="flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" />
            <span>
              {isActive
                ? `Ends ${ends.toLocaleDateString()}`
                : startsIn > 0
                ? `Starts in ${startsIn}d`
                : `Started ${starts.toLocaleDateString()}`}
            </span>
          </div>
          {t.entryFeeCoins > 0 && (
            <div className="flex items-center gap-1">
              <Coins className="w-3.5 h-3.5" />
              <span>{t.entryFeeCoins} coins</span>
            </div>
          )}
        </div>

        {t.sponsorBrand && (
          <div className="mt-2 text-xs text-amber-500/70">Sponsored by {t.sponsorBrand}</div>
        )}
      </div>
    </Link>
  )
}
