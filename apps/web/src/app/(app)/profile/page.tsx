'use client'

import { useQuery } from '@tanstack/react-query'
import { authApi, userApi } from '@/lib/api'
import { useAuthStore } from '@/stores/authStore'
import { getLevelName, getXpToNextLevel, formatWeight } from '@castly/shared'
import { Settings, Fish, Map, Trophy, Star, Award } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'

export default function ProfilePage() {
  const user = useAuthStore(s => s.user)

  const { data: profileData } = useQuery({
    queryKey: ['profile', user?.username],
    queryFn: () => userApi.get(user!.username).then(r => r.data.data),
    enabled: !!user?.username,
  })

  const { data: stats } = useQuery({
    queryKey: ['stats', user?.username],
    queryFn: () => userApi.stats(user!.username).then(r => r.data.data),
    enabled: !!user?.username,
  })

  if (!user) return null

  const xpProgress = getXpToNextLevel(user.xpTotal)
  const levelName = getLevelName(user.xpTotal)

  return (
    <div className="px-4 py-4 space-y-5 pb-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-teal-100">Profile</h1>
        <Link href="/app/settings" className="btn-ghost p-2">
          <Settings className="w-5 h-5" />
        </Link>
      </div>

      {/* Profile card */}
      <div className="glass-card p-5">
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 bg-teal-900/50 rounded-2xl flex items-center justify-center overflow-hidden flex-shrink-0">
            {user.avatarUrl ? (
              <Image src={user.avatarUrl} alt={user.displayName} width={64} height={64} className="w-full h-full object-cover" />
            ) : (
              <span className="text-3xl">🎣</span>
            )}
          </div>
          <div className="flex-1">
            <h2 className="font-bold text-xl text-teal-100">{user.displayName}</h2>
            <p className="text-teal-500 text-sm">@{user.username}</p>
            <div className="flex items-center gap-2 mt-1">
              <span className="badge bg-teal-900/40 text-teal-300 border border-teal-700/30">
                {levelName}
              </span>
              {user.subscriptionTier !== 'free' && (
                <span className={`badge ${user.subscriptionTier === 'elite' ? 'bg-amber-900/40 text-amber-300 border border-amber-700/30' : 'bg-teal-900/40 text-teal-400 border border-teal-700/30'}`}>
                  {user.subscriptionTier === 'elite' ? '⭐ Elite' : '✨ Pro'}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* XP Progress */}
        <div className="mt-4">
          <div className="flex justify-between text-xs text-teal-500 mb-1">
            <span>{user.xpTotal.toLocaleString()} XP</span>
            <span>{xpProgress.required - xpProgress.current} to next level</span>
          </div>
          <div className="h-2 bg-navy-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-teal-600 to-teal-400 rounded-full transition-all duration-700"
              style={{ width: `${xpProgress.percent}%` }}
            />
          </div>
        </div>

        {/* Coins */}
        <div className="mt-3 flex items-center gap-2">
          <span className="text-amber-400">🪙</span>
          <span className="text-sm text-teal-300 font-medium">{user.castlyCoins} Castly Coins</span>
        </div>
      </div>

      {/* Follow stats */}
      {profileData && (
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Catches', value: profileData.catchesCount, icon: Fish },
            { label: 'Followers', value: profileData.followersCount, icon: Star },
            { label: 'Following', value: profileData.followingCount, icon: Map },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="glass-card p-3 text-center">
              <div className="font-bold text-xl text-teal-100">{value ?? 0}</div>
              <div className="text-xs text-teal-500 flex items-center justify-center gap-1 mt-0.5">
                <Icon className="w-3 h-3" />
                {label}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Stats */}
      {stats && (
        <div className="glass-card p-4">
          <h3 className="font-semibold text-teal-100 mb-3 flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400" /> Fishing Stats
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Total catches', value: stats.totalCatches },
              { label: 'Unique species', value: stats.uniqueSpecies },
              { label: 'Sessions', value: stats.totalSessions },
              { label: 'Total weight', value: `${stats.totalWeightKg} kg` },
            ].map(({ label, value }) => (
              <div key={label} className="bg-navy-800/60 rounded-xl p-3">
                <div className="font-bold text-lg text-teal-300">{value}</div>
                <div className="text-xs text-teal-600">{label}</div>
              </div>
            ))}
          </div>

          {stats.topSpecies?.length > 0 && (
            <div className="mt-3">
              <p className="text-xs text-teal-600 mb-2">Top species</p>
              <div className="flex flex-wrap gap-1.5">
                {stats.topSpecies.map((s: any) => (
                  <span key={s.species} className="badge bg-teal-900/30 text-teal-300 border border-teal-800/30">
                    🐟 {s.species} <span className="text-teal-500">×{s.count}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Badges */}
      {profileData?.badges?.length > 0 && (
        <div className="glass-card p-4">
          <h3 className="font-semibold text-teal-100 mb-3 flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-400" /> Badges ({profileData.badges.length})
          </h3>
          <div className="grid grid-cols-4 gap-3">
            {profileData.badges.map((b: any) => (
              <div key={b.badgeId} className="flex flex-col items-center gap-1" title={b.badgeName}>
                <div className="w-12 h-12 bg-navy-800 rounded-xl flex items-center justify-center text-2xl">
                  {b.badgeIcon}
                </div>
                <span className="text-[10px] text-teal-500 text-center leading-tight">{b.badgeName}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick actions */}
      <div className="space-y-2">
        <Link href="/app/log" className="glass-card p-4 flex items-center gap-3 hover:border-teal-700/40 transition-colors">
          <Fish className="w-5 h-5 text-teal-400" />
          <span className="text-teal-200">My Catch Diary</span>
        </Link>
        <Link href="/app/marketplace" className="glass-card p-4 flex items-center gap-3 hover:border-teal-700/40 transition-colors">
          <span className="text-lg">🛒</span>
          <span className="text-teal-200">Marketplace</span>
        </Link>
        <Link href="/app/clubs" className="glass-card p-4 flex items-center gap-3 hover:border-teal-700/40 transition-colors">
          <span className="text-lg">🤝</span>
          <span className="text-teal-200">My Clubs</span>
        </Link>
      </div>
    </div>
  )
}
