import { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { prisma } from '@castly/db'
import { awardXP } from '../services/gamificationService'

const createCatchSchema = z.object({
  sessionId: z.string().uuid(),
  spotId: z.string().uuid().optional(),
  speciesName: z.string().min(1).max(100),
  weightGrams: z.number().positive().optional(),
  lengthMm: z.number().positive().optional(),
  photoUrls: z.array(z.string().url()).default([]),
  videoUrl: z.string().url().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  locationFuzzyRadius: z.number().int().min(0).max(10000).default(0),
  rodName: z.string().max(100).optional(),
  reelName: z.string().max(100).optional(),
  lineType: z.string().max(50).optional(),
  lineWeightLb: z.number().positive().optional(),
  lureName: z.string().max(100).optional(),
  lureColor: z.string().max(50).optional(),
  technique: z.string().max(100).optional(),
  depthMeters: z.number().positive().optional(),
  caughtAt: z.string().datetime(),
  waterTempCelsius: z.number().optional(),
  waterClarity: z.enum(['clear', 'stained', 'murky']).optional(),
  wasReleased: z.boolean().default(false),
  visibility: z.enum(['private', 'friends', 'club', 'public']).default('private'),
  caption: z.string().max(2000).optional(),
  tags: z.array(z.string()).default([]),
})

export default async function catchRoutes(app: FastifyInstance) {

  // POST /api/v1/catches
  app.post('/', { preHandler: [app.authenticate] }, async (req, reply) => {
    const { sub: userId } = req.user
    const body = createCatchSchema.parse(req.body)

    // Verify session belongs to user
    const session = await prisma.fishingSession.findFirst({
      where: { id: body.sessionId, userId },
    })
    if (!session) {
      return reply.code(404).send({ error: 'Not Found', message: 'Session not found' })
    }

    // Check personal best
    const pb = await prisma.catch.findFirst({
      where: { userId, speciesName: body.speciesName },
      orderBy: { weightGrams: 'desc' },
    })
    const isPersonalBest = body.weightGrams
      ? !pb || body.weightGrams > (pb.weightGrams ?? 0)
      : false

    const catchEntry = await prisma.catch.create({
      data: {
        ...body,
        userId,
        isPersonalBest,
        caughtAt: new Date(body.caughtAt),
      },
      include: {
        user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        spot: { select: { id: true, name: true, waterBodyName: true, waterType: true } },
      },
    })

    // Update session totals
    await prisma.fishingSession.update({
      where: { id: body.sessionId },
      data: {
        totalCatches: { increment: 1 },
        totalWeightGrams: { increment: body.weightGrams ?? 0 },
        personalBestThisSession: isPersonalBest ? true : undefined,
      },
    })

    // Update spot catch count
    if (body.spotId) {
      await prisma.spot.update({
        where: { id: body.spotId },
        data: { catchCount: { increment: 1 } },
      })
    }

    // Award XP
    let xpEarned = 10
    if (isPersonalBest) xpEarned += 100
    if (body.photoUrls.length > 0) xpEarned += 5
    await awardXP(userId, xpEarned, 'catch_logged', catchEntry.id)

    return reply.code(201).send({ data: catchEntry, meta: { xpEarned, isPersonalBest } })
  })

  // GET /api/v1/catches/:id
  app.get<{ Params: { id: string } }>('/:id', { preHandler: [app.optionalAuth] }, async (req, reply) => {
    const { id } = req.params
    const userId = (req.user as any)?.sub

    const catchEntry = await prisma.catch.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        spot: { select: { id: true, name: true, waterBodyName: true, waterType: true } },
        reactions: true,
        _count: { select: { comments: true, reactions: true } },
      },
    })

    if (!catchEntry) return reply.code(404).send({ error: 'Not Found' })

    // Privacy check
    if (catchEntry.visibility === 'private' && catchEntry.userId !== userId) {
      return reply.code(403).send({ error: 'Forbidden' })
    }

    return { data: catchEntry }
  })

  // PATCH /api/v1/catches/:id
  app.patch<{ Params: { id: string } }>('/:id', { preHandler: [app.authenticate] }, async (req, reply) => {
    const { id } = req.params
    const { sub: userId } = req.user

    const existing = await prisma.catch.findFirst({ where: { id, userId } })
    if (!existing) return reply.code(404).send({ error: 'Not Found' })

    const body = createCatchSchema.partial().parse(req.body)
    const updated = await prisma.catch.update({
      where: { id },
      data: { ...body, caughtAt: body.caughtAt ? new Date(body.caughtAt) : undefined },
    })

    return { data: updated }
  })

  // DELETE /api/v1/catches/:id
  app.delete<{ Params: { id: string } }>('/:id', { preHandler: [app.authenticate] }, async (req, reply) => {
    const { id } = req.params
    const { sub: userId } = req.user

    const existing = await prisma.catch.findFirst({ where: { id, userId } })
    if (!existing) return reply.code(404).send({ error: 'Not Found' })

    await prisma.catch.delete({ where: { id } })
    return reply.code(204).send()
  })

  // POST /api/v1/catches/:id/reactions
  app.post<{ Params: { id: string } }>('/:id/reactions', { preHandler: [app.authenticate] }, async (req, reply) => {
    const { id: catchId } = req.params
    const { sub: userId } = req.user
    const { type } = req.body as { type: string }

    const validTypes = ['like', 'fire', 'secret', 'trophy']
    if (!validTypes.includes(type)) {
      return reply.code(400).send({ error: 'Bad Request', message: 'Invalid reaction type' })
    }

    // Upsert reaction
    await prisma.catchReaction.upsert({
      where: { catchId_userId: { catchId, userId } },
      create: { catchId, userId, type: type as any },
      update: { type: type as any },
    })

    const counts = await prisma.catchReaction.groupBy({
      by: ['type'],
      where: { catchId },
      _count: { type: true },
    })

    return { data: { reactions: counts } }
  })

  // GET /api/v1/catches/:id/comments
  app.get<{ Params: { id: string }; Querystring: { page?: string; limit?: string } }>(
    '/:id/comments',
    async (req, reply) => {
      const { id: catchId } = req.params
      const page = parseInt(req.query.page ?? '1')
      const limit = parseInt(req.query.limit ?? '20')

      const [comments, total] = await prisma.$transaction([
        prisma.catchComment.findMany({
          where: { catchId },
          orderBy: { createdAt: 'asc' },
          skip: (page - 1) * limit,
          take: limit,
          include: {
            // Note: CatchComment doesn't have a direct user relation in schema
            // We'll fetch user separately in real impl
          },
        }),
        prisma.catchComment.count({ where: { catchId } }),
      ])

      return {
        data: comments,
        meta: { total, page, limit, hasNextPage: page * limit < total },
      }
    },
  )

  // POST /api/v1/catches/:id/comments
  app.post<{ Params: { id: string } }>('/:id/comments', { preHandler: [app.authenticate] }, async (req, reply) => {
    const { id: catchId } = req.params
    const { sub: userId } = req.user
    const { text } = req.body as { text: string }

    if (!text?.trim()) return reply.code(400).send({ error: 'Bad Request', message: 'text required' })

    const comment = await prisma.catchComment.create({
      data: { catchId, userId, text: text.trim() },
    })

    await awardXP(userId, 2, 'comment_posted', catchId)

    return reply.code(201).send({ data: comment })
  })
}
