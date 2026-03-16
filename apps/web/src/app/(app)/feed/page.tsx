'use client'

import { useInfiniteQuery } from '@tanstack/react-query'
import { feedApi } from '@/lib/api'
import { CatchCard } from '@/components/catch/CatchCard'
import { BiteForecastBanner } from '@/components/ai/BiteForecastBanner'
import { useInView } from 'react-intersection-observer'
import { useEffect } from 'react'
import { Loader2 } from 'lucide-react'

export default function FeedPage() {
  const { ref, inView } = useInView()

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } = useInfiniteQuery({
    queryKey: ['feed', 'home'],
    queryFn: ({ pageParam = 1 }) => feedApi.home(pageParam).then(r => r.data),
    getNextPageParam: (last) => last.meta.hasNextPage ? (last.meta.page + 1) : undefined,
    initialPageParam: 1,
  })

  useEffect(() => {
    if (inView && hasNextPage) fetchNextPage()
  }, [inView, hasNextPage, fetchNextPage])

  const items = data?.pages.flatMap(p => p.data) ?? []

  return (
    <div className="px-4 py-4 space-y-4">
      {/* AI Daily Forecast Banner */}
      <BiteForecastBanner />

      {/* Feed */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 text-teal-500 animate-spin" />
        </div>
      ) : items.length === 0 ? (
        <div className="glass-card p-8 text-center">
          <div className="text-4xl mb-3">🎣</div>
          <p className="text-teal-300 font-medium mb-1">Your feed is empty</p>
          <p className="text-teal-500 text-sm">Follow anglers or log your first catch to get started</p>
        </div>
      ) : (
        items.map((item: any) => (
          <CatchCard key={item.id} catch={item.catch} />
        ))
      )}

      {/* Load more trigger */}
      <div ref={ref} className="flex justify-center py-4">
        {isFetchingNextPage && <Loader2 className="w-6 h-6 text-teal-600 animate-spin" />}
      </div>
    </div>
  )
}
