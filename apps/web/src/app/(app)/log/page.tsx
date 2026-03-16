'use client'

import { useInfiniteQuery } from '@tanstack/react-query'
import { userApi } from '@/lib/api'
import { useAuthStore } from '@/stores/authStore'
import { CatchCard } from '@/components/catch/CatchCard'
import { Plus, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { useInView } from 'react-intersection-observer'
import { useEffect } from 'react'

export default function LogPage() {
  const user = useAuthStore(s => s.user)
  const { ref, inView } = useInView()

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } = useInfiniteQuery({
    queryKey: ['my-catches', user?.username],
    queryFn: ({ pageParam = 1 }) =>
      userApi.catches(user!.username, { page: pageParam }).then(r => r.data),
    getNextPageParam: (last) => last.meta.hasNextPage ? (last.meta.page + 1) : undefined,
    enabled: !!user?.username,
    initialPageParam: 1,
  })

  useEffect(() => {
    if (inView && hasNextPage) fetchNextPage()
  }, [inView, hasNextPage, fetchNextPage])

  const catches = data?.pages.flatMap(p => p.data) ?? []

  return (
    <div className="px-4 py-4 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-teal-100">Catch Diary</h1>
          <p className="text-teal-500 text-sm">{data?.pages[0]?.meta.total ?? 0} catches logged</p>
        </div>
        <Link href="/app/log/new" className="btn-primary text-sm py-2 px-4 flex items-center gap-1">
          <Plus className="w-4 h-4" /> Log
        </Link>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 text-teal-500 animate-spin" />
        </div>
      ) : catches.length === 0 ? (
        <div className="glass-card p-8 text-center">
          <div className="text-4xl mb-3">🎣</div>
          <p className="text-teal-300 font-medium mb-1">No catches yet</p>
          <p className="text-teal-500 text-sm mb-4">Time to go fishing!</p>
          <Link href="/app/log/new" className="btn-primary text-sm py-2 px-6">Log First Catch</Link>
        </div>
      ) : (
        catches.map((c: any) => (
          <CatchCard key={c.id} catch={{ ...c, user: { id: user!.id, username: user!.username, displayName: user!.displayName, avatarUrl: user!.avatarUrl } }} />
        ))
      )}

      <div ref={ref} className="flex justify-center py-4">
        {isFetchingNextPage && <Loader2 className="w-6 h-6 text-teal-600 animate-spin" />}
      </div>
    </div>
  )
}
