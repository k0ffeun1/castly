'use client'

import { useState, useCallback, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { spotApi, aiApi } from '@/lib/api'
import { useMapStore } from '@/stores/mapStore'
import { Layers, Eye, EyeOff, Plus, Compass } from 'lucide-react'
import { SpotSheet } from '@/components/map/SpotSheet'
import { MapControls } from '@/components/map/MapControls'
import dynamic from 'next/dynamic'

// Dynamic import to avoid SSR issues with mapbox
const FishingMap = dynamic(() => import('@/components/map/FishingMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full bg-navy-900 flex items-center justify-center">
      <div className="text-center">
        <div className="text-4xl mb-3 animate-bounce">🗺️</div>
        <p className="text-teal-400">Loading map...</p>
      </div>
    </div>
  ),
})

export default function MapPage() {
  const { center, zoom, selectedSpotId, setSelectedSpot, ghostMode, toggleGhostMode } = useMapStore()
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null)

  const { data: nearbySpots } = useQuery({
    queryKey: ['spots', 'nearby', center],
    queryFn: () => spotApi.nearby(center[1], center[0], 40).then(r => r.data.data),
    staleTime: 5 * 60 * 1000,
  })

  const { data: forecastData } = useQuery({
    queryKey: ['forecast', center],
    queryFn: () => aiApi.forecast(center[1], center[0]).then(r => r.data.data),
    staleTime: 60 * 60 * 1000,
    enabled: !!center,
  })

  const locateUser = useCallback(() => {
    if (!navigator.geolocation) return
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation([pos.coords.longitude, pos.coords.latitude])
        useMapStore.getState().setCenter([pos.coords.longitude, pos.coords.latitude])
        useMapStore.getState().setZoom(12)
      },
      (err) => console.error('Geolocation error:', err),
    )
  }, [])

  return (
    <div className="relative h-[calc(100vh-8rem)] w-full overflow-hidden">
      {/* Map */}
      <FishingMap
        spots={nearbySpots ?? []}
        center={center}
        zoom={zoom}
        userLocation={userLocation}
        onSpotClick={(id) => setSelectedSpot(id)}
        selectedSpotId={selectedSpotId}
      />

      {/* Top overlay controls */}
      <div className="absolute top-3 left-3 right-3 flex items-center gap-2 z-10">
        {/* Bite score pill */}
        {forecastData && (
          <div className="glass-card px-4 py-2 flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
            <span className="text-sm font-semibold text-teal-100">
              {forecastData.overallScore}/100
            </span>
            <span className="text-xs text-teal-400">bite score</span>
          </div>
        )}

        <div className="flex-1" />

        {/* Ghost mode toggle */}
        <button
          onClick={toggleGhostMode}
          className={`glass-card p-2.5 transition-colors ${ghostMode ? 'border-purple-500/50 text-purple-400' : 'text-teal-400'}`}
          title={ghostMode ? 'Ghost mode ON' : 'Ghost mode OFF'}
        >
          {ghostMode ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
        </button>

        {/* Locate */}
        <button
          onClick={locateUser}
          className="glass-card p-2.5 text-teal-400 hover:text-teal-300 transition-colors"
        >
          <Compass className="w-5 h-5" />
        </button>
      </div>

      {/* Ghost mode banner */}
      {ghostMode && (
        <div className="absolute top-16 left-3 right-3 z-10 bg-purple-900/70 border border-purple-500/30 rounded-xl px-4 py-2.5 text-center">
          <span className="text-purple-300 text-sm">👻 Ghost Mode ON — you&apos;re invisible on the map</span>
        </div>
      )}

      {/* Add spot button */}
      <button
        className="absolute bottom-4 right-4 z-10 bg-teal-500 hover:bg-teal-400 text-white w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg shadow-teal-500/30 transition-colors active:scale-95"
        title="Add new spot"
      >
        <Plus className="w-7 h-7" />
      </button>

      {/* Spot detail sheet */}
      {selectedSpotId && (
        <SpotSheet
          spotId={selectedSpotId}
          onClose={() => setSelectedSpot(null)}
        />
      )}
    </div>
  )
}
