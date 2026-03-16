import { prisma } from '@castly/db'

const LEVEL_THRESHOLDS = [0, 100, 300, 700, 1500, 3000, 6000, 12000, 25000, 50000, 100000]

export async function awardXP(
  userId: string,
  amount: number,
  reason: string,
  entityId?: string,
): Promise<{ newXP: number; leveledUp: boolean; newLevel: number }> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { xpTotal: true, experienceLevel: true },
  })

  if (!user) throw new Error('User not found')

  const oldXP = user.xpTotal
  const newXP = oldXP + amount
  const oldLevel = user.experienceLevel
  const newLevel = calculateLevel(newXP)
  const leveledUp = newLevel > oldLevel

  // Atomic update
  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: {
        xpTotal: newXP,
        experienceLevel: newLevel,
        castlyCoins: leveledUp ? { increment: newLevel * 10 } : undefined,
      },
    }),
    prisma.xPTransaction.create({
      data: { userId, amount, reason, entityId },
    }),
  ])

  if (leveledUp) {
    await createNotification(userId, 'level_up', {
      title: '🎉 Level Up!',
      body: `You reached Level ${newLevel}! Keep fishing!`,
      data: { newLevel, coinsEarned: newLevel * 10 },
    })
  }

  // Check badges after XP award
  await checkAndAwardBadges(userId).catch(console.error)

  return { newXP, leveledUp, newLevel }
}

export async function awardCoins(userId: string, amount: number, reason: string): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: { castlyCoins: { increment: amount } },
  })
}

function calculateLevel(xp: number): number {
  for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
    if (xp >= LEVEL_THRESHOLDS[i]!) return i + 1
  }
  return 1
}

async function checkAndAwardBadges(userId: string): Promise<void> {
  const [catchCount, uniqueSpecies, sessions] = await Promise.all([
    prisma.catch.count({ where: { userId } }),
    prisma.catch.findMany({ where: { userId }, distinct: ['speciesName'] }),
    prisma.fishingSession.count({ where: { userId } }),
  ])

  const badgesToCheck = [
    { id: 'first_catch', condition: catchCount >= 1 },
    { id: 'species_collector', condition: uniqueSpecies.length >= 10 },
  ]

  for (const { id, condition } of badgesToCheck) {
    if (!condition) continue

    const existing = await prisma.userBadge.findUnique({
      where: { userId_badgeId: { userId, badgeId: id } },
    })
    if (existing) continue

    const badge = await prisma.badge.findUnique({ where: { id } })
    if (!badge) continue

    await prisma.$transaction([
      prisma.userBadge.create({ data: { userId, badgeId: id } }),
      prisma.xPTransaction.create({
        data: { userId, amount: badge.xpReward, reason: `badge_earned:${id}` },
      }),
      prisma.user.update({
        where: { id: userId },
        data: { xpTotal: { increment: badge.xpReward } },
      }),
    ])

    await createNotification(userId, 'badge_earned', {
      title: `${badge.icon} Badge Earned!`,
      body: `You earned "${badge.name}" — ${badge.description}`,
      data: { badgeId: id, xpEarned: badge.xpReward },
    })
  }
}

export async function createNotification(
  userId: string,
  type: string,
  { title, body, data }: { title: string; body: string; data?: Record<string, unknown> },
): Promise<void> {
  await prisma.notification.create({
    data: { userId, type: type as any, title, body, data },
  }).catch(console.error)
}
