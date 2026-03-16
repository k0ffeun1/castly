import axios from 'axios'
import { prisma } from '@castly/db'
import { config } from '../config'

interface WeatherData {
  temp: number
  humidity: number
  pressure: number
  windSpeed: number
  cloudCover: number
  condition: string
  precipMm: number
}

interface SolunarData {
  moonPhase: number
  moonPhaseName: string
  solunarScore: number
  majorPeriods: { start: string; end: string }[]
  minorPeriods: { start: string; end: string }[]
}

export async function getBiteForecast(
  lat: number,
  lng: number,
  date: string,
  spotId?: string,
): Promise<object> {
  // Check cache first
  if (spotId) {
    const cached = await prisma.biteForecastCache.findUnique({
      where: {
        spotId_forecastDate_forecastHour: {
          spotId,
          forecastDate: new Date(date),
          forecastHour: null as any,
        },
      },
    })

    if (cached && isRecentEnough(cached.computedAt)) {
      return {
        overallScore: cached.overallScore,
        confidence: cached.confidence,
        bySpecies: cached.bySpecies,
        bestWindows: cached.bestWindows,
        explanation: cached.explanation,
        hourly: cached.hourly,
        forecastDate: date,
        cachedAt: cached.computedAt,
      }
    }
  }

  // Fetch real weather
  const [weather, solunar] = await Promise.all([
    fetchWeather(lat, lng, date),
    calculateSolunar(date, lat),
  ])

  // Compute forecast score using our model
  const forecast = computeForecastScore(weather, solunar, date)

  // Cache result
  if (spotId) {
    await prisma.biteForecastCache.upsert({
      where: {
        spotId_forecastDate_forecastHour: {
          spotId,
          forecastDate: new Date(date),
          forecastHour: null as any,
        },
      },
      create: {
        spotId,
        forecastDate: new Date(date),
        overallScore: forecast.overallScore,
        confidence: forecast.confidence,
        bySpecies: forecast.bySpecies as any,
        bestWindows: forecast.bestWindows as any,
        explanation: forecast.explanation,
        hourly: forecast.hourly as any,
        weatherInput: weather as any,
        modelVersion: '1.0.0',
      },
      update: {
        overallScore: forecast.overallScore,
        confidence: forecast.confidence,
        bySpecies: forecast.bySpecies as any,
        bestWindows: forecast.bestWindows as any,
        explanation: forecast.explanation,
        hourly: forecast.hourly as any,
        computedAt: new Date(),
      },
    }).catch(console.error)
  }

  return { ...forecast, forecastDate: date }
}

async function fetchWeather(lat: number, lng: number, date: string): Promise<WeatherData> {
  if (!config.weather.tomorrowKey) {
    // Return mock data for development
    return {
      temp: 12 + Math.random() * 10,
      humidity: 60 + Math.random() * 30,
      pressure: 1000 + Math.random() * 30,
      windSpeed: Math.random() * 8,
      cloudCover: Math.random() * 80,
      condition: 'partly_cloudy',
      precipMm: Math.random() * 3,
    }
  }

  try {
    const { data } = await axios.get('https://api.tomorrow.io/v4/weather/forecast', {
      params: {
        location: `${lat},${lng}`,
        apikey: config.weather.tomorrowKey,
        timesteps: ['1h', '1d'],
        fields: ['temperature', 'humidity', 'pressureSurfaceLevel', 'windSpeed', 'cloudCover', 'precipitationIntensity'],
        startTime: date,
        endTime: date,
      },
    })

    const day = data.timelines.daily[0]?.values
    return {
      temp: day?.temperature ?? 15,
      humidity: day?.humidity ?? 70,
      pressure: day?.pressureSurfaceLevel ?? 1013,
      windSpeed: day?.windSpeed ?? 3,
      cloudCover: day?.cloudCover ?? 50,
      condition: day?.weatherCode?.toString() ?? 'unknown',
      precipMm: day?.precipitationIntensity ?? 0,
    }
  } catch {
    return { temp: 15, humidity: 70, pressure: 1013, windSpeed: 3, cloudCover: 50, condition: 'unknown', precipMm: 0 }
  }
}

