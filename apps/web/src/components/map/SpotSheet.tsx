'use client'

import { useQuery } from '@tanstack/react-query'
import { spotApi } from '@/lib/api'
import { X, MapPin, Fish, Star, Navigation } from 'lucide-react'
import { biteScoreLabel, biteScoreColor, formatWeight } from '@castly/shared'
import { BiteForecastWidget } from '@/components/ai/BiteForecastWidget'
import { motion, AnimatePresence } from 'framer-motion'

interface Props {
  spotId: string
  onClose: () => void
}

export function SpotSheet({ spotId, onClose }: Props) {
  const { data: spotData, isLoading } = useQuery({
    queryKey: ['spot', spotId],
    queryFn: () => spotApi.get(spotId).then(r => r.data.data),
  })

  const { data: forecastData } = useQuery({
    queryKey: ['spot-forecast', spotId],
    queryFn: () => spotApi.forecast(spotId).then(r => r.data.data),
  })

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="absolute bottom-0 left-0 right-0 z-20 glass-card rounded-t-3xl rounded-b-none max-h-[75vh] overflow-y-auto scrollbar-thin"
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-12 h-1 bg-teal-700 rounded-full" />
        </div>

        <div className="px-5 pb-8">
          {/* Close */}
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1" />
            <button onClick={onClose} className="btn-ghost p-1">
              <X className="w-5 h-5" />
            </button>
          </div>

          {isLoading ? (
            <div className="text-center py-8 text-teal-500">Loading spot...</div>
          ) : spotData ? (
            <>
              {/* Spot header */}
              <div className="mb-4">
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 bg-teal-900/50 border border-teal-700/30 rounded-xl flex items-center justify-center flex-shrink-0">
                    <MapPin className="w-5 h-5 text-teal-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2 className="font-semibold text-lg text-teal-50 leading-tight">{spotData.name}</h2>
                    <p className="text-teal-400 text-sm">{spotData.waterBodyName ?? spotData.waterType}</p>
                  </div>
                  {spotData.isVerified && (
                    <div className="badge bg-teal-900/50 text-teal-400 border border-teal-700/30">
                      <Star className="w-3 h-3" /> Verified
                    </div>
                  )}
                </div>
              </div>

              {/* Bite Forecast */}
              {forecastData && (
                <div className="mb-4">
                  <BiteForecastWidget forecast={forecastData} compact />
                </div>
              )}

              {/* Species */}
              {spotData.speciesPresent?.length > 0 && (
                <div className="mb-4">
                  <p className="text-xs text-teal-500 mb-2 uppercase tracking-wide">Species present</p>
                  <div className="flex flex-wrap gap-1.5">
                    {spotData.speciesPresent.map((s: string) => (
                      <span key={s} className="badge bg-teal-900/40 text-teal-300 border border-teal-800/40">
                        <Fish className="w-3 h-3" /> {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Stats */}
              <div className="grid grid-cols-3 gap-3 mb-4">
                <div className="bg-navy-800/60 rounded-xl p-3 text-center">
                  <div className="text-lg font-bold text-teal-400">{spotData.catchCount}</div>
                  <div className="text-xs text-teal-600">catches</div>
                </div>
                <div className="bg-navy-800/60 rounded-xl p-3 text-center">
                  <div className="text-lg font-bold text-teal-400">
                    {spotData.depthMin && spotData.depthMax
                      ? `${spotData.depthMin}–${spotData.depthMax}m`
                      : 'N/A'}
                  </div>
                  <div className="text-xs text-teal-600">depth</div>
                </div>
                <div className="bg-navy-800/60 rounded-xl p-3 text-center">
                  <div className="text-lg font-bold" style={{ color: biteScoreColor(spotData.avgBiteScore ?? 50) }}>
                    {Math.round(spotData.avgBiteScore ?? 50)}
                  </div>
                  <div className="text-xs text-teal-600">avg score</div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3">
                <button className="btn-primary flex-1 flex items-center justify-center gap-2 text-sm py-2.5">
                  <Navigation className="w-4 h-4" />
                  Navigate
                </button>
                <button className="btn-secondary flex-1 flex items-center justify-center gap-2 text-sm py-2.5">
                  <Fish className="w-4 h-4" />
                  Log catch here
                </button>
              </div>
            </>
          ) : null}
        </div>
      </motion.div>
    </AnimatePresence>
  )
}
