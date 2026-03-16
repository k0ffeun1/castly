'use client'

import { biteScoreColor, biteScoreLabel } from '@castly/shared'
import { Cloud, Wind, Moon } from 'lucide-react'
import { clsx } from 'clsx'

interface Props {
  forecast: {
    overallScore: number
    confidence: number
    bySpecies?: Record<string, number>
    bestWindows?: { startTime: string; endTime: string; score: number; reason: string }[]
    explanation?: string
    moonPhase?: string
    pressure?: string
    hourly?: { hour: number; score: number }[]
  }
  compact?: boolean
}

export function BiteForecastWidget({ forecast, compact = false }: Props) {
  const { overallScore, bestWindows, explanation, bySpecies, hourly } = forecast
  const color = biteScoreColor(overallScore)
  const label = biteScoreLabel(overallScore)

  if (compact) {
    return (
      <div className="bg-navy-800/60 rounded-xl p-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: color }} />
            <span className="text-xs text-teal-500 font-medium">Bite Forecast</span>
          </div>
          <div className="font-bold text-lg" style={{ color }}>{overallScore}</div>
        </div>

        {/* Hourly bar chart (compact) */}
        {hourly && (
          <div className="flex items-end gap-0.5 h-8 mt-1">
            {hourly.slice(5, 21).map((h) => (
              <div
                key={h.hour}
                className="flex-1 rounded-t-sm"
                style={{
                  height: `${h.score}%`,
                  background: biteScoreColor(h.score),
                  opacity: 0.7,
                }}
                title={`${h.hour}:00 — ${h.score}`}
              />
            ))}
          </div>
        )}

        {bestWindows?.[0] && (
          <p className="text-xs text-teal-400 mt-2">
            🕐 Best: {bestWindows[0].startTime}–{bestWindows[0].endTime}
          </p>
        )}
      </div>
    )
  }

  return (
    <div className="glass-card p-5">
      {/* Score */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-xs text-teal-500 uppercase tracking-wide mb-1">Today&apos;s Bite Forecast</p>
          <h3 className="text-2xl font-bold text-teal-100">{label}</h3>
        </div>
        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl font-bold border-2 animate-score-pulse"
          style={{ color, borderColor: color, background: `${color}15` }}
        >
          {overallScore}
        </div>
      </div>

      {/* Explanation */}
      {explanation && (
        <p className="text-sm text-teal-400 leading-relaxed mb-4">{explanation}</p>
      )}

      {/* Hourly chart */}
      {hourly && (
        <div className="mb-4">
          <p className="text-xs text-teal-600 mb-2">Hourly forecast</p>
          <div className="flex items-end gap-0.5 h-12">
            {hourly.map((h) => (
              <div key={h.hour} className="flex-1 flex flex-col items-center gap-0.5">
                <div
                  className="w-full rounded-t-sm min-h-[2px]"
                  style={{
                    height: `${h.score}%`,
                    background: biteScoreColor(h.score),
                  }}
                />
              </div>
            ))}
          </div>
          <div className="flex justify-between mt-1 text-[10px] text-teal-700">
            <span>00</span><span>06</span><span>12</span><span>18</span><span>24</span>
          </div>
        </div>
      )}

      {/* Best windows */}
      {bestWindows?.length && (
        <div className="mb-4 space-y-2">
          {bestWindows.map((w, i) => (
            <div key={i} className="flex items-center justify-between bg-navy-800/60 rounded-xl px-3 py-2">
              <div>
                <span className="text-sm font-semibold text-teal-100">
                  {w.startTime} – {w.endTime}
                </span>
                <p className="text-xs text-teal-500 mt-0.5">{w.reason}</p>
              </div>
              <div className="font-bold text-sm" style={{ color: biteScoreColor(w.score) }}>
                {w.score}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* By species */}
      {bySpecies && Object.keys(bySpecies).length > 0 && (
        <div>
          <p className="text-xs text-teal-600 mb-2 uppercase tracking-wide">By species</p>
          <div className="space-y-1.5">
            {Object.entries(bySpecies).map(([species, score]) => (
              <div key={species} className="flex items-center gap-2">
                <span className="text-xs text-teal-400 w-16 truncate">{species}</span>
                <div className="flex-1 h-2 bg-navy-700 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${score}%`, background: biteScoreColor(score) }}
                  />
                </div>
                <span className="text-xs font-mono w-8 text-right" style={{ color: biteScoreColor(score) }}>
                  {score}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
