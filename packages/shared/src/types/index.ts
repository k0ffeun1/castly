// ============================================================
// CASTLY — Shared TypeScript Types
// ============================================================

// ── Enums ────────────────────────────────────────────────────

export type SubscriptionTier = 'free' | 'pro' | 'elite'
export type WaterType = 'river' | 'lake' | 'sea' | 'reservoir' | 'pond' | 'canal'
export type WaterClarity = 'clear' | 'stained' | 'murky'
export type PrivacyLevel = 0 | 1 | 2 | 3
export type VisibilityLevel = 'private' | 'friends' | 'club' | 'public'
export type SpotVisibility = 'public' | 'club' | 'private'
export type TournamentFormat = 'daily_flash' | 'weekend' | 'season_league' | 'club_cup' | 'branded' | 'charity'
export type ScoringMethod = 'total_weight' | 'largest_single' | 'most_catches' | 'species_count'
export type TournamentStatus = 'draft' | 'open' | 'active' | 'completed' | 'cancelled'
export type ClubRole = 'owner' | 'admin' | 'moderator' | 'member' | 'guest'
export type ListingCategory = 'rod' | 'reel' | 'lure' | 'line' | 'tackle' | 'clothing' | 'electronics' | 'boat' | 'other'
export type ListingCondition = 'new' | 'like_new' | 'good' | 'fair'

// ── GeoPoint ─────────────────────────────────────────────────

export interface GeoPoint {
  lat: number
  lng: number
}

export interface GeoPolygon {
  coordinates: [number, number][]
}

// ── Weather ──────────────────────────────────────────────────

export interface WeatherSnapshot {
  temp: number           // Celsius
  feelsLike: number
  humidity: number       // %
  pressure: number       // hPa
  windSpeed: number      // m/s
  windDirection: number  // degrees
  cloudCover: number     // %
  uvIndex: number
  condition: string
  icon: string
  precipMm: number
  visibility: number     // km
}

export interface SolunarData {
  moonPhase: number      // 0-1
  moonPhaseName: string
  isMajorPeriod: boolean
  isMinorPeriod: boolean
  majorStart?: string
  majorEnd?: string
  minorStart?: string
  minorEnd?: string
  score: number          // 0-100
}

// ── User ─────────────────────────────────────────────────────

export interface User {
  id: string
  username: string
  displayName: string
  avatarUrl?: string
  bio?: string
  experienceLevel: number  // 1-10
  xpTotal: number
  castlyCoins: number
  locationCity?: string
  locationCountry?: string
  preferredSpecies: string[]
  subscriptionTier: SubscriptionTier
  subscriptionExpiresAt?: string
  isVerifiedGuide: boolean
  followersCount: number
  followingCount: number
  catchesCount: number
  personalBests: PersonalBest[]
  badges: UserBadge[]
  createdAt: string
  lastActiveAt?: string
}

export interface PersonalBest {
  species: string
  weightGrams: number
  lengthMm: number
  catchId: string
  date: string
}

export interface UserBadge {
  badgeId: string
  badgeName: string
  badgeIcon: string
  earnedAt: string
  rarity: 'common' | 'rare' | 'epic' | 'legendary'
}

export interface UserStats {
  totalCatches: number
  totalSessions: number
  totalWeightKg: number
  uniqueSpecies: number
  spotsDiscovered: number
  tournamentsWon: number
  longestStreak: number
  currentStreak: number
  topSpecies: { species: string; count: number }[]
  monthlyActivity: { month: string; catches: number }[]
}

// ── Gear ─────────────────────────────────────────────────────

export interface GearSetup {
  rodName?: string
  rodLength?: number       // cm
  rodAction?: string
  reelName?: string
  lineType?: string
  lineWeightLb?: number
  lureName?: string
  lureColor?: string
  lureWeightG?: number
  hookSize?: string
  technique?: string
  depth?: number           // meters
  castDistance?: number    // meters
}

// ── Catch ─────────────────────────────────────────────────────

export interface CatchEntry {
  id: string
  sessionId: string
  userId: string
  user?: Pick<User, 'id' | 'username' | 'displayName' | 'avatarUrl'>
  spotId?: string
  spot?: Pick<Spot, 'id' | 'name' | 'waterBodyName' | 'waterType'>

  // Fish data
  speciesName: string
  speciesScientific?: string
  weightGrams?: number
  lengthMm?: number
  photoUrls: string[]
  videoUrl?: string

