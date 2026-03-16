import { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { prisma } from '@castly/db'
import { awardXP } from '../services/gamificationService'

const createTournamentSchema = z.object({
  name: z.string().min(3).max(200),
  description: z.string().max(3000).optional(),
  clubId: z.string().uuid().optional(),
  format: z.enum(['daily_flash', 'weekend', 'season_league', 'club_cup', 'branded', 'charity']),
  scoringMethod: z.enum(['total_weight', 'largest_single', 'most_catches', 'species_count']),
  speciesFilter: z.array(z.string()).default([]),
  locationBoundary: z.any().optional(),
  locationName: z.string().max(200).optional(),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  registrationDeadline: z.string().datetime().optional(),
  maxParticipants: z.number().int().positive().optional(),
  entryFeeCoins: z.number().int().min(0).default(0),
  prizePool: z.array(z.object({
    rank: z.number(),
    label: z.string(),
    coins: z.number().optional(),
    cashAmount: z.number().optional(),
    description: z.string().optional(),
  })).default([]),
  bannerUrl: z.string().url().optional(),
})

export default async function tournamentRoutes(app: FastifyInstance) {

  // GET /api/v1/tournaments
  app.get<{ Querystring: { status?: string; format?: string; page?: string } }>(
    '/',
    { preHandler: [app.optionalAuth] },
    async (req) => {
      const { status, format, page = '1' } = req.query
      const p = parseInt(page)
      const limit = 20

      const where: any = {}
      if (status) where.status = status
      if (format) where.format = format

      const [tournaments, total] = await prisma.$transaction([
        prisma.tournament.findMany({
          where,
          orderBy: [{ startsAt: 'asc' }],
          skip: (p - 1) * limit,
          take: limit,
          include: {
            organizer: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
          },
        }),
        prisma.tournament.count({ where }),
      ])

      return { data: tournaments, meta: { total, page: p, limit, hasNextPage: p * limit < total } }
    },
  )

  // POST /api/v1/tournaments
  app.post('/', { preHandler: [app.authenticate] }, async (req, reply) => {
    const { sub: userId } = req.user
    const body = createTournamentSchema.parse(req.body)

    const tournament = await prisma.tournament.create({
      data: {
        ...body,
        organizerId: userId,
        startsAt: new Date(body.startsAt),
        endsAt: new Date(body.endsAt),
        registrationDeadline: body.registrationDeadline ? new Date(body.registrationDeadline) : undefined,
        status: 'draft',
      },
    })

    return reply.code(201).send({ data: tournament })
  })

  // GET /api/v1/tournaments/:id
  app.get<{ Params: { id: string } }>('/:id', { preHandler: [app.optionalAuth] }, async (req, reply) => {
    const { id } = req.params
    const userId = (req.user as any)?.sub

    const tournament = await prisma.tournament.findUnique({
      where: { id },
      include: {
        organizer: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        _count: { select: { registrations: true, submissions: true } },
      },
    })

    if (!tournament) return reply.code(404).send({ error: 'Not Found' })

    let userRegistered = false
    if (userId) {
      const reg = await prisma.tournamentRegistration.findUnique({
        where: { tournamentId_userId: { tournamentId: id, userId } },
      })
      userRegistered = !!reg
    }

    return { data: { ...tournament, userRegistered } }
  })

  // POST /api/v1/tournaments/:id/register
  app.post<{ Params: { id: string } }>('/:id/register', { preHandler: [app.authenticate] }, async (req, reply) => {
    const { id: tournamentId } = req.params
    const { sub: userId } = req.user

    const tournament = await prisma.tournament.findUnique({ where: { id: tournamentId } })
    if (!tournament) return reply.code(404).send({ error: 'Not Found' })
    if (tournament.status !== 'open') return reply.code(400).send({ error: 'Registration closed' })

    const existing = await prisma.tournamentRegistration.findUnique({
      where: { tournamentId_userId: { tournamentId, userId } },
    })
    if (existing) return reply.code(409).send({ error: 'Already registered' })

    // Check max participants
    if (tournament.maxParticipants && tournament.participantCount >= tournament.maxParticipants) {
      return reply.code(400).send({ error: 'Tournament is full' })
    }

    // Deduct entry fee
    if (tournament.entryFeeCoins > 0) {
      const user = await prisma.user.findUnique({ where: { id: userId } })
      if (!user || user.castlyCoins < tournament.entryFeeCoins) {
        return reply.code(400).send({ error: 'Insufficient Castly Coins' })
      }
      await prisma.user.update({
        where: { id: userId },
        data: { castlyCoins: { decrement: tournament.entryFeeCoins } },
      })
    }

    await prisma.tournamentRegistration.create({
      data: { tournamentId, userId, coinsSpent: tournament.entryFeeCoins },
    })

    await prisma.tournament.update({
      where: { id: tournamentId },
      data: { participantCount: { increment: 1 } },
    })

    await awardXP(userId, 25, 'tournament_joined', tournamentId)

    return reply.code(201).send({ data: { registered: true } })
  })

  // GET /api/v1/tournaments/:id/leaderboard
  app.get<{ Params: { id: string }; Querystring: { page?: string } }>(
    '/:id/leaderboard',
    async (req, reply) => {
      const { id: tournamentId } = req.params
      const page = parseInt(req.query.page ?? '1')
      const limit = 50

      const submissions = await prisma.tournamentSubmission.findMany({
        where: { tournamentId, isVerified: true },
        orderBy: [{ score: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
        include: {
          user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
          catch: {
            select: {
              id: true, speciesName: true, weightGrams: true, photoUrls: true,
            },
          },
        },
      })

      const leaderboard = submissions.map((sub, idx) => ({
        rank: (page - 1) * limit + idx + 1,
        userId: sub.userId,
        user: sub.user,
        score: sub.score,
        bestCatch: sub.catch,
        verifiedAt: sub.verifiedAt,
      }))

      return { data: leaderboard }
    },
  )

  // POST /api/v1/tournaments/:id/submit
  app.post<{ Params: { id: string } }>('/:id/submit', { preHandler: [app.authenticate] }, async (req, reply) => {
    const { id: tournamentId } = req.params
    const { sub: userId } = req.user
    const { catchId } = req.body as { catchId: string }

    const tournament = await prisma.tournament.findUnique({ where: { id: tournamentId } })
    if (!tournament) return reply.code(404).send({ error: 'Not Found' })
    if (tournament.status !== 'active') return reply.code(400).send({ error: 'Tournament not active' })

    const registration = await prisma.tournamentRegistration.findUnique({
      where: { tournamentId_userId: { tournamentId, userId } },
    })
    if (!registration) return reply.code(403).send({ error: 'Not registered in this tournament' })

    const catchEntry = await prisma.catch.findFirst({ where: { id: catchId, userId } })
    if (!catchEntry) return reply.code(404).send({ error: 'Catch not found' })

    // Check species filter
    if (tournament.speciesFilter.length > 0 &&
      !tournament.speciesFilter.includes(catchEntry.speciesName)) {
      return reply.code(400).send({ error: `Only ${tournament.speciesFilter.join(', ')} are eligible` })
    }

    // Calculate score based on method
    let score = 0
    switch (tournament.scoringMethod) {
      case 'total_weight':
      case 'largest_single':
        score = catchEntry.weightGrams ?? 0
        break
      case 'most_catches':
        score = 1
        break
      case 'species_count':
        score = 1
        break
    }

    const submission = await prisma.tournamentSubmission.upsert({
      where: { tournamentId_catchId: { tournamentId, catchId } },
      create: { tournamentId, userId, catchId, score },
      update: { score },
    })

    return reply.code(201).send({ data: submission })
  })
}
