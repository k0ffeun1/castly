import { prisma } from '@castly/db'
import { getBiteForecast } from './forecastService'

function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLng = (lng2 - lng1) * Math.PI / 180
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export async function getSpotRecommendations(
  userId: string,
  lat: number,
  lng: number,
  radiusKm: number,
  species?: string,
  date?: string,
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { preferredSpecies: true, experienceLevel: true },
  })

  const targetDate = date ?? new Date().toISOString().split('T')[0]!

  // Get spots within rough bounding box
  const latDelta = radiusKm / 111.32
  const lngDelta = radiusKm / (111.32 * Math.cos(lat * Math.PI / 180))

  const spots = await prisma.spot.findMany({
    where: {
      visibility: 'public',
      latitude: { gte: lat - latDelta, lte: lat + latDelta },
      longitude: { gte: lng - lngDelta, lte: lng + lngDelta },
      ...(species ? { speciesPresent: { has: species } } : {}),
    },
    take: 30,
    orderBy: { catchCount: 'desc' },
  })

  // Score and rank
  const recommendations = await Promise.all(
    spots
      .filter(s => distanceKm(lat, lng, s.latitude, s.longitude) <= radiusKm)
      .map(async (spot) => {
        const distKm = distanceKm(lat, lng, spot.latitude, spot.longitude)

        // Get bite forecast
        let forecastScore = 50
        try {
          const forecast = await getBiteForecast(spot.latitude, spot.longitude, targetDate, spot.id) as any
          forecastScore = forecast.overallScore ?? 50
        } catch {}

        // Species match score
        const userSpecies = user?.preferredSpecies ?? []
        const speciesMatch = userSpecies.length > 0
          ? spot.speciesPresent.filter(s => userSpecies.includes(s)).length / userSpecies.length
          : 0.5

        // Distance penalty (closer = better)
        const distancePenalty = Math.min(30, distKm)

        // Activity score (more catches = more reliable data)
        const activityBonus = Math.min(20, spot.catchCount / 5)

        const totalScore = Math.round(
          forecastScore * 0.5 +
          speciesMatch * 100 * 0.2 +
          activityBonus +
          (20 - distancePenalty * 20 / radiusKm) +
          (spot.isVerified ? 10 : 0),
        )

        const targetSpecies = species
          ? [species]
          : spot.speciesPresent.slice(0, 3)

        const reason = [
          forecastScore >= 70 ? '🔥 Great bite forecast today' : forecastScore >= 50 ? 'Fair conditions' : 'Slow day predicted',
          speciesMatch > 0.5 ? `Good match for your target species` : '',
          spot.isVerified ? '✅ Verified by community' : '',
          `${spot.catchCount} catches logged`,
        ].filter(Boolean).join(' · ')

        return {
          spot: {
            id: spot.id,
            name: spot.name,
            waterBodyName: spot.waterBodyName,
            waterType: spot.waterType,
            latitude: spot.latitude,
            longitude: spot.longitude,
            speciesPresent: spot.speciesPresent,
            isVerified: spot.isVerified,
            catchCount: spot.catchCount,
          },
          score: totalScore,
          reason,
          forecastScore,
          distanceKm: Math.round(distKm * 10) / 10,
          targetSpecies,
          recommendedGear: getGearRecommendations(targetSpecies, spot.waterType),
        }
      }),
  )

  return recommendations
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
}

function getGearRecommendations(species: string[], waterType: string): string[] {
  const gear: string[] = []

  if (species.includes('Pike')) {
    gear.push('Spinnerbait 28g', 'Swimbait 15cm', 'Fluorocarbon leader 0.40mm')
  }
  if (species.includes('Carp')) {
    gear.push('Boilies 20mm', 'Method feeder', 'Hair rig size 6')
  }
  if (species.includes('Perch')) {
    gear.push('Twister 7cm', 'Drop shot rig', 'Micro jig 5g')
  }
  if (species.includes('Zander')) {
    gear.push('Paddle tail 10cm', 'Jig head 14g', 'PE line 0.8')
  }
  if (species.includes('Trout')) {
    gear.push('Spoon 7g', 'Micro spinner', 'Nymph patterns')
  }

  if (waterType === 'river') gear.push('Upstream casting', 'Current seams')
  if (waterType === 'lake') gear.push('Fan casting', 'Structure edges')

  return gear.slice(0, 5)
}
