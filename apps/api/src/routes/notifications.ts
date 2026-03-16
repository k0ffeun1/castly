import { FastifyInstance } from 'fastify'
import { prisma } from '@castly/db'

export default async function notificationRoutes(app: FastifyInstance) {

  app.get<{ Querystring: { page?: string; unreadOnly?: string } }>(
    '/',
    { preHandler: [app.authenticate] },
    async (req) => {
      const { sub: userId } = req.user
      const page = parseInt(req.query.page ?? '1')
      const unreadOnly = req.query.unreadOnly === 'true'

      const [notifications, unreadCount] = await prisma.$transaction([
        prisma.notification.findMany({
          where: { userId, ...(unreadOnly ? { isRead: false } : {}) },
          orderBy: { createdAt: 'desc' },
          skip: (page - 1) * 30,
          take: 30,
        }),
        prisma.notification.count({ where: { userId, isRead: false } }),
      ])

      return { data: notifications, meta: { page, unreadCount } }
    },
  )

  app.patch<{ Params: { id: string } }>(
    '/:id/read',
    { preHandler: [app.authenticate] },
    async (req, reply) => {
      const { id } = req.params
      const { sub: userId } = req.user

      await prisma.notification.updateMany({
        where: { id, userId },
        data: { isRead: true },
      })

      return reply.code(204).send()
    },
  )

  app.post('/read-all', { preHandler: [app.authenticate] }, async (req, reply) => {
    const { sub: userId } = req.user
    await prisma.notification.updateMany({ where: { userId }, data: { isRead: true } })
    return reply.code(204).send()
  })
}
