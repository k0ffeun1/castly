import { FastifyInstance } from 'fastify'
import axios from 'axios'
import { config } from '../config'
import { prisma } from '@castly/db'
import { getBiteForecast } from '../services/forecastService'
import { getSpotRecommendations } from '../services/recommendationService'

export default async function aiRoutes(app: FastifyInstance) {

  // POST /api/v1/ai/identify-fish
  // Proxies to Python AI service
  app.post('/identify-fish', { preHandler: [app.authenticate] }, async (req, reply) => {
    const { imageUrl, imageBase64 } = req.body as {
      imageUrl?: string
      imageBase64?: string
    }

    if (!imageUrl && !imageBase64) {
      return reply.code(400).send({ error: 'imageUrl or imageBase64 required' })
    }

    try {
      const { data } = await axios.post(
        `${config.ai.serviceUrl}/identify-fish`,
        { imageUrl, imageBase64 },
        {
          headers: { 'X-Service-Secret': config.ai.serviceSecret },
          timeout: 30000,
        },
      )

      // Log usage
      const { sub: userId } = req.user
      await prisma.xPTransaction.create({
        data: { userId, amount: 2, reason: 'ai_fish_id_used' },
      }).catch(() => {})

      return { data: data.result }
    } catch (err: any) {
      app.log.error('AI identify-fish error:', err.message)
      return reply.code(502).send({ error: 'AI service unavailable' })
    }
  })

  // GET /api/v1/ai/forecast
  app.get<{ Querystring: { lat: string; lng: string; date?: string; spotId?: string } }>(
    '/forecast',
    { preHandler: [app.optionalAuth] },
    async (req, reply) => {
      const { lat, lng, date, spotId } = req.query
      if (!lat || !lng) return reply.code(400).send({ error: 'lat and lng required' })

      const forecastDate = date ?? new Date().toISOString().split('T')[0]!
      const forecast = await getBiteForecast(parseFloat(lat), parseFloat(lng), forecastDate, spotId)

      return { data: forecast }
    },
  )

  // POST /api/v1/ai/assistant
  app.post('/assistant', { preHandler: [app.authenticate] }, async (req, reply) => {
    const { sub: userId } = req.user
    const { messages, context } = req.body as {
      messages: { role: 'user' | 'assistant'; content: string }[]
      context?: {
        lat?: number
        lng?: number
        spotId?: string
        sessionId?: string
      }
    }

    if (!messages?.length) {
      return reply.code(400).send({ error: 'messages required' })
    }

    // Get user context for personalization
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        preferredSpecies: true,
        locationCity: true,
        locationCountry: true,
        experienceLevel: true,
        subscriptionTier: true,
      },
    })

    // Rate limit for free users: 10 messages/day
    if (user?.subscriptionTier === 'free') {
      // In production: check Redis counter
    }

    try {
      const { data } = await axios.post(
        `${config.ai.serviceUrl}/assistant`,
        {
          messages,
          user_context: {
            preferred_species: user?.preferredSpecies,
            location_city: user?.locationCity,
            experience_level: user?.experienceLevel,
            ...context,
          },
        },
        {
          headers: { 'X-Service-Secret': config.ai.serviceSecret },
          timeout: 60000,
        },
      )

      return { data: data.response }
    } catch (err: any) {
      app.log.error('AI assistant error:', err.message)
      return reply.code(502).send({ error: 'AI service unavailable' })
    }
  })

  // GET /api/v1/ai/recommend-spots
  app.get<{
    Querystring: {
      lat: string; lng: string; radius?: string
      species?: string; date?: string
    }
  }>(
    '/recommend-spots',
    { preHandler: [app.authenticate] },
    async (req, reply) => {
      const { lat, lng, radius = '50', species, date } = req.query
      if (!lat || !lng) return reply.code(400).send({ error: 'lat and lng required' })

      const { sub: userId } = req.user
      const recommendations = await getSpotRecommendations(
        userId,
        parseFloat(lat),
        parseFloat(lng),
        parseFloat(radius),
        species,
        date,
      )

      return { data: recommendations }
    },
  )

  // GET /api/v1/ai/recommend-gear
  app.get<{ Querystring: { spotId?: string; species?: string; technique?: string } }>(
    '/recommend-gear',
    { preHandler: [app.authenticate] },
    async (req, reply) => {
      const { spotId, species, technique } = req.query
      const { sub: userId } = req.user

      // Get successful gear from this spot or species
      const successfulCatches = await prisma.catch.findMany({
        where: {
          visibility: 'public',
          ...(spotId ? { spotId } : {}),
          ...(species ? { speciesName: species } : {}),
          weightGrams: { not: null },
        },
        orderBy: { weightGrams: 'desc' },
        take: 50,
        select: {
          lureName: true, lureColor: true, technique: true,
          rodName: true, reelName: true, lineType: true, lineWeightLb: true,
          speciesName: true, weightGrams: true,
        },
      })

      // Aggregate popular gear
      const gearFrequency: Record<string, { count: number; avgWeight: number; totalWeight: number }> = {}
      for (const c of successfulCatches) {
        const key = [c.lureName, c.lureColor, c.technique].filter(Boolean).join(' / ')
        if (!key) continue
        if (!gearFrequency[key]) gearFrequency[key] = { count: 0, avgWeight: 0, totalWeight: 0 }
        gearFrequency[key]!.count++
        gearFrequency[key]!.totalWeight += c.weightGrams ?? 0
      }

      const recommendations = Object.entries(gearFrequency)
        .map(([name, stats]) => ({
          name,
          usageCount: stats.count,
          avgWeightKg: Math.round(stats.totalWeight / stats.count / 100) / 10,
          matchScore: Math.min(100, stats.count * 10),
        }))
        .sort((a, b) => b.matchScore - a.matchScore)
        .slice(0, 10)

      return { data: recommendations }
    },
  )
}
