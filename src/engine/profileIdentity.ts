import { BadgeDefinition, UserProgress } from '../types/learning';
import { sanitizeNickname } from './multiplayerEngine';
import { computeLevelFromXp, LEVEL_THRESHOLDS } from './progressEngine';

export interface ProfileTitleOption {
  id: string;
  label: string;
  source: 'rank' | 'badge';
  subtitle: string;
}

export function sanitizeProfileBio(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, 120);
}

export function sanitizePlayerNickname(raw: string): string {
  return sanitizeNickname(raw);
}

export function getAvailableProfileTitles(
  progress: UserProgress,
  badges: BadgeDefinition[]
): ProfileTitleOption[] {
  const currentLevel = computeLevelFromXp(progress.xp);
  const options: ProfileTitleOption[] = [];
  const seenLabels = new Set<string>();

  for (const tier of LEVEL_THRESHOLDS) {
    if (tier.level <= currentLevel.level && !seenLabels.has(tier.title)) {
      seenLabels.add(tier.title);
      options.push({
        id: `rank-${tier.level}`,
        label: tier.title,
        source: 'rank',
        subtitle: `Rank ${tier.level} (${tier.minXp}+ XP)`,
      });
    }
  }

  const unlockedSet = new Set(progress.unlockedBadgeIds ?? []);
  for (const badge of badges) {
    if (unlockedSet.has(badge.id) && !seenLabels.has(badge.title)) {
      seenLabels.add(badge.title);
      options.push({
        id: `badge-${badge.id}`,
        label: badge.title,
        source: 'badge',
        subtitle: `Badge · ${badge.description}`,
      });
    }
  }

  return options;
}

export function resolveActiveProfileTitle(
  progress: UserProgress,
  badges: BadgeDefinition[]
): string {
  const options = getAvailableProfileTitles(progress, badges);
  const requested = progress.profileTitle?.trim();
  if (requested && options.some((opt) => opt.label === requested)) {
    return requested;
  }
  return computeLevelFromXp(progress.xp).title;
}
