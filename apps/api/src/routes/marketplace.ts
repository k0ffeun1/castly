import { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { prisma } from '@castly/db'

const createListingSchema = z.object({
  title: z.string().min(5).max(200),
  description: z.string().min(20).max(3000),
  category: z.enum(['rod', 'reel', 'lure', 'line', 'tackle', 'clothing', 'electronics', 'boat', 'other']),
  condition: z.enum(['new', 'like_new', 'good', 'fair']),
  price: z.number().positive(),
  currency: z.string().length(3).default('USD'),
  isNegotiable: z.boolean().default(false),
  photos: z.array(z.string().url()).min(1).max(10),
  location: z.string().max(200).optional(),
  shipsWorldwide: z.boolean().default(false),
  shippingCost: z.number().nonnegative().optional(),
  catchesWithGear: z.number().int().min(0).default(0),
  speciesCaughtWith: z.array(z.string()).default([]),
  gearHistory: z.string().max(1000).optional(),
})

export default async function marketplaceRoutes(app: FastifyInstance) {

  // GET /api/v1/marketplace/listings
  app.get<{
    Querystring: {
      category?: string; condition?: string
      minPrice?: string; maxPrice?: string
      search?: string; page?: string
    }
  }>('/listings', async (req) => {
    const { category, condition, minPrice, maxPrice, search, page = '1' } = req.query
    const p = parseInt(page)
    const limit = 24

    const where: any = { isActive: true }
    if (category) where.category = category
    if (condition) where.condition = condition
    if (minPrice) where.price = { ...where.price, gte: parseFloat(minPrice) }
    if (maxPrice) where.price = { ...where.price, lte: parseFloat(maxPrice) }
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ]
    }

    const [listings, total] = await prisma.$transaction([
      prisma.marketplaceListing.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (p - 1) * limit,
        take: limit,
        include: {
          seller: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        },
      }),
      prisma.marketplaceListing.count({ where }),
    ])

    return { data: listings, meta: { total, page: p, limit, hasNextPage: p * limit < total } }
  })

  // POST /api/v1/marketplace/listings
  app.post('/listings', { preHandler: [app.authenticate] }, async (req, reply) => {
    const { sub: sellerId } = req.user
    const body = createListingSchema.parse(req.body)

    const listing = await prisma.marketplaceListing.create({
      data: { ...body, sellerId },
    })

    return reply.code(201).send({ data: listing })
  })

  // GET /api/v1/marketplace/listings/:id
  app.get<{ Params: { id: string } }>('/listings/:id', async (req, reply) => {
    const { id } = req.params

    const listing = await prisma.marketplaceListing.findUnique({
      where: { id },
      include: {
        seller: {
          select: {
            id: true, username: true, displayName: true, avatarUrl: true,
            isVerifiedGuide: true, experienceLevel: true,
          },
        },
      },
    })

    if (!listing) return reply.code(404).send({ error: 'Not Found' })

    // Increment view count
    await prisma.marketplaceListing.update({
      where: { id },
      data: { viewCount: { increment: 1 } },
    }).catch(() => {})

    return { data: listing }
  })

  // PATCH /api/v1/marketplace/listings/:id
  app.patch<{ Params: { id: string } }>('/listings/:id', { preHandler: [app.authenticate] }, async (req, reply) => {
    const { id } = req.params
    const { sub: userId } = req.user

    const existing = await prisma.marketplaceListing.findFirst({ where: { id, sellerId: userId } })
    if (!existing) return reply.code(404).send({ error: 'Not Found' })

    const body = createListingSchema.partial().parse(req.body)
    const updated = await prisma.marketplaceListing.update({ where: { id }, data: body })

    return { data: updated }
  })

  // DELETE /api/v1/marketplace/listings/:id (soft delete)
  app.delete<{ Params: { id: string } }>('/listings/:id', { preHandler: [app.authenticate] }, async (req, reply) => {
    const { id } = req.params
    const { sub: userId } = req.user

    const existing = await prisma.marketplaceListing.findFirst({ where: { id, sellerId: userId } })
    if (!existing) return reply.code(404).send({ error: 'Not Found' })

    await prisma.marketplaceListing.update({ where: { id }, data: { isActive: false } })
    return reply.code(204).send()
  })

  // GET /api/v1/marketplace/guides
  app.get<{ Querystring: { country?: string; species?: string; page?: string } }>(
    '/guides',
    async (req) => {
      const { country, species, page = '1' } = req.query
      const p = parseInt(page)

      const where: any = { isVerifiedGuide: true, isActive: true }
      if (country) where.locationCountry = country

      const guides = await prisma.user.findMany({
        where,
        select: {
          id: true, username: true, displayName: true, avatarUrl: true,
          bio: true, locationCity: true, locationCountry: true,
          preferredSpecies: true, experienceLevel: true,
          _count: { select: { catches: true, sessions: true } },
        },
        skip: (p - 1) * 20,
        take: 20,
      })

      return { data: guides }
    },
  )
}
