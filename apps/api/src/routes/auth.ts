import { FastifyInstance } from 'fastify'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import { prisma } from '@castly/db'

const registerSchema = z.object({
  username: z.string().min(3).max(30).regex(/^[a-z0-9_]+$/),
  email: z.string().email(),
  password: z.string().min(8),
  displayName: z.string().min(2).max(100),
})

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
})

export default async function authRoutes(app: FastifyInstance) {

  // POST /api/v1/auth/register
  app.post('/register', async (req, reply) => {
    const body = registerSchema.parse(req.body)

    const existing = await prisma.user.findFirst({
      where: { OR: [{ email: body.email }, { username: body.username }] },
    })
    if (existing) {
      return reply.code(409).send({
        error: 'Conflict',
        message: existing.email === body.email
          ? 'Email already in use'
          : 'Username already taken',
      })
    }

    const passwordHash = await bcrypt.hash(body.password, 12)

    const user = await prisma.user.create({
      data: {
        username: body.username.toLowerCase(),
        email: body.email.toLowerCase(),
        displayName: body.displayName,
        passwordHash,
      },
    })

    // Award first XP
    await prisma.xPTransaction.create({
      data: {
        userId: user.id,
        amount: 10,
        reason: 'Welcome to CASTLY!',
      },
    })

    const token = app.jwt.sign({ sub: user.id, username: user.username })
    const refreshToken = app.jwt.sign(
      { sub: user.id, type: 'refresh' },
      { expiresIn: '30d' },
    )

    return reply.code(201).send({
      data: {
        token,
        refreshToken,
        user: {
          id: user.id,
          username: user.username,
          displayName: user.displayName,
          email: user.email,
          subscriptionTier: user.subscriptionTier,
          xpTotal: user.xpTotal,
          castlyCoins: user.castlyCoins,
        },
      },
    })
  })

  // POST /api/v1/auth/login
  app.post('/login', async (req, reply) => {
    const body = loginSchema.parse(req.body)

    const user = await prisma.user.findUnique({
      where: { email: body.email.toLowerCase() },
    })

    if (!user || !user.passwordHash) {
      return reply.code(401).send({ error: 'Unauthorized', message: 'Invalid credentials' })
    }

    const valid = await bcrypt.compare(body.password, user.passwordHash)
    if (!valid) {
      return reply.code(401).send({ error: 'Unauthorized', message: 'Invalid credentials' })
    }

    if (!user.isActive) {
      return reply.code(403).send({ error: 'Forbidden', message: 'Account suspended' })
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastActiveAt: new Date() },
    })

    const token = app.jwt.sign({ sub: user.id, username: user.username })
    const refreshToken = app.jwt.sign(
      { sub: user.id, type: 'refresh' },
      { expiresIn: '30d' },
    )

    return {
      data: {
        token,
        refreshToken,
        user: {
          id: user.id,
          username: user.username,
          displayName: user.displayName,
          email: user.email,
          avatarUrl: user.avatarUrl,
          subscriptionTier: user.subscriptionTier,
          xpTotal: user.xpTotal,
          castlyCoins: user.castlyCoins,
          experienceLevel: user.experienceLevel,
        },
      },
    }
  })

  // POST /api/v1/auth/refresh
  app.post('/refresh', async (req, reply) => {
    const { refreshToken } = req.body as { refreshToken: string }
    if (!refreshToken) return reply.code(400).send({ error: 'Bad Request', message: 'refreshToken required' })

    let payload: { sub: string; type: string }
    try {
      payload = app.jwt.verify<{ sub: string; type: string }>(refreshToken)
    } catch {
      return reply.code(401).send({ error: 'Unauthorized', message: 'Invalid refresh token' })
    }

    if (payload.type !== 'refresh') {
      return reply.code(401).send({ error: 'Unauthorized', message: 'Invalid token type' })
    }

    const user = await prisma.user.findUnique({ where: { id: payload.sub } })
    if (!user || !user.isActive) {
      return reply.code(401).send({ error: 'Unauthorized', message: 'User not found' })
    }

    const token = app.jwt.sign({ sub: user.id, username: user.username })

    return { data: { token } }
  })

  // DELETE /api/v1/auth/logout
  app.delete('/logout', { preHandler: [app.authenticate] }, async (_req, reply) => {
    // In production: invalidate token in Redis
    return reply.code(204).send()
  })

  // GET /api/v1/auth/me
  app.get('/me', { preHandler: [app.authenticate] }, async (req) => {
    const { sub } = req.user as { sub: string }
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: sub },
      include: {
        badges: { include: { badge: true }, take: 10 },
        _count: {
          select: {
            catches: true,
            sessions: true,
            followedBy: true,
            following: true,
          },
        },
      },
    })

    return {
      data: {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        email: user.email,
        avatarUrl: user.avatarUrl,
        bio: user.bio,
        experienceLevel: user.experienceLevel,
        xpTotal: user.xpTotal,
        castlyCoins: user.castlyCoins,
        locationCity: user.locationCity,
        locationCountry: user.locationCountry,
        preferredSpecies: user.preferredSpecies,
        subscriptionTier: user.subscriptionTier,
        subscriptionExpiresAt: user.subscriptionExpiresAt,
        isVerifiedGuide: user.isVerifiedGuide,
        followersCount: user._count.followedBy,
        followingCount: user._count.following,
        catchesCount: user._count.catches,
        sessionsCount: user._count.sessions,
        badges: user.badges.map(ub => ({
          badgeId: ub.badge.id,
          badgeName: ub.badge.name,
          badgeIcon: ub.badge.icon,
          rarity: ub.badge.rarity,
          earnedAt: ub.earnedAt,
        })),
      },
    }
  })
}

// Extend FastifyInstance type
declare module 'fastify' {
  interface FastifyInstance {
    authenticate: (req: FastifyRequest, reply: FastifyReply) => Promise<void>
    optionalAuth: (req: FastifyRequest) => Promise<void>
  }
  interface FastifyRequest {
    user: { sub: string; username: string }
  }
}
