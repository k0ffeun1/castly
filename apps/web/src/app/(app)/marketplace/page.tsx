'use client'

import { useQuery } from '@tanstack/react-query'
import { marketplaceApi } from '@/lib/api'
import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Search, Plus, Star, Package } from 'lucide-react'

const CATEGORIES = ['All', 'rod', 'reel', 'lure', 'line', 'tackle', 'electronics', 'boat', 'other']

export default function MarketplacePage() {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')

  const { data, isLoading } = useQuery({
    queryKey: ['marketplace', search, category],
    queryFn: () => marketplaceApi.list({
      search: search || undefined,
      category: category === 'All' ? undefined : category,
    }).then(r => r.data.data),
    staleTime: 60000,
  })

  return (
    <div className="px-4 py-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-teal-100">Marketplace</h1>
          <p className="text-teal-500 text-sm">Buy, sell, trade gear</p>
        </div>
        <Link href="/app/marketplace/create" className="btn-primary text-sm py-2 px-4 flex items-center gap-1">
          <Plus className="w-4 h-4" /> List
        </Link>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-teal-600" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search gear..."
          className="input-field pl-10"
        />
      </div>

      {/* Category filter */}
      <div className="flex gap-2 overflow-x-auto scrollbar-thin pb-1">
        {CATEGORIES.map(cat => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`flex-shrink-0 px-3 py-1.5 rounded-xl text-sm font-medium transition-all border ${
              category === cat
                ? 'bg-teal-700 border-teal-600 text-white'
                : 'bg-navy-800 border-navy-700 text-teal-500 hover:text-teal-300'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 gap-3">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="glass-card animate-pulse h-48" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {data?.map((listing: any) => (
            <Link key={listing.id} href={`/app/marketplace/${listing.id}`}>
              <div className="glass-card overflow-hidden hover:border-teal-700/40 transition-colors active:scale-[0.98]">
                <div className="relative aspect-square bg-navy-800">
                  {listing.photos?.[0] ? (
                    <Image
                      src={listing.photos[0]}
                      alt={listing.title}
                      fill
                      className="object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Package className="w-8 h-8 text-teal-700" />
                    </div>
                  )}
                  {listing.catchesWithGear > 0 && (
                    <div className="absolute top-2 left-2 bg-teal-900/80 backdrop-blur-sm rounded-lg px-2 py-0.5">
                      <span className="text-xs text-teal-400">🐟 {listing.catchesWithGear}</span>
                    </div>
                  )}
                  <div className={`absolute top-2 right-2 badge ${
                    listing.condition === 'new' ? 'bg-teal-900 text-teal-400' : 'bg-navy-800 text-teal-500'
                  }`}>
                    {listing.condition}
                  </div>
                </div>
                <div className="p-3">
                  <p className="text-sm font-semibold text-teal-100 line-clamp-1">{listing.title}</p>
                  <p className="text-teal-400 font-bold mt-0.5">
                    {listing.price} {listing.currency}
                    {listing.isNegotiable && <span className="text-teal-600 text-xs ml-1">nego</span>}
                  </p>
                  <div className="flex items-center gap-1 mt-1">
                    <div className="w-4 h-4 bg-teal-900 rounded-full" />
                    <span className="text-xs text-teal-600">{listing.seller?.username}</span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {data?.length === 0 && (
        <div className="glass-card p-8 text-center">
          <Package className="w-10 h-10 text-teal-700 mx-auto mb-3" />
          <p className="text-teal-400">No listings found</p>
        </div>
      )}
    </div>
  )
}