function calculateSolunar(date: string, lat: number): SolunarData {
  const d = new Date(date)
  const dayOfYear = Math.floor((d.getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / 86400000)

  // Simplified moon phase calculation (0 = new moon, 0.5 = full moon)
  const moonAge = ((dayOfYear % 29.5) / 29.5)
  const moonPhase = Math.sin(moonAge * 2 * Math.PI) * 0.5 + 0.5

  const solunarScore = Math.round(
    (moonPhase > 0.4 && moonPhase < 0.6 ? 80 : 50) +
    (Math.abs(moonPhase - 0) < 0.05 || Math.abs(moonPhase - 1) < 0.05 ? 30 : 0),
  )

  const moonPhaseName = moonPhase < 0.1 ? 'New Moon'
    : moonPhase < 0.4 ? 'Waxing Crescent'
    : moonPhase < 0.6 ? 'Full Moon'
    : moonPhase < 0.9 ? 'Waning Gibbous'
    : 'New Moon'

  return {
    moonPhase,
    moonPhaseName,
    solunarScore: Math.min(100, solunarScore),
    majorPeriods: [
      { start: '06:00', end: '08:00' },
      { start: '18:30', end: '20:30' },
    ],
    minorPeriods: [
      { start: '12:00', end: '13:00' },
      { start: '00:00', end: '01:00' },
    ],
  }
}

function computeForecastScore(weather: WeatherData, solunar: SolunarData, date: string): {
  overallScore: number
  confidence: number
  bySpecies: Record<string, number>
  bestWindows: object[]
  explanation: string
  hourly: object[]
  pressure: string
} {
  let score = 50

  // Pressure bonus (1005–1015 hPa ideal)
  const pressureDiff = Math.abs(weather.pressure - 1010)
  score -= Math.min(20, pressureDiff / 2)

  // Temperature bonus
  if (weather.temp >= 8 && weather.temp <= 22) score += 10
  else if (weather.temp < 2 || weather.temp > 30) score -= 15

  // Wind bonus (2–5 m/s ideal)
  if (weather.windSpeed >= 2 && weather.windSpeed <= 5) score += 8
  else if (weather.windSpeed > 10) score -= 12

  // Cloud cover bonus (overcast = good for fishing)
  if (weather.cloudCover >= 60) score += 10
  else if (weather.cloudCover < 20) score -= 5

  // Solunar bonus
  score += solunar.solunarScore * 0.2

  // Rain penalty
  if (weather.precipMm > 5) score -= 10

  const overallScore = Math.round(Math.max(0, Math.min(100, score)))

  const bySpecies: Record<string, number> = {
    Pike: Math.min(100, overallScore + (weather.cloudCover > 60 ? 10 : -5)),
    Perch: Math.min(100, overallScore + 5),
    Carp: Math.max(0, overallScore - (weather.temp < 15 ? 15 : 0)),
    Zander: Math.min(100, overallScore + (weather.cloudCover > 50 ? 8 : 0)),
    Catfish: Math.max(0, overallScore + (weather.temp > 20 ? 15 : -10)),
    Trout: Math.min(100, overallScore + (weather.temp < 18 ? 10 : -5)),
  }

  const bestWindows = [
    {
      startTime: '05:30',
      endTime: '08:00',
      score: Math.min(100, overallScore + 15),
      reason: 'Dawn feeding peak + solunar major period',
    },
    {
      startTime: '17:30',
      endTime: '20:00',
      score: Math.min(100, overallScore + 12),
      reason: 'Evening feeding + second solunar major',
    },
  ]

  const pressureStr = weather.pressure > 1015 ? 'falling'
    : weather.pressure < 1005 ? 'rising'
    : 'stable'

  const explanation = [
    overallScore >= 70 ? '🔥 Great conditions for fishing today!' : overallScore >= 50 ? '🎣 Fair conditions, some fish active' : '😕 Tough day — fish may be sluggish',
    weather.pressure < 1010 ? 'Pressure dropping — predators often active before fronts.' : '',
    solunar.moonPhaseName === 'Full Moon' ? 'Full moon boosts night feeding significantly.' : '',
    weather.cloudCover > 70 ? 'Overcast sky reduces fish wariness.' : '',
    `Best windows: ${bestWindows.map(w => `${w.startTime}–${w.endTime}`).join(', ')}.`,
  ].filter(Boolean).join(' ')

  const hourly = Array.from({ length: 24 }, (_, h) => ({
    hour: h,
    score: Math.round(Math.max(0, Math.min(100,
      overallScore +
      (h >= 5 && h <= 8 ? 20 : 0) +
      (h >= 17 && h <= 20 ? 15 : 0) +
      (h >= 11 && h <= 13 ? 5 : 0) +
      (h >= 0 && h <= 4 ? -10 : 0) +
      (h >= 22 ? -5 : 0),
    ))),
    condition: h >= 5 && h <= 8 ? 'dawn peak' : h >= 17 && h <= 20 ? 'evening peak' : 'normal',
  }))

  return {
    overallScore,
    confidence: 0.75,
    bySpecies,
    bestWindows,
    explanation,
    hourly,
    pressure: pressureStr,
  }
}

function isRecentEnough(computedAt: Date): boolean {
  const ageHours = (Date.now() - computedAt.getTime()) / 3600000
  return ageHours < 3
}
