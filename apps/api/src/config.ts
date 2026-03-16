import 'dotenv/config'

function required(key: string): string {
  const val = process.env[key]
  if (!val) throw new Error(`Missing required env var: ${key}`)
  return val
}

function optional(key: string, fallback = ''): string {
  return process.env[key] ?? fallback
}

export const config = {
  env: optional('NODE_ENV', 'development') as 'development' | 'production' | 'test',
  port: parseInt(optional('API_PORT', '3001')),
  host: optional('API_HOST', '0.0.0.0'),

  db: {
    url: required('DATABASE_URL'),
  },

  redis: {
    url: optional('REDIS_URL', 'redis://localhost:6379'),
  },

  jwt: {
    secret: optional('JWT_SECRET', 'castly-dev-secret-change-in-prod'),
    expiresIn: optional('JWT_EXPIRES_IN', '7d'),
    refreshExpiresIn: optional('JWT_REFRESH_EXPIRES_IN', '30d'),
  },

  ai: {
    serviceUrl: optional('AI_SERVICE_URL', 'http://localhost:8000'),
    serviceSecret: optional('AI_SERVICE_SECRET', 'internal-secret'),
    anthropicKey: optional('ANTHROPIC_API_KEY'),
  },

  weather: {
    tomorrowKey: optional('TOMORROW_IO_API_KEY'),
    openWeatherKey: optional('OPENWEATHER_API_KEY'),
  },

  mapbox: {
    secretToken: optional('MAPBOX_SECRET_TOKEN'),
  },

  aws: {
    accessKeyId: optional('AWS_ACCESS_KEY_ID'),
    secretAccessKey: optional('AWS_SECRET_ACCESS_KEY'),
    region: optional('AWS_REGION', 'us-east-1'),
    bucket: optional('AWS_S3_BUCKET', 'castly-media'),
  },

  stripe: {
    secretKey: optional('STRIPE_SECRET_KEY'),
    webhookSecret: optional('STRIPE_WEBHOOK_SECRET'),
    proPriceId: optional('STRIPE_PRO_PRICE_ID'),
    elitePriceId: optional('STRIPE_ELITE_PRICE_ID'),
  },

  firebase: {
    projectId: optional('FIREBASE_PROJECT_ID'),
    clientEmail: optional('FIREBASE_CLIENT_EMAIL'),
    privateKey: optional('FIREBASE_PRIVATE_KEY'),
  },

  resend: {
    apiKey: optional('RESEND_API_KEY'),
    from: optional('EMAIL_FROM', 'noreply@castly.app'),
  },

  cors: {
    origins: optional('CORS_ORIGINS', 'http://localhost:3000').split(','),
  },
} as const
