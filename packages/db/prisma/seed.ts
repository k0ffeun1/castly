// ============================================================
// CASTLY — Database Seed
// ============================================================
import { PrismaClient, WaterType, SubscriptionTier } from '@prisma/client'
import * as bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding CASTLY database...')

  // ── Badges ──────────────────────────────────────────────
  const badges = [
    // Species
    { id: 'first_catch', name: 'First Blood', description: 'Log your very first catch', icon: '🎣', rarity: 'common', category: 'activity', condition: { catches: 1 }, xpReward: 50 },
    { id: 'pike_hunter', name: 'Pike Hunter', description: 'Catch 10 pike', icon: '🐟', rarity: 'common', category: 'species', condition: { species: 'Pike', count: 10 }, xpReward: 100 },
    { id: 'pike_master', name: 'Pike Master', description: 'Catch 50 pike', icon: '🏆', rarity: 'rare', category: 'species', condition: { species: 'Pike', count: 50 }, xpReward: 500 },
    { id: 'carp_warrior', name: 'Carp Warrior', description: 'Catch 20 carp', icon: '🥇', rarity: 'common', category: 'species', condition: { species: 'Carp', count: 20 }, xpReward: 200 },
    { id: 'species_collector', name: 'Species Collector', description: 'Catch 10 different species', icon: '🌊', rarity: 'rare', category: 'species', condition: { uniqueSpecies: 10 }, xpReward: 300 },
    // Activity
    { id: 'early_bird', name: 'Early Bird', description: 'Catch a fish before 6am ten times', icon: '🌅', rarity: 'rare', category: 'activity', condition: { beforeHour: 6, count: 10 }, xpReward: 200 },
    { id: 'night_owl', name: 'Night Owl', description: 'Fish after 10pm ten times', icon: '🌙', rarity: 'rare', category: 'activity', condition: { afterHour: 22, count: 10 }, xpReward: 200 },
    { id: 'ice_king', name: 'Ice King', description: 'Fish in winter 20 times', icon: '❄️', rarity: 'epic', category: 'activity', condition: { winterSessions: 20 }, xpReward: 400 },
    { id: 'explorer', name: 'Explorer', description: 'Fish at 10 different spots', icon: '🗺️', rarity: 'common', category: 'activity', condition: { uniqueSpots: 10 }, xpReward: 150 },
    { id: 'world_traveler', name: 'World Traveler', description: 'Fish in 5 different countries', icon: '🌍', rarity: 'legendary', category: 'activity', condition: { countries: 5 }, xpReward: 1000 },
    // Social
    { id: 'crew_leader', name: 'Crew Leader', description: 'Create a club with 50+ members', icon: '🤝', rarity: 'epic', category: 'social', condition: { clubMembers: 50 }, xpReward: 500 },
    { id: 'tournament_champ', name: 'Tournament Champion', description: 'Win your first tournament', icon: '🏅', rarity: 'epic', category: 'social', condition: { tournamentsWon: 1 }, xpReward: 750 },
    // Secret
    { id: 'megaton', name: 'Megaton', description: '???', icon: '🦈', rarity: 'legendary', category: 'secret', condition: { weightGrams: 20000 }, xpReward: 2000 },
    { id: 'ghost_angler', name: 'Ghost Angler', description: '???', icon: '👻', rarity: 'rare', category: 'secret', condition: { emptySessions: 5 }, xpReward: 300 },
    { id: 'rain_king', name: 'Rain King', description: '???', icon: '🌊', rarity: 'rare', category: 'secret', condition: { rainSessions: 1 }, xpReward: 250 },
    { id: 'catch_release', name: 'Guardian', description: 'Release 50 fish', icon: '♻️', rarity: 'rare', category: 'activity', condition: { releasedFish: 50 }, xpReward: 300 },
  ]

  for (const badge of badges) {
    await prisma.badge.upsert({
      where: { id: badge.id },
      create: badge,
      update: badge,
    })
  }
  console.log(`✅ Created ${badges.length} badges`)

  // ── Demo Users ────────────────────────────────────────────
  const passwordHash = await bcrypt.hash('castly123', 10)

  const users = [
    {
      username: 'pike_king',
      email: 'pike@castly.app',
      displayName: 'Aleksei Volkov',
      bio: '🎣 Pike obsessed. Russian North explorer. 20 years on the water.',
      experienceLevel: 9,
      xpTotal: 45200,
      castlyCoins: 850,
      locationCity: 'Moscow',
      locationCountry: 'RU',
      preferredSpecies: ['Pike', 'Perch', 'Zander'],
      subscriptionTier: SubscriptionTier.pro,
      isVerifiedGuide: true,
    },
    {
      username: 'carpmaster_pro',
      email: 'carp@castly.app',
      displayName: 'Marcus Weber',
      bio: 'Carp specialist. Bavarian lakes. PB: 28.5kg mirror carp',
      experienceLevel: 8,
      xpTotal: 32100,
      castlyCoins: 420,
      locationCity: 'Munich',
      locationCountry: 'DE',
      preferredSpecies: ['Carp', 'Tench', 'Bream'],
      subscriptionTier: SubscriptionTier.elite,
      isVerifiedGuide: false,
    },
    {
      username: 'sarah_spins',
      email: 'sarah@castly.app',
      displayName: 'Sarah Mitchell',
      bio: 'Spin fishing fanatic. Pacific Northwest. C&R advocate.',
      experienceLevel: 6,
      xpTotal: 12500,
      castlyCoins: 200,
      locationCity: 'Seattle',
      locationCountry: 'US',
      preferredSpecies: ['Trout', 'Salmon', 'Bass'],
      subscriptionTier: SubscriptionTier.pro,
      isVerifiedGuide: false,
    },
    {
      username: 'night_fisher',
      email: 'night@castly.app',
      displayName: 'Ivan Petrov',
      bio: 'Night fishing maestro. Catfish & eel. Volga River regular.',
      experienceLevel: 7,
      xpTotal: 18900,
      castlyCoins: 310,
      locationCity: 'Samara',
      locationCountry: 'RU',
      preferredSpecies: ['Catfish', 'Carp', 'Bream'],
      subscriptionTier: SubscriptionTier.free,
      isVerifiedGuide: false,
    },
  ]

  const createdUsers: { id: string }[] = []
  for (const userData of users) {
    const user = await prisma.user.upsert({
      where: { email: userData.email },
      create: { ...userData, passwordHash },
      update: {},
    })
    createdUsers.push(user)
  }
  console.log(`✅ Created ${users.length} demo users`)

  // ── Seed Spots ────────────────────────────────────────────
  const spots = [
    {
      name: 'Istra Reservoir — North Bay',
      description: 'Excellent pike and perch spot, especially in autumn. Rocky bottom, depth 4-8m.',
      creatorId: createdUsers[0]?.id,
      latitude: 55.9800,
      longitude: 36.8600,
      waterBodyName: 'Istra Reservoir',
      waterType: WaterType.reservoir,
      speciesPresent: ['Pike', 'Perch', 'Bream', 'Roach'],
      depthMin: 3.0,
      depthMax: 9.0,
      fuzzyRadiusMeters: 200,
      catchCount: 142,
      avgBiteScore: 74.5,
      isVerified: true,
      verificationCount: 23,
      photos: [],
      tags: ['pike', 'spinning', 'autumn', 'rocky'],
    },
    {
      name: 'Oka River — Serpukhov Bend',
      description: 'Classic river spot. Zander and pike in current seams. Best in morning.',
      creatorId: createdUsers[0]?.id,
      latitude: 54.9100,
      longitude: 37.4200,
      waterBodyName: 'Oka River',
      waterType: WaterType.river,
      speciesPresent: ['Zander', 'Pike', 'Perch', 'Catfish'],
      depthMin: 2.0,
      depthMax: 6.0,
      fuzzyRadiusMeters: 500,
      catchCount: 89,
      avgBiteScore: 68.2,
      isVerified: true,
      verificationCount: 15,
      photos: [],
      tags: ['zander', 'river', 'spinning', 'morning'],
    },
    {
      name: 'Chiemsee — East Shore',
      description: 'Bavarian gem. Massive carp and pike. Crystal clear water.',
      creatorId: createdUsers[1]?.id,
      latitude: 47.8800,
      longitude: 12.4600,
      waterBodyName: 'Chiemsee',
      waterType: WaterType.lake,
      speciesPresent: ['Carp', 'Pike', 'Tench', 'Perch'],
      depthMin: 1.5,
      depthMax: 12.0,
      fuzzyRadiusMeters: 300,
      catchCount: 201,
      avgBiteScore: 81.3,
      isVerified: true,
      verificationCount: 41,
      photos: [],
      tags: ['carp', 'lake', 'clear-water', 'bavaria'],
    },
    {
      name: 'Lake Washington — Union Bay',
      description: 'Urban bass and trout. Easy access, productive year-round.',
      creatorId: createdUsers[2]?.id,
      latitude: 47.6600,
      longitude: -122.2900,
      waterBodyName: 'Lake Washington',
      waterType: WaterType.lake,
      speciesPresent: ['Bass', 'Trout', 'Perch', 'Carp'],
      depthMin: 1.0,
      depthMax: 8.0,
      fuzzyRadiusMeters: 200,
      catchCount: 67,
      avgBiteScore: 62.8,
      isVerified: false,
      verificationCount: 8,
      photos: [],
      tags: ['bass', 'trout', 'urban', 'accessible'],
    },
    {
      name: 'Volga River — Saratov Islands',
      description: 'Catfish paradise. Giant wels up to 50kg. Night sessions only.',
      creatorId: createdUsers[3]?.id,
      latitude: 51.5400,
      longitude: 46.0100,
      waterBodyName: 'Volga River',
      waterType: WaterType.river,
      speciesPresent: ['Catfish', 'Carp', 'Bream', 'Asp'],
      depthMin: 4.0,
      depthMax: 18.0,
      fuzzyRadiusMeters: 1000,
      catchCount: 38,
      avgBiteScore: 77.1,
      isVerified: true,
      verificationCount: 11,
      photos: [],
      tags: ['catfish', 'night', 'big-fish', 'river'],
    },
  ]

  for (const spot of spots) {
    await prisma.spot.create({ data: spot })
  }
  console.log(`✅ Created ${spots.length} seed spots`)

  console.log('🎉 Database seeded successfully!')
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
