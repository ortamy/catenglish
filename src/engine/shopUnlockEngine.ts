import { CURRICULUM_LESSON_SUMMARIES } from '../data/curriculumIndex.ts';
import type {
  CatItemSource,
  ShopAvailabilityStatus,
  ShopUnlockCondition,
  UserProgress,
} from '../types/learning.ts';

export interface ShopUnlockEvaluation {
  unlocked: boolean;
  progressCurrent: number;
  progressTarget: number;
}

const CEFR_LESSON_IDS: Record<'A1' | 'A2' | 'B1', string[]> = {
  A1: CURRICULUM_LESSON_SUMMARIES.filter((l) => l.estimatedLevel === 'A1').map((l) => l.id),
  A2: CURRICULUM_LESSON_SUMMARIES.filter((l) => l.estimatedLevel === 'A2').map((l) => l.id),
  B1: CURRICULUM_LESSON_SUMMARIES.filter((l) => l.estimatedLevel === 'B1').map((l) => l.id),
};

export function evaluateShopUnlock(
  progress: Pick<UserProgress, 'lessonRecords' | 'streakDays' | 'xp' | 'meowlandProgress'>,
  condition: ShopUnlockCondition | undefined,
  isAlreadyOwned = false
): ShopUnlockEvaluation {
  if (isAlreadyOwned) {
    return { unlocked: true, progressCurrent: 1, progressTarget: 1 };
  }
  if (!condition) {
    return { unlocked: true, progressCurrent: 1, progressTarget: 1 };
  }

  const records = progress.lessonRecords ?? {};

  switch (condition.kind) {
    case 'cefr-level': {
      const ids = CEFR_LESSON_IDS[condition.level] ?? [];
      const completed = ids.filter((id) => Boolean(records[id])).length;
      const total = Math.max(1, ids.length);
      return {
        unlocked: ids.length > 0 && completed >= ids.length,
        progressCurrent: completed,
        progressTarget: total,
      };
    }
    case 'lessons-completed': {
      const completed = Object.keys(records).length;
      const target = Math.max(1, condition.count);
      return {
        unlocked: completed >= target,
        progressCurrent: Math.min(completed, target),
        progressTarget: target,
      };
    }
    case 'streak-days': {
      const streak = Math.max(0, progress.streakDays ?? 0);
      const target = Math.max(1, condition.days);
      return {
        unlocked: streak >= target,
        progressCurrent: Math.min(streak, target),
        progressTarget: target,
      };
    }
    case 'xp-total': {
      const xp = Math.max(0, progress.xp ?? 0);
      const target = Math.max(1, condition.minXp);
      return {
        unlocked: xp >= target,
        progressCurrent: Math.min(xp, target),
        progressTarget: target,
      };
    }
    case 'quest-completed': {
      const completedCityQuests = progress.meowlandProgress?.cityQuests?.completedQuestIds ?? [];
      const completedDistrictQuests = progress.meowlandProgress?.completedCityQuestIds ?? [];
      const done =
        completedCityQuests.includes(condition.questId) ||
        completedDistrictQuests.includes(condition.questId);
      return {
        unlocked: done,
        progressCurrent: done ? 1 : 0,
        progressTarget: 1,
      };
    }
    case 'chest-drop': {
      return {
        unlocked: false,
        progressCurrent: 0,
        progressTarget: 1,
      };
    }
  }
}

export interface ShopItemAvailabilityResolution {
  status: ShopAvailabilityStatus;
  unlockEval: ShopUnlockEvaluation;
  canBuyWithCoins: boolean;
  canAfford: boolean;
}

