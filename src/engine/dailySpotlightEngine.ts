import type { AgeTrack } from '../types/learning.ts';

export type SpotlightGameModeId =
  | 'town'
  | 'talk'
  | 'multiplayer'
  | 'lab'
  | 'detective'
  | 'alphabet'
  | 'cinema'
  | 'gambit'
  | 'meowthon';

export const DAILY_SPOTLIGHT_XP = 20;
export const DAILY_SPOTLIGHT_COINS = 15;

export const STANDARD_SPOTLIGHT_ROTATION: readonly SpotlightGameModeId[] = [
  'gambit',
  'detective',
  'lab',
  'cinema',
  'meowthon',
  'talk',
  'town',
  'multiplayer',
  'alphabet',
];

export const KIDS_SPOTLIGHT_ROTATION: readonly SpotlightGameModeId[] = [
  'alphabet',
  'town',
  'cinema',
  'lab',
  'talk',
  'detective',
];

export function getDailySpotlightClaimId(todayIso: string): string {
  const cleanIso = typeof todayIso === 'string' && todayIso.trim().length > 0 ? todayIso.trim() : '2026-01-01';
  return `daily-game:${cleanIso}`;
}

export function resolveDailySpotlightModeId(
  todayIso: string,
  track: AgeTrack = 'teens'
): SpotlightGameModeId {
  const pool = track === 'kids' ? KIDS_SPOTLIGHT_ROTATION : STANDARD_SPOTLIGHT_ROTATION;
  const digits = todayIso.replace(/[^0-9]/g, '');
  let seed = 0;
  for (let i = 0; i < digits.length; i++) {
    seed = (seed * 31 + digits.charCodeAt(i)) >>> 0;
  }
  const dayNum = Number.parseInt(digits.slice(-4) || '0', 10);
  const idx = (seed + (Number.isFinite(dayNum) ? dayNum : 0)) % pool.length;
  return pool[idx] ?? pool[0];
}

export function isDailyGameSpotlightClaimed(
  claimedRewardIds: readonly string[] | undefined,
  todayIso: string
): boolean {
  const claimId = getDailySpotlightClaimId(todayIso);
  return Array.isArray(claimedRewardIds) && claimedRewardIds.includes(claimId);
}
