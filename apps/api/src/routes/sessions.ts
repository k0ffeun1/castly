import { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { prisma } from '@castly/db'
import { awardXP } from '../services/gamificationService'

const createSessionSchema = z.object({
  spotId: z.string().uuid().optional(),
  startedAt: z.string().datetime(),
  gearSetup: z.object({
    rodName: z.string().optional(),
    reelName: z.string().optional(),
    lineType: z.string().optional(),
    lineWeightLb: z.number().optional(),
    lureName: z.string().optional(),
    technique: z.string().optional(),
  }).optional(),
  notes: z.string().max(3000).optional(),
  visibility: z.enum(['private', 'friends', 'club', 'public']).default('private'),
})

export default async function sessionRoutes(app: FastifyInstance) {

  // POST /api/v1/sessions — start session
  app.post('/', { preHandler: [app.authenticate] }, async (req, reply) => {
    const { sub: userId } = req.user
    const body = createSessionSchema.parse(req.body)

    // Check for already open session
    const openSession = await prisma.fishingSession.findFirst({
      where: { userId, endedAt: null },
    })
    if (openSession) {
      return reply.code(409).send({
        error: 'Active session exists',
        message: 'Close your current session before starting a new one',
        data: { sessionId: openSession.id },
      })
    }

    const session = await prisma.fishingSession.create({
      data: {
        userId,
        spotId: body.spotId,
        startedAt: new Date(body.startedAt),
        gearSetup: body.gearSetup as any,
        notes: body.notes,
        visibility: body.visibility as any,
      },
    })

    await awardXP(userId, 5, 'session_started', session.id)

    return reply.code(201).send({ data: session })
  })

  // PATCH /api/v1/sessions/:id — update / end session
  app.patch<{ Params: { id: string } }>(
    '/:id',
    { preHandler: [app.authenticate] },
    async (req, reply) => {
      const { id } = req.params
      const { sub: userId } = req.user

      const session = await prisma.fishingSession.findFirst({ where: { id, userId } })
      if (!session) return reply.code(404).send({ error: 'Not Found' })

      const body = z.object({
        endedAt: z.string().datetime().optional(),
        notes: z.string().max(3000).optional(),
        photos: z.array(z.string().url()).optional(),
        visibility: z.enum(['private', 'friends', 'club', 'public']).optional(),
      }).parse(req.body)

      const updated = await prisma.fishingSession.update({
        where: { id },
        data: {
          ...body,
          endedAt: body.endedAt ? new Date(body.endedAt) : undefined,
        },
        include: {
          catches: {
            orderBy: { caughtAt: 'asc' },
            include: {
              user: { select: { id: true, username: true, displayName: true } },
            },
          },
        },
      })

      // Award XP for completed session
      if (body.endedAt && !session.endedAt) {
        await awardXP(userId, 20, 'session_completed', session.id)
      }

      return { data: updated }
    },
  )

  // GET /api/v1/sessions/:id
  app.get<{ Params: { id: string } }>(
    '/:id',
    { preHandler: [app.optionalAuth] },
    async (req, reply) => {
      const { id } = req.params
      const userId = (req.user as any)?.sub

      const session = await prisma.fishingSession.findUnique({
        where: { id },
        include: {
          user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
          spot: { select: { id: true, name: true, waterBodyName: true, waterType: true } },
          catches: {
            where: userId ? {} : { visibility: 'public' },
            orderBy: { caughtAt: 'asc' },
          },
        },
      })

      if (!session) return reply.code(404).send({ error: 'Not Found' })

      if (session.visibility === 'private' && session.userId !== userId) {
        return reply.code(403).send({ error: 'Forbidden' })
      }

      return { data: session }
    },
  )

  // GET /api/v1/sessions — current user's sessions
  app.get<{ Querystring: { page?: string; active?: string } }>(
    '/',
    { preHandler: [app.authenticate] },
    async (req) => {
      const { sub: userId } = req.user
      const page = parseInt(req.query.page ?? '1')
      const active = req.query.active === 'true'

      const sessions = await prisma.fishingSession.findMany({
        where: {
          userId,
          ...(active ? { endedAt: null } : {}),
        },
        orderBy: { startedAt: 'desc' },
        skip: (page - 1) * 20,
        take: 20,
        include: {
          spot: { select: { id: true, name: true, waterBodyName: true } },
          _count: { select: { catches: true } },
        },
      })

      return { data: sessions, meta: { page } }
    },
  )
}
