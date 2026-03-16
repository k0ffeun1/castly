'use client'

import { Layers } from 'lucide-react'
import { useState } from 'react'
import { useMapStore } from '@/stores/mapStore'

const LAYERS = [
  { key: 'public', label: 'Public spots', emoji: '🌍' },
  { key: 'club', label: 'Club spots', emoji: '🤝' },
  { key: 'private', label: 'My spots', emoji: '🔒' },
  { key: 'heatmap', label: 'Activity heat', emoji: '🔥' },
] as const

export function MapControls() {
  const [open, setOpen] = useState(false)
  const { activeLayer, setActiveLayer, showForecast, toggleForecast } = useMapStore()

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="glass-card p-2.5 text-teal-400 hover:text-teal-300 transition-colors"
      >
        <Layers className="w-5 h-5" />
      </button>

      {open && (
        <div className="absolute top-12 right-0 glass-card p-2 min-w-[160px] space-y-1 z-20">
          {LAYERS.map(layer => (
            <button
              key={layer.key}
              onClick={() => { setActiveLayer(layer.key); setOpen(false) }}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors text-left ${
                activeLayer === layer.key
                  ? 'bg-teal-800/40 text-teal-300'
                  : 'text-teal-500 hover:bg-navy-700/50 hover:text-teal-300'
              }`}
            >
              <span>{layer.emoji}</span>
              <span>{layer.label}</span>
            </button>
          ))}
          <hr className="border-teal-900/30" />
          <button
            onClick={() => { toggleForecast(); setOpen(false) }}
            className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors text-left ${
              showForecast ? 'bg-teal-800/40 text-teal-300' : 'text-teal-500 hover:bg-navy-700/50'
            }`}
          >
            <span>📊</span>
            <span>Bite scores</span>
          </button>
        </div>
      )}
    </div>
  )
}
