'use client'

import { useQuery } from '@tanstack/react-query'
import { clubApi } from '@/lib/api'
import { Users, Lock, Globe, Plus, Trophy } from 'lucide-react'
import Link from 'next/link'

export default function ClubsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['clubs'],
    queryFn: () => clubApi.list().then(r => r.data.data),
  })

  return (
    <div className="px-4 py-4 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-teal-100">Clubs</h1>
          <p className="text-teal-500 text-sm">Fish together, grow together</p>
        </div>
        <Link href="/app/clubs/create" className="btn-primary text-sm py-2 px-4 flex items-center gap-1">
          <Plus className="w-4 h-4" /> Create
        </Link>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => <div key={i} className="glass-card h-20 animate-pulse" />)}
        </div>
      ) : (
        <div className="space-y-3">
          {data?.map((club: any) => (
            <Link key={club.id} href={`/app/clubs/${club.id}`}>
              <div className="glass-card p-4 flex items-center gap-3 hover:border-teal-700/40 transition-colors active:scale-[0.99]">
                <div className="w-12 h-12 bg-teal-900/50 rounded-xl flex items-center justify-center flex-shrink-0 text-2xl">
                  {club.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={club.avatarUrl} alt={club.name} className="w-full h-full object-cover rounded-xl" />
                  ) : '🤝'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-teal-100 truncate">{club.name}</h3>
                    {club.isPrivate
                      ? <Lock className="w-3.5 h-3.5 text-teal-600 flex-shrink-0" />
                      : <Globe className="w-3.5 h-3.5 text-teal-600 flex-shrink-0" />}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-teal-500 mt-0.5">
                    <span className="flex items-center gap-1">
                      <Users className="w-3 h-3" /> {club.memberCount}
                    </span>
                    {club.region && <span>📍 {club.region}</span>}
                    {club.specialization?.slice(0, 2).map((s: string) => (
                      <span key={s} className="badge bg-teal-900/30 text-teal-500">{s}</span>
                    ))}
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {data?.length === 0 && (
        <div className="glass-card p-8 text-center">
          <Users className="w-10 h-10 text-teal-700 mx-auto mb-3" />
          <p className="text-teal-400 mb-2">No clubs yet</p>
          <Link href="/app/clubs/create" className="btn-primary text-sm py-2 px-4">Create the first one</Link>
        </div>
      )}
    </div>
  )
}
