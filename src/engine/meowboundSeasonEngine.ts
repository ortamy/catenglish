/**
 * Pure 14-day cosmetic-only season tracker (P2).
 * Zero pay-to-win, zero lesson gates, deterministic UTC 14-day cycle.
 */

export const SEASON_CYCLE_DAYS = 14;
const SEASON_EPOCH_MS = Date.UTC(2026, 0, 1);

export interface MeowboundSeasonMilestone {
  tier: number;
  requiredXp: number;
  rewardLabel: string;
  rewardKind: 'cosmetic-frame' | 'purrstone' | 'star-shards' | 'cosmetic-title';
  amount: number;
}

export const MEOWBOUND_SEASON_MILESTONES: readonly MeowboundSeasonMilestone[] = [
  { tier: 1, requiredXp: 25, rewardLabel: 'Sprout Frame', rewardKind: 'cosmetic-frame', amount: 1 },
  { tier: 2, requiredXp: 60, rewardLabel: '20 Purrstone', rewardKind: 'purrstone', amount: 20 },
  { tier: 3, requiredXp: 110, rewardLabel: '12 Star Shards', rewardKind: 'star-shards', amount: 12 },
  { tier: 4, requiredXp: 180, rewardLabel: 'Prism Board Border', rewardKind: 'cosmetic-frame', amount: 1 },
  { tier: 5, requiredXp: 260, rewardLabel: 'Word Gardener Title', rewardKind: 'cosmetic-title', amount: 1 },
] as const;

export function resolveCurrentSeasonWindow(nowMs: number = Date.now()): {
  seasonNumber: number;
  dayInSeason: number;
  daysRemaining: number;
} {
  const daysSinceEpoch = Math.max(0, Math.floor((nowMs - SEASON_EPOCH_MS) / 86_400_000));
  const seasonNumber = Math.floor(daysSinceEpoch / SEASON_CYCLE_DAYS) + 1;
  const dayInSeason = (daysSinceEpoch % SEASON_CYCLE_DAYS) + 1;
  const daysRemaining = SEASON_CYCLE_DAYS - dayInSeason + 1;
  return { seasonNumber, dayInSeason, daysRemaining };
}

export function getClaimableSeasonTiers(
  seasonXp: number,
  claimedTiers: readonly number[]
): number[] {
  const claimedSet = new Set(claimedTiers);
  return MEOWBOUND_SEASON_MILESTONES.filter(
    (m) => seasonXp >= m.requiredXp && !claimedSet.has(m.tier)
  ).map((m) => m.tier);
}
