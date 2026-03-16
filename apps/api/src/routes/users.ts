import { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { prisma } from '@castly/db'

const updateProfileSchema = z.object({
  displayName: z.string().min(2).max(100).optional(),
  bio: z.string().max(500).optional(),
  locationCity: z.string().max(100).optional(),
  locationCountry: z.string().length(2).optional(),
  preferredSpecies: z.array(z.string()).optional(),
  privacySettings: z.object({
    showLocation: z.boolean().optional(),
    showCatches: z.boolean().optional(),
    allowMessages: z.boolean().optional(),
  }).optional(),
})

export default async function userRoutes(app: FastifyInstance) {

  // GET /api/v1/users/search
  app.get<{ Querystring: { q: string; page?: string } }>(
    '/search',
    async (req) => {
      const { q, page = '1' } = req.query
      const p = parseInt(page)
      const limit = 20

      if (!q || q.length < 2) return { data: [], meta: { total: 0 } }

      const users = await prisma.user.findMany({
        where: {
          OR: [
            { username: { contains: q.toLowerCase() } },
            { displayName: { contains: q, mode: 'insensitive' } },
          ],
          isActive: true,
        },
        select: {
          id: true, username: true, displayName: true, avatarUrl: true,
          locationCity: true, locationCountry: true, isVerifiedGuide: true,
          subscriptionTier: true, experienceLevel: true,
        },
        take: limit,
        skip: (p - 1) * limit,
      })

      return { data: users, meta: { page: p, limit } }
    },
  )

  // GET /api/v1/users/:username
  app.get<{ Params: { username: string } }>(
    '/:username',
    { preHandler: [app.optionalAuth] },
    async (req, reply) => {
      const { username } = req.params
      const viewerId = (req.user as any)?.sub

      const user = await prisma.user.findUnique({
        where: { username: username.toLowerCase() },
        select: {
          id: true, username: true, displayName: true, avatarUrl: true, bio: true,
          experienceLevel: true, xpTotal: true, castlyCoins: true,
          locationCity: true, locationCountry: true,
          preferredSpecies: true, subscriptionTier: true,
          isVerifiedGuide: true, createdAt: true,
          badges: { include: { badge: true } },
          _count: {
            select: {
              catches: true, sessions: true,
              followedBy: true, following: true,
              spotsCreated: true,
            },
          },
        },
      })

      if (!user) return reply.code(404).send({ error: 'User not found' })

      let isFollowing = false
      if (viewerId && viewerId !== user.id) {
        const follow = await prisma.follow.findUnique({
          where: { followerId_followingId: { followerId: viewerId, followingId: user.id } },
        })
        isFollowing = !!follow
      }

      return {
        data: {
          ...user,
          followersCount: user._count.followedBy,
          followingCount: user._count.following,
          catchesCount: user._count.catches,
          sessionsCount: user._count.sessions,
          spotsCount: user._count.spotsCreated,
          isFollowing,
          badges: user.badges.map(ub => ({
            badgeId: ub.badge.id,
            badgeName: ub.badge.name,
            badgeIcon: ub.badge.icon,
            rarity: ub.badge.rarity,
            earnedAt: ub.earnedAt,
          })),
        },
      }
    },
  )

  // PATCH /api/v1/users/me
  app.patch('/me', { preHandler: [app.authenticate] }, async (req) => {
    const { sub: userId } = req.user
    const body = updateProfileSchema.parse(req.body)

    const updated = await prisma.user.update({
      where: { id: userId },
      data: body,
      select: {
        id: true, username: true, displayName: true, avatarUrl: true,
        bio: true, locationCity: true, locationCountry: true,
        preferredSpecies: true, experienceLevel: true, xpTotal: true,
      },
    })

    return { data: updated }
  })

  // GET /api/v1/users/:username/catches
  app.get<{ Params: { username: string }; Querystring: { page?: string; species?: string } }>(
    '/:username/catches',
    { preHandler: [app.optionalAuth] },
    async (req, reply) => {
      const { username } = req.params
      const viewerId = (req.user as any)?.sub
      const page = parseInt(req.query.page ?? '1')
      const limit = 20

      const user = await prisma.user.findUnique({ where: { username }, select: { id: true } })
      if (!user) return reply.code(404).send({ error: 'User not found' })

      const isOwner = viewerId === user.id

      const where: any = { userId: user.id }
      if (!isOwner) {
        where.visibility = { in: ['friends', 'public'] }
        // TODO: check if viewer is following (friends visibility)
      }
      if (req.query.species) where.speciesName = req.query.species

      const catches = await prisma.catch.findMany({
        where,
        orderBy: { caughtAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          spot: { select: { id: true, name: true, waterBodyName: true } },
          _count: { select: { reactions: true, comments: true } },
        },
      })

      return { data: catches, meta: { page, limit, hasNextPage: catches.length === limit } }
    },
  )

  // GET /api/v1/users/:username/stats
  app.get<{ Params: { username: string } }>(
    '/:username/stats',
    async (req, reply) => {
      const { username } = req.params

      const user = await prisma.user.findUnique({ where: { username }, select: { id: true } })
      if (!user) return reply.code(404).send({ error: 'User not found' })

      const [totalCatches, totalWeight, uniqueSpecies, sessions] = await prisma.$transaction([
        prisma.catch.count({ where: { userId: user.id } }),
        prisma.catch.aggregate({
          where: { userId: user.id, weightGrams: { not: null } },
          _sum: { weightGrams: true },
        }),
        prisma.catch.findMany({
          where: { userId: user.id },
          distinct: ['speciesName'],
          select: { speciesName: true },
        }),
        prisma.fishingSession.count({ where: { userId: user.id } }),
      ])

      const topSpeciesRaw = await prisma.catch.groupBy({
        by: ['speciesName'],
        where: { userId: user.id },
        _count: { speciesName: true },
        orderBy: { _count: { speciesName: 'desc' } },
        take: 5,
      })

      return {
        data: {
          totalCatches,
          totalSessions: sessions,
          totalWeightKg: Math.round((totalWeight._sum.weightGrams ?? 0) / 100) / 10,
          uniqueSpecies: uniqueSpecies.length,
          topSpecies: topSpeciesRaw.map(s => ({ species: s.speciesName, count: s._count.speciesName })),
        },
      }
    },
  )

  // POST /api/v1/users/:username/follow
  app.post<{ Params: { username: string } }>(
    '/:username/follow',
    { preHandler: [app.authenticate] },
    async (req, reply) => {
      const { sub: followerId } = req.user
      const { username } = req.params

      const target = await prisma.user.findUnique({ where: { username }, select: { id: true } })
      if (!target) return reply.code(404).send({ error: 'User not found' })
      if (target.id === followerId) return reply.code(400).send({ error: 'Cannot follow yourself' })

      await prisma.follow.upsert({
        where: { followerId_followingId: { followerId, followingId: target.id } },
        create: { followerId, followingId: target.id },
        update: {},
      })

      return { data: { following: true } }
    },
  )

  // DELETE /api/v1/users/:username/follow
  app.delete<{ Params: { username: string } }>(
    '/:username/follow',
    { preHandler: [app.authenticate] },
    async (req, reply) => {
      const { sub: followerId } = req.user
      const { username } = req.params

      const target = await prisma.user.findUnique({ where: { username }, select: { id: true } })
      if (!target) return reply.code(404).send({ error: 'User not found' })

      await prisma.follow.deleteMany({
        where: { followerId, followingId: target.id },
      })

      return reply.code(204).send()
    },
  )
}
