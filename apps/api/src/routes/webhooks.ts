import { FastifyInstance } from 'fastify'
import Stripe from 'stripe'
import { config } from '../config'
import { prisma } from '@castly/db'

const stripe = config.stripe.secretKey ? new Stripe(config.stripe.secretKey) : null

export default async function webhookRoutes(app: FastifyInstance) {

  // POST /api/v1/webhooks/stripe
  app.post('/stripe', async (req, reply) => {
    if (!stripe || !config.stripe.webhookSecret) {
      return reply.code(501).send({ error: 'Stripe not configured' })
    }

    const sig = req.headers['stripe-signature'] as string
    let event: Stripe.Event

    try {
      event = stripe.webhooks.constructEvent(
        req.rawBody as Buffer,
        sig,
        config.stripe.webhookSecret,
      )
    } catch (err: any) {
      return reply.code(400).send({ error: `Webhook error: ${err.message}` })
    }

    switch (event.type) {
      case 'customer.subscription.created':
      case 'customer.subscription.updated': {
        const sub = event.data.object as Stripe.Subscription
        const customerId = sub.customer as string

        const user = await prisma.user.findFirst({
          where: { stripeCustomerId: customerId },
        })
        if (!user) break

        const tier = sub.items.data[0]?.price.id === config.stripe.elitePriceId
          ? 'elite' : 'pro'

        await prisma.user.update({
          where: { id: user.id },
          data: {
            subscriptionTier: tier as any,
            subscriptionExpiresAt: new Date(sub.current_period_end * 1000),
          },
        })
        break
      }

      case 'customer.subscription.deleted': {
        const sub = event.data.object as Stripe.Subscription
        const customerId = sub.customer as string

        const user = await prisma.user.findFirst({
          where: { stripeCustomerId: customerId },
        })
        if (!user) break

        await prisma.user.update({
          where: { id: user.id },
          data: { subscriptionTier: 'free', subscriptionExpiresAt: null },
        })
        break
      }
    }

    return reply.code(200).send({ received: true })
  })
}
