import Fastify, { FastifyInstance } from 'fastify'
import cors from '@fastify/cors'
import jwt from '@fastify/jwt'
import rateLimit from '@fastify/rate-limit'
import multipart from '@fastify/multipart'
import swagger from '@fastify/swagger'
import swaggerUi from '@fastify/swagger-ui'
import { config } from './config'

// Routes
import authRoutes from './routes/auth'
import userRoutes from './routes/users'
import catchRoutes from './routes/catches'
import sessionRoutes from './routes/sessions'
import spotRoutes from './routes/spots'
import feedRoutes from './routes/feed'
import tournamentRoutes from './routes/tournaments'
import clubRoutes from './routes/clubs'
import aiRoutes from './routes/ai'
import marketplaceRoutes from './routes/marketplace'
import notificationRoutes from './routes/notifications'
import uploadRoutes from './routes/upload'
import webhookRoutes from './routes/webhooks'

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: {
      level: config.env === 'production' ? 'info' : 'debug',
      transport: config.env === 'development'
        ? { target: 'pino-pretty', options: { colorize: true } }
        : undefined,
    },
    trustProxy: true,
  })

  // ── Plugins ──────────────────────────────────────────────
  await app.register(cors, {
    origin: config.cors.origins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  })

  await app.register(jwt, {
    secret: config.jwt.secret,
    sign: { expiresIn: config.jwt.expiresIn },
  })

  await app.register(rateLimit, {
    global: true,
    max: 200,
    timeWindow: '1 minute',
    keyGenerator: (req) => req.headers['x-forwarded-for'] as string || req.ip,
  })

  await app.register(multipart, {
    limits: {
      fileSize: 50 * 1024 * 1024, // 50MB
      files: 10,
    },
  })

  // ── Swagger docs ─────────────────────────────────────────
  if (config.env !== 'production') {
    await app.register(swagger, {
      openapi: {
        info: {
          title: 'CASTLY API',
          description: 'Social Network for Anglers — REST API',
          version: '1.0.0',
        },
        servers: [{ url: `http://localhost:${config.port}` }],
        components: {
          securitySchemes: {
            bearerAuth: {
              type: 'http',
              scheme: 'bearer',
              bearerFormat: 'JWT',
            },
          },
        },
      },
    })

    await app.register(swaggerUi, {
      routePrefix: '/docs',
      uiConfig: { docExpansion: 'list' },
    })
  }

  // ── Decorators ───────────────────────────────────────────

  // Auth decorator
  app.decorate('authenticate', async (req: any, reply: any) => {
    try {
      await req.jwtVerify()
    } catch {
      reply.code(401).send({ error: 'Unauthorized', message: 'Invalid or expired token' })
    }
  })

  // Optional auth (doesn't fail if no token)
  app.decorate('optionalAuth', async (req: any) => {
    try {
      await req.jwtVerify()
    } catch {
      // continue without user
    }
  })

  // ── Routes ───────────────────────────────────────────────
  await app.register(authRoutes, { prefix: '/api/v1/auth' })
  await app.register(userRoutes, { prefix: '/api/v1/users' })
  await app.register(catchRoutes, { prefix: '/api/v1/catches' })
  await app.register(sessionRoutes, { prefix: '/api/v1/sessions' })
  await app.register(spotRoutes, { prefix: '/api/v1/spots' })
  await app.register(feedRoutes, { prefix: '/api/v1/feed' })
  await app.register(tournamentRoutes, { prefix: '/api/v1/tournaments' })
  await app.register(clubRoutes, { prefix: '/api/v1/clubs' })
  await app.register(aiRoutes, { prefix: '/api/v1/ai' })
  await app.register(marketplaceRoutes, { prefix: '/api/v1/marketplace' })
  await app.register(notificationRoutes, { prefix: '/api/v1/notifications' })
  await app.register(uploadRoutes, { prefix: '/api/v1/upload' })
  await app.register(webhookRoutes, { prefix: '/api/v1/webhooks' })

  // ── Health check ─────────────────────────────────────────
  app.get('/health', async () => ({
    status: 'ok',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  }))

  // ── Error handler ────────────────────────────────────────
  app.setErrorHandler((error, _req, reply) => {
    app.log.error(error)

    if (error.validation) {
      return reply.code(400).send({
        statusCode: 400,
        error: 'Bad Request',
        message: error.message,
      })
    }

    const code = error.statusCode ?? 500
    reply.code(code).send({
      statusCode: code,
      error: error.name ?? 'Error',
      message: code === 500 ? 'Internal server error' : error.message,
    })
  })

  return app
}