  // AI data
  aiSpeciesConfidence?: number
  aiIdentified: boolean
  aiInsights?: string[]
  aiSizeEstimateGrams?: number
  aiQualityScore?: number

  // Location
  location?: GeoPoint
  locationFuzzyRadius: number

  // Gear
  gear?: GearSetup

  // Conditions
  caughtAt: string
  waterTempCelsius?: number
  waterClarity?: WaterClarity
  weather?: WeatherSnapshot
  wasReleased: boolean

  // Social
  visibility: VisibilityLevel
  caption?: string
  tags: string[]
  reactionsCount: number
  commentsCount: number
  userReaction?: string
  isPersonalBest: boolean

  createdAt: string
}

export interface CatchComment {
  id: string
  catchId: string
  userId: string
  user: Pick<User, 'id' | 'username' | 'displayName' | 'avatarUrl'>
  text: string
  createdAt: string
}

export interface CatchReaction {
  type: 'like' | 'fire' | 'secret' | 'trophy'
  emoji: string
  label: string
}

// ── Session ───────────────────────────────────────────────────

export interface FishingSession {
  id: string
  userId: string
  user?: Pick<User, 'id' | 'username' | 'displayName' | 'avatarUrl'>
  spotId?: string
  spot?: Pick<Spot, 'id' | 'name' | 'waterBodyName'>

  startedAt: string
  endedAt?: string
  durationMinutes?: number

  weatherSnapshot?: WeatherSnapshot
  waterConditions?: {
    temperature?: number
    clarity?: WaterClarity
    level?: 'low' | 'normal' | 'high' | 'flood'
  }
  gearSetup?: GearSetup

  totalCatches: number
  totalWeightGrams: number
  personalBestThisSession: boolean

  notes?: string
  photos: string[]
  highlightVideoUrl?: string

  visibility: VisibilityLevel
  catches?: CatchEntry[]

  createdAt: string
}

// ── Spot ─────────────────────────────────────────────────────

export interface Spot {
  id: string
  name: string
  description?: string
  creatorId?: string
  creator?: Pick<User, 'id' | 'username' | 'displayName' | 'avatarUrl'>

  location: GeoPoint
  waterBodyName?: string
  waterType: WaterType

  speciesPresent: string[]
  depthMin?: number
  depthMax?: number

  visibility: SpotVisibility
  fuzzyRadiusMeters: number

  catchCount: number
  avgBiteScore?: number
  topSpecies?: { species: string; count: number }[]

  isVerified: boolean
  verificationCount: number

  photos: string[]
  tags: string[]
  accessRestrictions?: string

  forecast?: BiteForecast
  distanceKm?: number

  createdAt: string
  updatedAt: string
}

// ── Bite Forecast ─────────────────────────────────────────────

export interface BiteForecast {
  overallScore: number        // 0-100
  confidence: number          // 0-1
  bySpecies: Record<string, number>
  bestWindows: ForecastWindow[]
  explanation: string
  weatherSummary: string
  moonPhase: string
  pressure: 'rising' | 'stable' | 'falling'
  forecastDate: string
  hourly?: HourlyForecast[]
}

export interface ForecastWindow {
  startTime: string
  endTime: string
  score: number
  reason: string
}

export interface HourlyForecast {
  hour: number
  score: number
  condition: string
}

// ── Tournament ────────────────────────────────────────────────

export interface Tournament {
  id: string
  name: string
  description?: string
  organizerId: string
  organizer?: Pick<User, 'id' | 'username' | 'displayName' | 'avatarUrl'>
  clubId?: string

  format: TournamentFormat
  scoringMethod: ScoringMethod
  speciesFilter?: string[]
  locationBoundary?: GeoPolygon
  locationName?: string

  startsAt: string
  endsAt: string
  registrationDeadline?: string

  maxParticipants?: number
  entryFeeCoins: number
  prizePool: TournamentPrize[]

  isVerified: boolean
  sponsorBrand?: string
  bannerUrl?: string

  participantCount: number
  status: TournamentStatus
  userRegistered?: boolean
  userRank?: number

  createdAt: string
}

export interface TournamentPrize {
  rank: number
  label: string
  coins?: number
  cashAmount?: number
  currency?: string
  description?: string
}

