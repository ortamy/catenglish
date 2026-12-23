export interface DailyComebackReward {
  dayIndex: number;
  coins: number;
  xp: number;
  claimed: boolean;
}

export function getComebackRewardsForStreak(streakDays: number): DailyComebackReward[] {
  return [
    { dayIndex: 1, coins: 15, xp: 20, claimed: streakDays >= 1 },
    { dayIndex: 2, coins: 25, xp: 35, claimed: streakDays >= 2 },
    { dayIndex: 3, coins: 40, xp: 50, claimed: streakDays >= 3 },
    { dayIndex: 4, coins: 60, xp: 75, claimed: streakDays >= 4 },
    { dayIndex: 5, coins: 100, xp: 120, claimed: streakDays >= 5 },
  ];
}

export function canClaimDailyComeback(
  lastClaimedIso: string | undefined,
  nowIso: string
): boolean {
  if (!lastClaimedIso) return true;
  const lastDate = lastClaimedIso.slice(0, 10);
  const nowDate = nowIso.slice(0, 10);
  return lastDate !== nowDate;
}
