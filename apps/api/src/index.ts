import { buildApp } from './app'
import { config } from './config'
import { prisma } from '@castly/db'

async function start() {
  const app = await buildApp()

  try {
    // Verify DB connection
    await prisma.$connect()
    app.log.info('✅ Database connected')

    await app.listen({ port: config.port, host: config.host })
    app.log.info(`🎣 CASTLY API running on http://${config.host}:${config.port}`)
    app.log.info(`📚 Swagger docs: http://localhost:${config.port}/docs`)
  } catch (err) {
    app.log.error(err)
    await prisma.$disconnect()
    process.exit(1)
  }

  const shutdown = async () => {
    app.log.info('Shutting down...')
    await app.close()
    await prisma.$disconnect()
    process.exit(0)
  }

  process.on('SIGTERM', shutdown)
  process.on('SIGINT', shutdown)
}

start()
