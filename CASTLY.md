# 🎣 CASTLY — Development Guide

## Quick Start

### 1. Prerequisites
- Node.js 20+
- Python 3.12+
- Docker + Docker Compose

### 2. Environment
```bash
cp .env.example .env
# Fill in your API keys (Mapbox, Anthropic, Stripe, etc.)
```

### 3. Start infrastructure
```bash
npm run docker:up
# PostgreSQL, Redis, MongoDB, ClickHouse, Elasticsearch, Kafka, MinIO
```

### 4. Install dependencies
```bash
npm install
```

### 5. Database setup
```bash
npm run db:migrate   # Run Prisma migrations
npm run db:seed      # Seed demo data
npm run db:studio    # Open Prisma Studio (GUI)
```

### 6. Start all services
```bash
npm run dev
# Web:          http://localhost:3000
# API:          http://localhost:3001
# API Docs:     http://localhost:3001/docs
# AI Service:   http://localhost:8000
```

### 7. Python AI Service (separate terminal)
```bash
cd apps/ai-service
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

---

## Project Structure

```
castly/
├── apps/
│   ├── web/              # Next.js 15 frontend
│   │   ├── src/app/      # App Router pages
│   │   │   ├── (auth)/   # Login, Register
│   │   │   └── (app)/    # Feed, Map, Log, Tournaments, Clubs, AI, Marketplace, Profile
│   │   └── src/components/
│   │       ├── catch/    # CatchCard, CatchForm
│   │       ├── map/      # FishingMap (Mapbox), SpotSheet, MapControls
│   │       ├── ai/       # BiteForecastBanner, BiteForecastWidget
│   │       └── layout/   # Navbar, BottomNav
│   │
│   ├── api/              # Fastify Node.js backend
│   │   └── src/
│   │       ├── routes/   # auth, catches, sessions, spots, feed,
│   │       │             # tournaments, clubs, ai, marketplace,
│   │       │             # notifications, upload, webhooks
│   │       ├── services/ # gamification, forecast, recommendations
│   │       └── utils/    # geo
│   │
│   └── ai-service/       # Python FastAPI
│       ├── routers/      # fish_id, forecast, assistant, recommendations
│       └── services/     # FishRecognitionService, BiteForecastService, AIAssistantService
│
└── packages/
    ├── db/               # Prisma schema + seed
    │   └── prisma/schema.prisma
    └── shared/           # TypeScript types + utils
        └── src/types/    # User, Catch, Spot, Tournament, Club...
```

---

## Key Features Implemented

### ✅ Core
- [x] Auth (register/login/JWT/refresh)
- [x] Catch log with AI fish recognition
- [x] Fishing sessions (start/end/stats)
- [x] Spot map with privacy levels (0-3)
- [x] Bite forecast (rule-based + ML ready)
- [x] Social feed (home/explore/nearby)

### ✅ Social
- [x] Follow system
- [x] Catch reactions (🐟🔥🤫🏆)
- [x] Comments
- [x] Clubs with private spots
- [x] Tournaments (Flash/Weekend/League)

### ✅ AI
- [x] Fish ID (PyTorch EfficientNet + Claude Vision fallback)
- [x] Bite Forecast (solunar + weather + ML)
- [x] AI Assistant "Cast" (Claude claude-sonnet-4-6 + fishing knowledge)
- [x] Gear recommendations
- [x] Spot recommendations

### ✅ Gamification
- [x] XP system + levels
- [x] 16 badges (species/activity/social/secret)
- [x] Castly Coins
- [x] Personal bests

### ✅ Marketplace
- [x] C2C gear listings
- [x] Gear Passport (catch history per item)
- [x] Fishing guide profiles

### ✅ Infrastructure
- [x] Monorepo (Turborepo)
- [x] Docker Compose (all services)
- [x] Prisma schema (PostgreSQL + PostGIS)
- [x] S3 upload with presigned URLs
- [x] Stripe webhooks (subscription management)

---

## API Quick Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/register` | Register new user |
| POST | `/api/v1/auth/login` | Login → JWT |
| GET  | `/api/v1/auth/me` | Current user |
| POST | `/api/v1/catches` | Log catch |
| GET  | `/api/v1/spots/nearby?lat=&lng=` | Nearby spots |
| GET  | `/api/v1/spots/:id/forecast` | Bite forecast |
| GET  | `/api/v1/feed/home` | Personal feed |
| POST | `/api/v1/ai/identify-fish` | AI fish ID |
| POST | `/api/v1/ai/assistant` | Chat with Cast |
| GET  | `/api/v1/ai/recommend-spots` | AI spot recommendations |
| POST | `/api/v1/tournaments/:id/register` | Join tournament |

Full Swagger docs: `http://localhost:3001/docs`

---

## Environment Variables

See `.env.example` for full list. Minimum required:
- `DATABASE_URL` — PostgreSQL connection string
- `REDIS_URL` — Redis URL
- `JWT_SECRET` — JWT signing secret
- `NEXT_PUBLIC_MAPBOX_TOKEN` — Mapbox public token
- `ANTHROPIC_API_KEY` — For AI assistant + fish ID fallback

Optional (for full functionality):
- `TOMORROW_IO_API_KEY` — Weather forecasts
- `STRIPE_SECRET_KEY` — Payment processing
- `AWS_*` / `CLOUDFLARE_R2_*` — Media storage

---

## Demo Credentials

After running `npm run db:seed`:
- `pike@castly.app` / `castly123` (Pro user, guide)
- `carp@castly.app` / `castly123` (Elite user)
- `sarah@castly.app` / `castly123` (Pro user)
- `night@castly.app` / `castly123` (Free user)

---

## Roadmap

### MVP (current)
Core catch log + map + AI fish ID + bite forecast + basic social

### V1 (next)
Subscriptions (Stripe) + Tournaments + Clubs + Marketplace live

### V2
AI Session Reel + Elite tier + Brand partnerships + Mobile app (Expo)
