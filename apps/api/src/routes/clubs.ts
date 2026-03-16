import { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { prisma } from '@castly/db'
import { awardXP } from '../services/gamificationService'
import crypto from 'crypto'

const createClubSchema = z.object({
  name: z.string().min(2).max(200),
  description: z.string().max(2000).optional(),
  region: z.string().max(100).optional(),
  country: z.string().length(2).optional(),
  specialization: z.array(z.string()).default([]),
  isPrivate: z.boolean().default(false),
  requiresApproval: z.boolean().default(true),
})

export default async function clubRoutes(app: FastifyInstance) {

  // GET /api/v1/clubs
  app.get<{ Querystring: { country?: string; species?: string; page?: string } }>(
    '/',
    async (req) => {
      const { country, species, page = '1' } = req.query
      const p = parseInt(page)
      const limit = 20

      const where: any = { isPrivate: false }
      if (country) where.country = country
      if (species) where.specialization = { has: species }

      const clubs = await prisma.club.findMany({
        where,
        orderBy: { memberCount: 'desc' },
        skip: (p - 1) * limit,
        take: limit,
        include: {
          owner: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        },
      })

      return { data: clubs, meta: { page: p, limit } }
    },
  )

  // POST /api/v1/clubs
  app.post('/', { preHandler: [app.authenticate] }, async (req, reply) => {
    const { sub: userId } = req.user
    const body = createClubSchema.parse(req.body)

    const inviteCode = crypto.randomBytes(5).toString('hex').toUpperCase()

    const club = await prisma.club.create({
      data: {
        ...body,
        ownerId: userId,
        inviteCode,
        members: {
          create: { userId, role: 'owner' },
        },
      },
    })

    await awardXP(userId, 50, 'club_created', club.id)
    return reply.code(201).send({ data: club })
  })

  // GET /api/v1/clubs/:id
  app.get<{ Params: { id: string } }>(
    '/:id',
    { preHandler: [app.optionalAuth] },
    async (req, reply) => {
      const { id } = req.params
      const userId = (req.user as any)?.sub

      const club = await prisma.club.findUnique({
        where: { id },
        include: {
          owner: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
          _count: { select: { members: true, spots: true, tournaments: true } },
        },
      })

      if (!club) return reply.code(404).send({ error: 'Not Found' })

      let userRole: string | null = null
      if (userId) {
        const membership = await prisma.clubMember.findUnique({
          where: { clubId_userId: { clubId: id, userId } },
        })
        userRole = membership?.role ?? null
      }

      if (club.isPrivate && !userRole) {
        return reply.code(403).send({ error: 'This club is private' })
      }

      return { data: { ...club, userRole, memberCount: club._count.members } }
    },
  )

  // POST /api/v1/clubs/:id/join
  app.post<{ Params: { id: string } }>(
    '/:id/join',
    { preHandler: [app.authenticate] },
    async (req, reply) => {
      const { id: clubId } = req.params
      const { sub: userId } = req.user
      const { inviteCode } = req.body as { inviteCode?: string }

      const club = await prisma.club.findUnique({ where: { id: clubId } })
      if (!club) return reply.code(404).send({ error: 'Not Found' })

      const existing = await prisma.clubMember.findUnique({
        where: { clubId_userId: { clubId, userId } },
      })
      if (existing) return reply.code(409).send({ error: 'Already a member' })

      if (club.isPrivate && club.inviteCode !== inviteCode) {
        return reply.code(403).send({ error: 'Invalid invite code' })
      }

      await prisma.clubMember.create({ data: { clubId, userId, role: 'member' } })
      await prisma.club.update({ where: { id: clubId }, data: { memberCount: { increment: 1 } } })

      return reply.code(201).send({ data: { joined: true } })
    },
  )

  // GET /api/v1/clubs/:id/members
  app.get<{ Params: { id: string }; Querystring: { page?: string } }>(
    '/:id/members',
    { preHandler: [app.authenticate] },
    async (req, reply) => {
      const { id: clubId } = req.params
      const { sub: userId } = req.user
      const page = parseInt(req.query.page ?? '1')

      const membership = await prisma.clubMember.findUnique({
        where: { clubId_userId: { clubId, userId } },
      })
      if (!membership) return reply.code(403).send({ error: 'Not a member' })

      const members = await prisma.clubMember.findMany({
        where: { clubId },
        orderBy: [{ role: 'asc' }, { joinedAt: 'asc' }],
        skip: (page - 1) * 50,
        take: 50,
        include: {
          user: {
            select: {
              id: true, username: true, displayName: true,
              avatarUrl: true, experienceLevel: true,
            },
          },
        },
      })

      return { data: members }
    },
  )

  // GET /api/v1/clubs/:id/feed
  app.get<{ Params: { id: string }; Querystring: { page?: string } }>(
    '/:id/feed',
    { preHandler: [app.authenticate] },
    async (req, reply) => {
      const { id: clubId } = req.params
      const { sub: userId } = req.user
      const page = parseInt(req.query.page ?? '1')

      const membership = await prisma.clubMember.findUnique({
        where: { clubId_userId: { clubId, userId } },
      })
      if (!membership) return reply.code(403).send({ error: 'Not a member' })

      const memberIds = await prisma.clubMember.findMany({
        where: { clubId },
        select: { userId: true },
      })

      const catches = await prisma.catch.findMany({
        where: {
          userId: { in: memberIds.map(m => m.userId) },
          visibility: { in: ['club', 'public', 'friends'] },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * 20,
        take: 20,
        include: {
          user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
          _count: { select: { reactions: true, comments: true } },
        },
      })

      return { data: catches, meta: { page } }
    },
  )

  // GET /api/v1/clubs/:id/spots
  app.get<{ Params: { id: string } }>(
    '/:id/spots',
    { preHandler: [app.authenticate] },
    async (req, reply) => {
      const { id: clubId } = req.params
      const { sub: userId } = req.user

      const membership = await prisma.clubMember.findUnique({
        where: { clubId_userId: { clubId, userId } },
      })
      if (!membership) return reply.code(403).send({ error: 'Not a member' })

      const clubSpots = await prisma.clubSpot.findMany({
        where: { clubId },
        include: {
          spot: true,
        },
      })

      return { data: clubSpots.map(cs => cs.spot) }
    },
  )
}
