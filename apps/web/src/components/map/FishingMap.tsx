'use client'

import { useRef, useEffect, useState } from 'react'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { biteScoreColor } from '@castly/shared'

mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? 'pk.demo'

interface Spot {
  id: string
  name: string
  latitude: number
  longitude: number
  waterType: string
  catchCount: number
  isVerified: boolean
  avgBiteScore?: number | null
}

interface Props {
  spots: Spot[]
  center: [number, number]
  zoom: number
  userLocation: [number, number] | null
  selectedSpotId: string | null
  onSpotClick: (id: string) => void
}

const WATER_TYPE_EMOJI: Record<string, string> = {
  river: '🌊',
  lake: '💧',
  sea: '🌊',
  reservoir: '💦',
  pond: '🫧',
  canal: '🛤️',
}

export default function FishingMap({ spots, center, zoom, userLocation, selectedSpotId, onSpotClick }: Props) {
  const mapContainer = useRef<HTMLDivElement>(null)
  const map = useRef<mapboxgl.Map | null>(null)
  const markers = useRef<mapboxgl.Marker[]>([])

  useEffect(() => {
    if (!mapContainer.current || map.current) return

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/dark-v11',
      center,
      zoom,
      attributionControl: false,
    })

    map.current.on('load', () => {
      // Custom water color
      map.current?.setPaintProperty('water', 'fill-color', '#0a1929')
    })

    return () => {
      map.current?.remove()
      map.current = null
    }
  }, [])

  // Update center/zoom
  useEffect(() => {
    if (!map.current) return
    map.current.flyTo({ center, zoom, duration: 1200 })
  }, [center, zoom])

  // Render spot markers
  useEffect(() => {
    if (!map.current) return

    // Remove old markers
    markers.current.forEach(m => m.remove())
    markers.current = []

    spots.forEach(spot => {
      const score = spot.avgBiteScore ?? 50
      const color = biteScoreColor(score)
      const emoji = WATER_TYPE_EMOJI[spot.waterType] ?? '🎣'
      const isSelected = spot.id === selectedSpotId

      const el = document.createElement('div')
      el.className = 'spot-marker'
      el.style.cssText = `
        cursor: pointer;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 2px;
        transition: transform 0.15s ease;
      `

      el.innerHTML = `
        <div style="
          width: ${isSelected ? 44 : 36}px;
          height: ${isSelected ? 44 : 36}px;
          border-radius: 50% 50% 50% 0;
          transform: rotate(-45deg);
          background: ${isSelected ? color : '#0f2238'};
          border: 2px solid ${color};
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 0 ${isSelected ? 16 : 8}px ${color}60;
          transition: all 0.15s ease;
        ">
          <span style="transform: rotate(45deg); font-size: ${isSelected ? 20 : 16}px;">${emoji}</span>
        </div>
        <div style="
          background: ${color};
          color: white;
          border-radius: 10px;
          padding: 1px 6px;
          font-size: 10px;
          font-weight: 700;
          white-space: nowrap;
        ">${Math.round(score)}</div>
      `

      el.addEventListener('click', () => onSpotClick(spot.id))
      el.addEventListener('mouseenter', () => el.style.transform = 'scale(1.1)')
      el.addEventListener('mouseleave', () => el.style.transform = 'scale(1)')

      const marker = new mapboxgl.Marker({ element: el, anchor: 'bottom' })
        .setLngLat([spot.longitude, spot.latitude])
        .addTo(map.current!)

      markers.current.push(marker)
    })
  }, [spots, selectedSpotId, onSpotClick])

  // User location marker
  useEffect(() => {
    if (!map.current || !userLocation) return

    const el = document.createElement('div')
    el.innerHTML = `
      <div style="
        width: 16px; height: 16px;
        background: #14b8a6;
        border: 3px solid white;
        border-radius: 50%;
        box-shadow: 0 0 0 8px rgba(20,184,166,0.2);
      " />
    `

    new mapboxgl.Marker({ element: el })
      .setLngLat(userLocation)
      .addTo(map.current)
  }, [userLocation])

  return (
    <div
      ref={mapContainer}
      className="w-full h-full rounded-none"
      style={{ touchAction: 'none' }}
    />
  )
}