export function resolveShopAvailabilityStatus(params: {
  progress: Pick<UserProgress, 'coins' | 'lessonRecords' | 'streakDays' | 'xp' | 'meowlandProgress'>;
  isOwned: boolean;
  source: CatItemSource;
  price: number;
  unlockCondition?: ShopUnlockCondition;
}): ShopItemAvailabilityResolution {
  const { progress, isOwned, source, price, unlockCondition } = params;
  const unlockEval = evaluateShopUnlock(progress, unlockCondition, isOwned);
  const canBuyWithCoins = source === 'shop' && price > 0;
  const coins = progress.coins ?? 0;
  const canAfford = !isOwned && canBuyWithCoins && coins >= price;

  if (isOwned) {
    return {
      status: 'owned',
      unlockEval,
      canBuyWithCoins,
      canAfford: false,
    };
  }

  if (source === 'chest' || unlockCondition?.kind === 'chest-drop') {
    return {
      status: 'chest-only',
      unlockEval,
      canBuyWithCoins: false,
      canAfford: false,
    };
  }

  if ((source === 'milestone' || source === 'quest') && !unlockEval.unlocked) {
    return {
      status: 'locked-quest',
      unlockEval,
      canBuyWithCoins: false,
      canAfford: false,
    };
  }

  return {
    status: 'unlocked',
    unlockEval,
    canBuyWithCoins,
    canAfford,
  };
}

export function claimUnlockedRewardIdempotent(
  existingClaims: readonly string[] | undefined,
  claimKey: string
): { nextClaimedRewardIds: string[]; newlyClaimed: boolean } {
  const list = Array.isArray(existingClaims) ? existingClaims.filter(Boolean) : [];
  if (list.includes(claimKey)) {
    return { nextClaimedRewardIds: list.slice(-300), newlyClaimed: false };
  }
  return {
    nextClaimedRewardIds: [...list, claimKey].slice(-300),
    newlyClaimed: true,
  };
}

export function formatShopUnlockHint(
  condition: ShopUnlockCondition | undefined,
  evalRes: ShopUnlockEvaluation,
  locale: 'en' | 'ru' | 'es' = 'en'
): string {
  if (!condition) return '';
  switch (condition.kind) {
    case 'cefr-level':
      if (locale === 'ru') return `${condition.level} (${evalRes.progressCurrent}/${evalRes.progressTarget})`;
      if (locale === 'es') return `${condition.level} (${evalRes.progressCurrent}/${evalRes.progressTarget})`;
      return `${condition.level} (${evalRes.progressCurrent}/${evalRes.progressTarget})`;
    case 'lessons-completed':
      if (locale === 'ru') return `Уроки ${evalRes.progressCurrent}/${evalRes.progressTarget}`;
      if (locale === 'es') return `Lecc. ${evalRes.progressCurrent}/${evalRes.progressTarget}`;
      return `Lessons ${evalRes.progressCurrent}/${evalRes.progressTarget}`;
    case 'streak-days':
      if (locale === 'ru') return `Серия ${evalRes.progressCurrent}/${evalRes.progressTarget}д`;
      if (locale === 'es') return `Racha ${evalRes.progressCurrent}/${evalRes.progressTarget}d`;
      return `Streak ${evalRes.progressCurrent}/${evalRes.progressTarget}d`;
    case 'xp-total':
      return `XP ${evalRes.progressCurrent}/${evalRes.progressTarget}`;
    case 'quest-completed':
      if (locale === 'ru') return condition.label ? `Квест · ${condition.label}` : 'Квест города';
      if (locale === 'es') return condition.label ? `Misión · ${condition.label}` : 'Misión';
      return condition.label ? `Quest · ${condition.label}` : 'City Quest';
    case 'chest-drop':
      if (locale === 'ru') return 'Сундуки';
      if (locale === 'es') return 'Cofres';
      return 'Chests';
  }
}

export function formatShopUnlockReason(condition: ShopUnlockCondition | undefined): string {
  if (!condition) return 'Complete milestones to unlock.';
  switch (condition.kind) {
    case 'cefr-level':
      return `Complete ${condition.level} to unlock.`;
    case 'lessons-completed':
      return `Complete ${condition.count} lessons to unlock.`;
    case 'streak-days':
      return `Reach a ${condition.days}-day streak to unlock.`;
    case 'xp-total':
      return `Reach ${condition.minXp} XP to unlock.`;
    case 'quest-completed':
      return `Complete quest "${condition.label ?? condition.questId}" to unlock.`;
    case 'chest-drop':
      return 'Unlock from Meowland & milestone treasure chests.';
  }
}

