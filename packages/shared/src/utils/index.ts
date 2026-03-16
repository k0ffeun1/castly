// ============================================================
// CASTLY — Shared Utilities
// ============================================================

// ── Distance ─────────────────────────────────────────────────

/**
 * Haversine formula: distance between two geo points in km
 */
export function distanceKm(
  lat1: number, lng1: number,
  lat2: number, lng2: number,
): number {
  const R = 6371
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function toRad(deg: number): number {
  return deg * (Math.PI / 180)
}

/**
 * Fuzzy location: shift point by random offset within radius (meters)
 */
export function fuzzyLocation(
  lat: number, lng: number, radiusMeters: number,
): { lat: number; lng: number } {
  if (radiusMeters === 0) return { lat, lng }
  const r = radiusMeters / 111320
  const u = Math.random()
  const v = Math.random()
  const w = r * Math.sqrt(u)
  const t = 2 * Math.PI * v
  return {
    lat: lat + w * Math.cos(t),
    lng: lng + w * Math.sin(t) / Math.cos(toRad(lat)),
  }
}

// ── Weight / Length Formatting ────────────────────────────────

export function formatWeight(grams: number): string {
  if (grams >= 1000) return `${(grams / 1000).toFixed(2)} kg`
  return `${grams} g`
}

export function formatLength(mm: number): string {
  if (mm >= 100) return `${(mm / 10).toFixed(1)} cm`
  return `${mm} mm`
}

// ── XP / Levels ───────────────────────────────────────────────

const LEVEL_THRESHOLDS = [0, 100, 300, 700, 1500, 3000, 6000, 12000, 25000, 50000, 100000]

const LEVEL_NAMES = [
  'Beginner', 'Angler', 'Experienced', 'Expert',
  'Skilled', 'Master', 'Elite', 'Pro', 'Legend', 'Hall of Fame',
]

export function getLevel(xp: number): number {
  for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
    if (xp >= LEVEL_THRESHOLDS[i]) return i + 1
  }
  return 1
}

export function getLevelName(xp: number): string {
  return LEVEL_NAMES[getLevel(xp) - 1] ?? 'Hall of Fame'
}

export function getXpToNextLevel(xp: number): { current: number; required: number; percent: number } {
  const level = getLevel(xp)
  const currentThreshold = LEVEL_THRESHOLDS[level - 1] ?? 0
  const nextThreshold = LEVEL_THRESHOLDS[level] ?? LEVEL_THRESHOLDS[LEVEL_THRESHOLDS.length - 1]
  const current = xp - currentThreshold
  const required = nextThreshold - currentThreshold
  return { current, required, percent: Math.round((current / required) * 100) }
}

// ── Date / Time ───────────────────────────────────────────────

export function timeAgo(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date
  const seconds = Math.floor((Date.now() - d.getTime()) / 1000)

  if (seconds < 60) return 'just now'
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`
  return d.toLocaleDateString()
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m > 0 ? `${h}h ${m}m` : `${h}h`
}

// ── Bite Score ─────────────────────────────────────────────────

export function biteScoreLabel(score: number): string {
  if (score >= 85) return 'Excellent'
  if (score >= 70) return 'Good'
  if (score >= 55) return 'Fair'
  if (score >= 40) return 'Slow'
  return 'Poor'
}

export function biteScoreColor(score: number): string {
  if (score >= 85) return '#10b981'  // green
  if (score >= 70) return '#f59e0b'  // amber
  if (score >= 55) return '#f97316'  // orange
  if (score >= 40) return '#ef4444'  // red
  return '#6b7280'                   // gray
}

// ── Species ───────────────────────────────────────────────────

export const COMMON_SPECIES = [
  'Pike', 'Perch', 'Carp', 'Catfish', 'Bream',
  'Roach', 'Tench', 'Zander', 'Trout', 'Salmon',
  'Bass', 'Walleye', 'Cod', 'Halibut', 'Tuna',
  'Bass (Largemouth)', 'Bass (Smallmouth)', 'Crappie',
  'Catfish (Channel)', 'Catfish (Blue)', 'Muskie',
  'Sturgeon', 'Eel', 'Burbot', 'Ide', 'Chub',
]

// ── Slugify ────────────────────────────────────────────────────

export function slugify(text: string): string {
  return text.toLowerCase().replace(/[^\w\s-]/g, '').replace(/[\s_-]+/g, '-').replace(/^-+|-+$/g, '')
}

// ── Random ID ─────────────────────────────────────────────────

export function generateId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

// ── Privacy helpers ───────────────────────────────────────────

export const PRIVACY_LABELS: Record<number, string> = {
  0: 'Only me',
  1: 'Friends (±500m)',
  2: 'Club (±2km)',
  3: 'Public (area only)',
}

export const PRIVACY_RADIUS_METERS: Record<number, number> = {
  0: 0,
  1: 500,
  2: 2000,
  3: 5000,
}
