import { FastifyInstance } from 'fastify'
import { prisma } from '@castly/db'

export default async function feedRoutes(app: FastifyInstance) {

  // GET /api/v1/feed/home — personalized feed
  app.get<{ Querystring: { page?: string; limit?: string } }>(
    '/home',
    { preHandler: [app.authenticate] },
    async (req) => {
      const { sub: userId } = req.user
      const page = parseInt(req.query.page ?? '1')
      const limit = Math.min(parseInt(req.query.limit ?? '20'), 50)

      // Get following list
      const following = await prisma.follow.findMany({
        where: { followerId: userId },
        select: { followingId: true },
      })
      const followingIds = [userId, ...following.map(f => f.followingId)]

      // Fetch catches from following + self
      const catches = await prisma.catch.findMany({
        where: {
          userId: { in: followingIds },
          visibility: { in: ['friends', 'public'] },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
          spot: { select: { id: true, name: true, waterBodyName: true, waterType: true } },
          reactions: { where: { userId } },
          _count: { select: { comments: true, reactions: true } },
        },
      })

      const items = catches.map(c => ({
        id: c.id,
        type: 'catch',
        catch: {
          ...c,
          userReaction: c.reactions[0]?.type ?? null,
          reactionsCount: c._count.reactions,
          commentsCount: c._count.comments,
        },
        createdAt: c.createdAt,
      }))

      return {
        data: items,
        meta: { page, limit, hasNextPage: items.length === limit },
      }
    },
  )

  // GET /api/v1/feed/explore — public discover feed
  app.get<{ Querystring: { page?: string; limit?: string; species?: string } }>(
    '/explore',
    { preHandler: [app.optionalAuth] },
    async (req) => {
      const page = parseInt(req.query.page ?? '1')
      const limit = Math.min(parseInt(req.query.limit ?? '20'), 50)
      const { species } = req.query

      const where: any = { visibility: 'public' }
      if (species) where.speciesName = species

      const catches = await prisma.catch.findMany({
        where,
        orderBy: [
          { createdAt: 'desc' },
        ],
        skip: (page - 1) * limit,
        take: limit,
        include: {
          user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
          spot: { select: { id: true, name: true, waterBodyName: true, waterType: true } },
          _count: { select: { comments: true, reactions: true } },
        },
      })

      return {
        data: catches.map(c => ({
          id: c.id,
          type: 'catch',
          catch: { ...c, reactionsCount: c._count.reactions, commentsCount: c._count.comments },
          createdAt: c.createdAt,
        })),
        meta: { page, limit, hasNextPage: catches.length === limit },
      }
    },
  )

  // GET /api/v1/feed/nearby — catches near location
  app.get<{ Querystring: { lat: string; lng: string; radius?: string; page?: string } }>(
    '/nearby',
    { preHandler: [app.optionalAuth] },
    async (req, reply) => {
      const { lat, lng, radius = '25', page = '1' } = req.query
      if (!lat || !lng) return reply.code(400).send({ error: 'lat and lng required' })

      const userLat = parseFloat(lat)
      const userLng = parseFloat(lng)
      const maxKm = parseFloat(radius)
      const p = parseInt(page)
      const limit = 20

      // Bounding box
      const latDelta = maxKm / 111.32
      const lngDelta = maxKm / (111.32 * Math.cos(userLat * Math.PI / 180))

      const catches = await prisma.catch.findMany({
        where: {
          visibility: 'public',
          latitude: { gte: userLat - latDelta, lte: userLat + latDelta },
          longitude: { gte: userLng - lngDelta, lte: userLng + lngDelta },
          createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }, // last 7 days
        },
        orderBy: { createdAt: 'desc' },
        skip: (p - 1) * limit,
        take: limit,
        include: {
          user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        },
      })

      return { data: catches, meta: { page: p, limit } }
    },
  )
}
