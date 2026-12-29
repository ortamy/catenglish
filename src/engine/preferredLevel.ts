import type { CefrLevel, PreferredCefrChoice } from '../types/learning.ts';

export const ONBOARDING_CEFR_LEVELS = ['A1','A2','B1','B2','C1','C2'] as const satisfies readonly CefrLevel[];

/** Keep older B1+ preferences readable without claiming they represent B2/C1/C2. */
export function sanitizePreferredLevel(value: unknown): PreferredCefrChoice | undefined {
  return value === 'B1+' || ONBOARDING_CEFR_LEVELS.some(level => value === level)
    ? value as PreferredCefrChoice : undefined;
}
export function exactPreferredLevel(value: unknown): CefrLevel {
  const level = sanitizePreferredLevel(value);
  return level === 'B1+' ? 'B1' : level ?? 'A1';
}
export function preferredLevelIndex(value: unknown): number {
  return ONBOARDING_CEFR_LEVELS.indexOf(exactPreferredLevel(value));
}
export function isAdvancedPreference(value: unknown): boolean {
  return preferredLevelIndex(value) >= 2;
}
