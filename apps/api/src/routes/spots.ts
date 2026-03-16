import { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { prisma } from '@castly/db'
import { awardXP } from '../services/gamificationService'
import { getBiteForecast } from '../services/forecastService'
import { distanceKm } from '../utils/geo'

const createSpotSchema = z.object({
  name: z.string().min(2).max(200),
  description: z.string().max(2000).optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  waterBodyName: z.string().max(200).optional(),
  waterType: z.enum(['river', 'lake', 'sea', 'reservoir', 'pond', 'canal']),
  speciesPresent: z.array(z.string()).default([]),
  depthMin: z.number().positive().optional(),
  depthMax: z.number().positive().optional(),
  visibility: z.enum(['public', 'club', 'private']).default('public'),
  fuzzyRadiusMeters: z.number().int().min(0).max(10000).default(0),
  photos: z.array(z.string().url()).default([]),
  tags: z.array(z.string()).default([]),
  accessRestrictions: z.string().optional(),
})

export default async function spotRoutes(app: FastifyInstance) {

  // GET /api/v1/spots — list with filters
  app.get<{
    Querystring: {
      lat?: string; lng?: string; radius?: string
      waterType?: string; species?: string
      page?: string; limit?: string
      verified?: string
    }
  }>('/', { preHandler: [app.optionalAuth] }, async (req) => {
    const {
      lat, lng, radius = '50',
      waterType, species,
      page = '1', limit = '20',
      verified,
    } = req.query

    const p = parseInt(page)
    const l = Math.min(parseInt(limit), 100)

    // Build where
    const where: any = { visibility: 'public' }
    if (waterType) where.waterType = waterType
    if (verified === 'true') where.isVerified = true
    if (species) where.speciesPresent = { has: species }

    let spots = await prisma.spot.findMany({
      where,
      orderBy: [{ catchCount: 'desc' }, { createdAt: 'desc' }],
      skip: (p - 1) * l,
      take: l,
      include: {
        creator: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        _count: { select: { catches: true } },
      },
    })

    // Filter by distance if provided
    if (lat && lng) {
      const userLat = parseFloat(lat)
      const userLng = parseFloat(lng)
      const maxKm = parseFloat(radius)
      spots = spots.filter(s => distanceKm(userLat, userLng, s.latitude, s.longitude) <= maxKm)
      spots = spots.map(s => ({
        ...s,
        distanceKm: Math.round(distanceKm(userLat, userLng, s.latitude, s.longitude) * 10) / 10,
      })) as any
    }

    return { data: spots, meta: { page: p, limit: l, total: spots.length } }
  })

  // GET /api/v1/spots/nearby
  app.get<{ Querystring: { lat: string; lng: string; radius?: string } }>(
    '/nearby',
    { preHandler: [app.optionalAuth] },
    async (req, reply) => {
      const { lat, lng, radius = '25' } = req.query
      if (!lat || !lng) return reply.code(400).send({ error: 'lat and lng required' })

      const userLat = parseFloat(lat)
      const userLng = parseFloat(lng)
      const maxKm = parseFloat(radius)

      // Approximate bounding box for performance
      const latDelta = maxKm / 111.32
      const lngDelta = maxKm / (111.32 * Math.cos(userLat * Math.PI / 180))

      const spots = await prisma.spot.findMany({
        where: {
          visibility: 'public',
          latitude: { gte: userLat - latDelta, lte: userLat + latDelta },
          longitude: { gte: userLng - lngDelta, lte: userLng + lngDelta },
        },
        take: 50,
      })

      const withDistance = spots
        .map(s => ({
          ...s,
          distanceKm: Math.round(distanceKm(userLat, userLng, s.latitude, s.longitude) * 10) / 10,
        }))
        .filter(s => s.distanceKm <= maxKm)
        .sort((a, b) => a.distanceKm - b.distanceKm)

      return { data: withDistance }
    },
  )

  // POST /api/v1/spots
  app.post('/', { preHandler: [app.authenticate] }, async (req, reply) => {
    const { sub: userId } = req.user
    const body = createSpotSchema.parse(req.body)

    const spot = await prisma.spot.create({
      data: { ...body, creatorId: userId },
    })

    await awardXP(userId, 30, 'spot_created', spot.id)

    return reply.code(201).send({ data: spot })
  })

  // GET /api/v1/spots/:id
  app.get<{ Params: { id: string } }>('/:id', { preHandler: [app.optionalAuth] }, async (req, reply) => {
    const { id } = req.params

    const spot = await prisma.spot.findUnique({
      where: { id },
      include: {
        creator: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        _count: { select: { catches: true, verifications: true } },
      },
    })

    if (!spot) return reply.code(404).send({ error: 'Not Found' })
    if (spot.visibility === 'private') {
      const userId = (req.user as any)?.sub
      if (spot.creatorId !== userId) return reply.code(403).send({ error: 'Forbidden' })
    }

    return { data: spot }
  })

  // GET /api/v1/spots/:id/forecast
  app.get<{ Params: { id: string }; Querystring: { date?: string } }>(
    '/:id/forecast',
    async (req, reply) => {
      const { id } = req.params
      const date = req.query.date ?? new Date().toISOString().split('T')[0]

      const spot = await prisma.spot.findUnique({ where: { id } })
      if (!spot) return reply.code(404).send({ error: 'Not Found' })

      const forecast = await getBiteForecast(spot.latitude, spot.longitude, date!, id)
      return { data: forecast }
    },
  )

  // POST /api/v1/spots/:id/verify
  app.post<{ Params: { id: string } }>('/:id/verify', { preHandler: [app.authenticate] }, async (req, reply) => {
    const { id: spotId } = req.params
    const { sub: userId } = req.user
    const { rating = 5, notes } = req.body as { rating?: number; notes?: string }

    const existing = await prisma.spotVerification.findUnique({
      where: { spotId_userId: { spotId, userId } },
    })
    if (existing) return reply.code(409).send({ error: 'Already verified this spot' })

    await prisma.spotVerification.create({ data: { spotId, userId, rating, notes } })

    // Update spot verification count
    const count = await prisma.spotVerification.count({ where: { spotId } })
    await prisma.spot.update({
      where: { id: spotId },
      data: {
        verificationCount: count,
        isVerified: count >= 5,
      },
    })

    await awardXP(userId, 15, 'spot_verified', spotId)

    return reply.code(201).send({ data: { verified: true, count } })
  })

  // GET /api/v1/spots/:id/catches — public catches at spot
  app.get<{ Params: { id: string }; Querystring: { page?: string; limit?: string } }>(
    '/:id/catches',
    async (req) => {
      const { id: spotId } = req.params
      const page = parseInt(req.query.page ?? '1')
      const limit = Math.min(parseInt(req.query.limit ?? '20'), 50)

      const catches = await prisma.catch.findMany({
        where: { spotId, visibility: 'public' },
        orderBy: { caughtAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        },
      })

      return { data: catches, meta: { page, limit } }
    },
  )
}