export interface TournamentEntry {
  rank: number
  userId: string
  user: Pick<User, 'id' | 'username' | 'displayName' | 'avatarUrl'>
  score: number             // total weight / largest / count
  catchCount: number
  bestCatch?: Pick<CatchEntry, 'id' | 'speciesName' | 'weightGrams' | 'photoUrls'>
  verifiedAt?: string
}

// ── Club ─────────────────────────────────────────────────────

export interface Club {
  id: string
  name: string
  description?: string
  avatarUrl?: string
  bannerUrl?: string
  ownerId: string
  owner?: Pick<User, 'id' | 'username' | 'displayName'>

  region?: string
  country?: string
  specialization?: string[]   // species, technique, etc.

  isPrivate: boolean
  requiresApproval: boolean
  memberCount: number

  userRole?: ClubRole
  userMemberSince?: string

  stats?: {
    totalCatches: number
    totalWeight: number
    activeTournaments: number
    spotsShared: number
  }

  createdAt: string
}

// ── Marketplace ───────────────────────────────────────────────

export interface MarketplaceListing {
  id: string
  sellerId: string
  seller: Pick<User, 'id' | 'username' | 'displayName' | 'avatarUrl'>

  title: string
  description: string
  category: ListingCategory
  condition: ListingCondition

  price: number
  currency: string
  isNegotiable: boolean

  photos: string[]
  location?: string
  shipsWorldwide: boolean
  shippingCost?: number

  // Gear passport
  catchesWithThisGear?: number
  speciesCaughtWith?: string[]
  gearHistory?: string

  isActive: boolean
  viewCount: number
  favoriteCount: number

  createdAt: string
}

// ── AI Types ──────────────────────────────────────────────────

export interface FishIdentificationResult {
  species: string
  scientificName?: string
  confidence: number             // 0-1
  alternatives: AlternativeSpecies[]
  estimatedWeightGrams?: number
  estimatedLengthMm?: number
  trophyPotential: 'none' | 'good' | 'great' | 'record'
  worldRecordKg?: number
  description?: string
  facts?: string[]
  recommendation?: 'keep' | 'release' | 'check_regulations'
  qualityScore?: number          // 0-10, for tournament use
}

export interface AlternativeSpecies {
  species: string
  confidence: number
}

export interface AIAssistantMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  sources?: string[]
  actions?: AIAction[]
}

export interface AIAction {
  type: 'show_spots' | 'show_gear' | 'show_forecast' | 'open_marketplace'
  label: string
  payload: Record<string, unknown>
}

export interface GearRecommendation {
  category: string
  name: string
  brand?: string
  reason: string
  priceRange?: string
  marketplaceListingId?: string
  affiliateUrl?: string
  matchScore: number
}

export interface SpotRecommendation {
  spot: Spot
  score: number
  reason: string
  forecastScore: number
  distanceKm: number
  targetSpecies: string[]
  recommendedGear: string[]
}

// ── Notifications ─────────────────────────────────────────────

export interface AppNotification {
  id: string
  userId: string
  type: NotificationType
  title: string
  body: string
  data?: Record<string, unknown>
  isRead: boolean
  createdAt: string
}

export type NotificationType =
  | 'catch_reaction'
  | 'catch_comment'
  | 'new_follower'
  | 'tournament_start'
  | 'tournament_result'
  | 'tournament_invite'
  | 'club_invite'
  | 'club_message'
  | 'bite_forecast_alert'
  | 'spot_activity_nearby'
  | 'marketplace_offer'
  | 'badge_earned'
  | 'level_up'
  | 'streak_reminder'
  | 'friend_activity'

// ── Feed ─────────────────────────────────────────────────────

export type FeedItemType = 'catch' | 'session' | 'tournament' | 'spot' | 'club' | 'forecast'

export interface FeedItem {
  id: string
  type: FeedItemType
  catch?: CatchEntry
  session?: FishingSession
  tournament?: Tournament
  spot?: Spot
  forecastAlert?: {
    spot: Spot
    forecast: BiteForecast
    message: string
  }
  isSponsoredContent?: boolean
  createdAt: string
}

// ── API Response types ────────────────────────────────────────

export interface ApiResponse<T> {
  data: T
  message?: string
}

export interface PaginatedResponse<T> {
  data: T[]
  meta: {
    total: number
    page: number
    limit: number
    hasNextPage: boolean
  }
}

export interface ApiError {
  statusCode: number
  error: string
  message: string
}
