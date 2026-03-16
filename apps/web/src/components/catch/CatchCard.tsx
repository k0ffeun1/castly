'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { Heart, MessageCircle, MapPin, Scale, Ruler, Star } from 'lucide-react'
import { formatWeight, formatLength, timeAgo, biteScoreColor } from '@castly/shared'
import { catchApi } from '@/lib/api'
import { clsx } from 'clsx'

interface CatchCardProps {
  catch: {
    id: string
    speciesName: string
    weightGrams?: number | null
    lengthMm?: number | null
    photoUrls: string[]
    caption?: string | null
    caughtAt: string
    wasReleased: boolean
    isPersonalBest: boolean
    aiSpeciesConfidence?: number | null
    user: {
      id: string
      username: string
      displayName: string
      avatarUrl?: string | null
    }
    spot?: {
      id: string
      name: string
      waterBodyName?: string | null
    } | null
    reactionsCount?: number
    commentsCount?: number
    userReaction?: string | null
  }
}

const REACTION_EMOJIS: Record<string, string> = {
  like: '🐟',
  fire: '🔥',
  secret: '🤫',
  trophy: '🏆',
}

export function CatchCard({ catch: c }: CatchCardProps) {
  const [reactionCount, setReactionCount] = useState(c.reactionsCount ?? 0)
  const [userReaction, setUserReaction] = useState(c.userReaction ?? null)
  const [showReactions, setShowReactions] = useState(false)

  const handleReact = async (type: string) => {
    try {
      await catchApi.react(c.id, type)
      if (userReaction === type) {
        setUserReaction(null)
        setReactionCount(p => p - 1)
      } else {
        if (!userReaction) setReactionCount(p => p + 1)
        setUserReaction(type)
      }
    } catch {}
    setShowReactions(false)
  }

  return (
    <article className="glass-card overflow-hidden animate-fade-in">
      {/* Header */}
      <div className="px-4 pt-4 pb-3 flex items-center gap-3">
        <Link href={`/app/profile/${c.user.username}`}>
          <div className="w-10 h-10 bg-teal-900/50 rounded-full flex items-center justify-center overflow-hidden">
            {c.user.avatarUrl ? (
              <Image src={c.user.avatarUrl} alt={c.user.displayName} width={40} height={40} className="w-full h-full object-cover" />
            ) : (
              <span className="text-xl">🎣</span>
            )}
          </div>
        </Link>
        <div className="flex-1 min-w-0">
          <Link href={`/app/profile/${c.user.username}`} className="font-semibold text-teal-100 hover:text-teal-400 transition-colors text-sm">
            {c.user.displayName}
          </Link>
          <div className="flex items-center gap-1.5 text-xs text-teal-500">
            {c.spot && (
              <>
                <MapPin className="w-3 h-3" />
                <span className="truncate">{c.spot.name}</span>
                <span>·</span>
              </>
            )}
            <span>{timeAgo(c.caughtAt)}</span>
          </div>
        </div>

        {/* Badges */}
        <div className="flex gap-1">
          {c.isPersonalBest && (
            <span className="badge bg-amber-900/40 text-amber-400 border border-amber-700/30">
              <Star className="w-3 h-3" /> PB
            </span>
          )}
          {c.wasReleased && (
            <span className="badge bg-teal-900/40 text-teal-400 border border-teal-700/30">C&R</span>
          )}
        </div>
      </div>

      {/* Photo */}
      {c.photoUrls[0] && (
        <div className="relative aspect-[4/3] bg-navy-800">
          <Image
            src={c.photoUrls[0]}
            alt={c.speciesName}
            fill
            className="object-cover"
          />
          {/* AI species overlay */}
          {c.aiSpeciesConfidence && (
            <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-sm rounded-lg px-2 py-1 flex items-center gap-1">
              <span className="text-xs text-teal-300">🤖 AI: {Math.round(c.aiSpeciesConfidence * 100)}%</span>
            </div>
          )}
        </div>
      )}

      {/* Catch info */}
      <div className="px-4 py-3">
        <div className="flex items-center gap-3 mb-2">
          <h3 className="font-bold text-lg text-teal-100">{c.speciesName}</h3>
          <div className="flex items-center gap-2 text-sm text-teal-400">
            {c.weightGrams && (
              <span className="flex items-center gap-1">
                <Scale className="w-3.5 h-3.5" />
                {formatWeight(c.weightGrams)}
              </span>
            )}
            {c.lengthMm && (
              <span className="flex items-center gap-1">
                <Ruler className="w-3.5 h-3.5" />
                {formatLength(c.lengthMm)}
              </span>
            )}
          </div>
        </div>

        {c.caption && (
          <p className="text-teal-300 text-sm mb-3 leading-relaxed">{c.caption}</p>
        )}

        {/* Actions */}
        <div className="flex items-center gap-4 border-t border-teal-900/30 pt-3">
          {/* Reaction button */}
          <div className="relative">
            <button
              onClick={() => setShowReactions(!showReactions)}
              className={clsx(
                'flex items-center gap-1.5 text-sm transition-colors',
                userReaction ? 'text-teal-400' : 'text-teal-600 hover:text-teal-400',
              )}
            >
              <span>{userReaction ? REACTION_EMOJIS[userReaction] : '🐟'}</span>
              <span>{reactionCount}</span>
            </button>

            {/* Reaction picker */}
            {showReactions && (
              <div className="absolute bottom-8 left-0 glass-card flex gap-1 p-2 z-10">
                {Object.entries(REACTION_EMOJIS).map(([type, emoji]) => (
                  <button
                    key={type}
                    onClick={() => handleReact(type)}
                    className={clsx(
                      'w-9 h-9 flex items-center justify-center rounded-lg text-lg transition-all hover:scale-125',
                      userReaction === type ? 'bg-teal-800' : 'hover:bg-navy-700',
                    )}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Comments */}
          <Link
            href={`/app/catch/${c.id}`}
            className="flex items-center gap-1.5 text-sm text-teal-600 hover:text-teal-400 transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{c.commentsCount ?? 0}</span>
          </Link>
        </div>
      </div>
    </article>
  )
}
