'use client'

import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { aiApi } from '@/lib/api'
import { biteScoreLabel, biteScoreColor } from '@castly/shared'
import { TrendingUp, Clock } from 'lucide-react'
import Link from 'next/link'

export function BiteForecastBanner() {
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null)

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (p) => setLocation({ lat: p.coords.latitude, lng: p.coords.longitude }),
        () => setLocation({ lat: 55.75, lng: 37.6 }), // Moscow fallback
      )
    } else {
      setLocation({ lat: 55.75, lng: 37.6 })
    }
  }, [])

  const { data, isLoading } = useQuery({
    queryKey: ['forecast', 'banner', location],
    queryFn: () => aiApi.forecast(location!.lat, location!.lng).then(r => r.data.data),
    enabled: !!location,
    staleTime: 60 * 60 * 1000,
  })

  if (isLoading || !data) {
    return (
      <div className="glass-card p-4 animate-pulse">
        <div className="h-4 bg-teal-900/40 rounded w-48 mb-2" />
        <div className="h-3 bg-teal-900/30 rounded w-full" />
      </div>
    )
  }

  const score = data.overallScore
  const label = biteScoreLabel(score)
  const color = biteScoreColor(score)
  const bestWindow = data.bestWindows?.[0]

  return (
    <Link href="/app/map" className="block">
      <div
        className="glass-card p-4 border transition-colors duration-200"
        style={{ borderColor: `${color}30` }}
      >
        <div className="flex items-start justify-between mb-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4" style={{ color }} />
            <span className="text-xs text-teal-500 font-medium uppercase tracking-wide">Today&apos;s Bite Forecast</span>
          </div>
          <div
            className="text-2xl font-bold font-mono"
            style={{ color }}
          >
            {score}
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <span className="font-semibold text-teal-100">{label}</span>
            <p className="text-xs text-teal-500 mt-0.5 line-clamp-1">{data.explanation}</p>
          </div>

          {bestWindow && (
            <div className="flex items-center gap-1 text-xs text-teal-400 bg-teal-900/30 px-2 py-1 rounded-lg ml-3 flex-shrink-0">
              <Clock className="w-3 h-3" />
              <span>{bestWindow.startTime}</span>
            </div>
          )}
        </div>

        {/* Score bar */}
        <div className="mt-3 h-1.5 bg-navy-700 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{ width: `${score}%`, backgroundColor: color }}
          />
        </div>
      </div>
    </Link>
  )
}
