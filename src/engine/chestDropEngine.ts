import { CURRICULUM_LESSON_SUMMARIES } from '../data/curriculumIndex.ts';
import type {
  CatItemRarity,
  CatOutfitId,
  LessonCategory,
  MeowlandChestKind,
  PendingMilestoneChest,
  UserProgress,
} from '../types/learning.ts';
import {
  CAT_OUTFIT_CATALOG,
  MYSTERY_DROP_ELIGIBLE_CATALOG,
  type CatOutfitItem,
  RARITY_META,
  RARITY_ORDER,
} from './catOutfitShopEngine.ts';
import { evaluateShopUnlock } from './shopUnlockEngine.ts';

export interface ChestDropTableSpec {
  kind: MeowlandChestKind;
  coinRange: readonly [number, number];
  xpReward: number;
  rarityWeights: Record<CatItemRarity, number>;
}

export const CHEST_DROP_TABLES: Record<MeowlandChestKind, ChestDropTableSpec> = {
  common: {
    kind: 'common',
    coinRange: [10, 16],
    xpReward: 10,
    rarityWeights: {
      common: 52,
      uncommon: 34,
      rare: 12,
      mythic: 2,
      legendary: 0,
    },
  },
  rare: {
    kind: 'rare',
    coinRange: [20, 28],
    xpReward: 15,
    rarityWeights: {
      common: 10,
      uncommon: 32,
      rare: 42,
      mythic: 14,
      legendary: 2,
    },
  },
  mythic: {
    kind: 'mythic',
    coinRange: [35, 45],
    xpReward: 25,
    rarityWeights: {
      common: 0,
      uncommon: 12,
      rare: 36,
      mythic: 42,
      legendary: 10,
    },
  },
  legendary: {
    kind: 'legendary',
    coinRange: [55, 75],
    xpReward: 40,
    rarityWeights: {
      common: 0,
      uncommon: 0,
      rare: 15,
      mythic: 45,
      legendary: 40,
    },
  },
};

export interface CurriculumBlockChestSpec {
  category: LessonCategory;
  label: string;
  ruLabel: string;
  esLabel: string;
  chestKind: MeowlandChestKind;
}

export const CURRICULUM_BLOCK_CHEST_REWARDS: CurriculumBlockChestSpec[] = [
  {
    category: 'sentence-structure',
    label: 'Sentence Structure Block',
    ruLabel: 'Блок «Структура фраз»',
    esLabel: 'Bloque «Estructura»',
    chestKind: 'mythic',
  },
  {
    category: 'pronouns-verbs',
    label: 'Pronouns & Be Verbs Block',
    ruLabel: 'Блок «Местоимения и To Be»',
    esLabel: 'Bloque «Pronombres y Be»',
    chestKind: 'rare',
  },
  {
    category: 'prepositions',
    label: 'Space & Time Prepositions Block',
    ruLabel: 'Блок «Предлоги»',
    esLabel: 'Bloque «Preposiciones»',
    chestKind: 'rare',
  },
  {
    category: 'verbs-perspective',
    label: 'Action & Perspective Block',
    ruLabel: 'Блок «Глаголы перспективы»',
    esLabel: 'Bloque «Verbos y perspectiva»',
    chestKind: 'rare',
  },
  {
    category: 'perception',
    label: 'Perception Verbs Block',
    ruLabel: 'Блок «Глаголы восприятия»',
    esLabel: 'Bloque «Percepción»',
    chestKind: 'rare',
  },
  {
    category: 'grammar',
    label: 'Grammar, Aspect & Modals Block',
    ruLabel: 'Блок «Грамматика и времена»',
    esLabel: 'Bloque «Gramática»',
    chestKind: 'mythic',
  },
  {
    category: 'phrasal-verbs',
    label: 'Phrasal Verbs Block',
    ruLabel: 'Блок «Фразовые глаголы»',
    esLabel: 'Bloque «Phrasal verbs»',
    chestKind: 'mythic',
  },
  {
    category: 'vocabulary',
    label: 'Word Parts & Vocabulary Block',
    ruLabel: 'Блок «Словарь и словообразование»',
    esLabel: 'Bloque «Vocabulario»',
    chestKind: 'mythic',
  },
  {
    category: 'fluency',
    label: 'C1–C2 Nuance & Fluency Block',
    ruLabel: 'Блок «Беглость и нюансы C1–C2»',
    esLabel: 'Bloque «Fluidez C1–C2»',
    chestKind: 'legendary',
  },
];

export interface StreakChestMilestoneSpec {
  days: number;
  chestKind: MeowlandChestKind;
  label: string;
}

export const STREAK_CHEST_MILESTONES: StreakChestMilestoneSpec[] = [
  { days: 3, chestKind: 'rare', label: '3-Day Streak' },
  { days: 7, chestKind: 'mythic', label: '7-Day Streak' },
  { days: 14, chestKind: 'legendary', label: '14-Day Streak' },
  { days: 30, chestKind: 'legendary', label: '30-Day Streak' },
];

export const CEFR_LEGENDARY_OUTFIT_MAP: Record<'A1' | 'A2' | 'B1', CatOutfitId> = {
  A1: 'a1-aurora-crown',
  A2: 'a2-celestial-cape',
  B1: 'b1-sovereign-coat',
};

const CEFR_LESSON_IDS: Record<'A1' | 'A2' | 'B1', string[]> = {
  A1: CURRICULUM_LESSON_SUMMARIES.filter((l) => l.estimatedLevel === 'A1').map((l) => l.id),
  A2: CURRICULUM_LESSON_SUMMARIES.filter((l) => l.estimatedLevel === 'A2').map((l) => l.id),
  B1: CURRICULUM_LESSON_SUMMARIES.filter((l) => l.estimatedLevel === 'B1').map((l) => l.id),
};

const CATEGORY_LESSON_IDS: Record<LessonCategory, string[]> = {
  'sentence-structure': CURRICULUM_LESSON_SUMMARIES.filter(
    (l) => l.category === 'sentence-structure'
  ).map((l) => l.id),
  'pronouns-verbs': CURRICULUM_LESSON_SUMMARIES.filter(
    (l) => l.category === 'pronouns-verbs'
  ).map((l) => l.id),
  prepositions: CURRICULUM_LESSON_SUMMARIES.filter((l) => l.category === 'prepositions').map(
    (l) => l.id
  ),
  'verbs-perspective': CURRICULUM_LESSON_SUMMARIES.filter(
    (l) => l.category === 'verbs-perspective'
  ).map((l) => l.id),
  perception: CURRICULUM_LESSON_SUMMARIES.filter((l) => l.category === 'perception').map(
    (l) => l.id
  ),
  grammar: CURRICULUM_LESSON_SUMMARIES.filter((l) => l.category === 'grammar').map((l) => l.id),
  vocabulary: CURRICULUM_LESSON_SUMMARIES.filter((l) => l.category === 'vocabulary').map(
    (l) => l.id
  ),
  'phrasal-verbs': CURRICULUM_LESSON_SUMMARIES.filter(
    (l) => l.category === 'phrasal-verbs'
  ).map((l) => l.id),
  fluency: CURRICULUM_LESSON_SUMMARIES.filter((l) => l.category === 'fluency').map((l) => l.id),
};

export interface CefrLevelCompletionStat {
  level: 'A1' | 'A2' | 'B1';
  completed: number;
  total: number;
  isComplete: boolean;
  outfitId: CatOutfitId;
}

export function getCefrCompletionStats(
  progress: Pick<UserProgress, 'lessonRecords' | 'ownedOutfitIds'>
): Record<'A1' | 'A2' | 'B1', CefrLevelCompletionStat> {
  const records = progress.lessonRecords ?? {};
  const build = (level: 'A1' | 'A2' | 'B1'): CefrLevelCompletionStat => {
    const ids = CEFR_LESSON_IDS[level];
    const completed = ids.filter((id) => Boolean(records[id])).length;
    const total = ids.length;
    return {
      level,
      completed,
      total,
      isComplete: total > 0 && completed >= total,
      outfitId: CEFR_LEGENDARY_OUTFIT_MAP[level],
    };
  };
  return {
    A1: build('A1'),
    A2: build('A2'),
    B1: build('B1'),
  };
}

export interface CurriculumBlockStat {
  spec: CurriculumBlockChestSpec;
  completed: number;
  total: number;
  isComplete: boolean;
}

export function getCurriculumBlockStats(
  progress: Pick<UserProgress, 'lessonRecords'>
): CurriculumBlockStat[] {
  const records = progress.lessonRecords ?? {};
  return CURRICULUM_BLOCK_CHEST_REWARDS.map((spec) => {
    const ids = CATEGORY_LESSON_IDS[spec.category] ?? [];
    const completed = ids.filter((id) => Boolean(records[id])).length;
    const total = ids.length;
    return {
      spec,
      completed,
      total,
      isComplete: total > 0 && completed >= total,
    };
  });
}

export function isOutfitUnlockedByMilestone(
  progress: Partial<
    Pick<
      UserProgress,
      'lessonRecords' | 'ownedOutfitIds' | 'streakDays' | 'xp' | 'meowlandProgress'
    >
  >,
  item: CatOutfitItem
): boolean {
  if (progress.ownedOutfitIds?.includes(item.id)) return true;
  if (item.source !== 'milestone' || !item.unlockCondition) return true;
  return evaluateShopUnlock(
    {
      lessonRecords: progress.lessonRecords ?? {},
      streakDays: progress.streakDays ?? 0,
      xp: progress.xp ?? 0,
      meowlandProgress: progress.meowlandProgress,
    },
    item.unlockCondition,
    false
  ).unlocked;
}

export function getChestEligibleItems(rarity?: CatItemRarity): CatOutfitItem[] {
  // Milestone exclusives and the 7 boutique sets (shop-only bundles) never drop from chests.
  return MYSTERY_DROP_ELIGIBLE_CATALOG.filter((item) =>
    rarity ? item.rarity === rarity : true
  );
}

function pickWeightedRarity(
  weights: Record<CatItemRarity, number>,
  rng: () => number
): CatItemRarity {
  const entries = RARITY_ORDER.map((rarity) => ({
    rarity,
    weight: Math.max(0, weights[rarity] ?? 0),
  })).filter((entry) => entry.weight > 0 && getChestEligibleItems(entry.rarity).length > 0);

  if (entries.length === 0) return 'common';

  const totalWeight = entries.reduce((sum, entry) => sum + entry.weight, 0);
  const roll = Math.min(Math.max(0, rng()), 0.9999999) * totalWeight;
  let cursor = 0;
  for (const entry of entries) {
    cursor += entry.weight;
    if (roll < cursor) {
      return entry.rarity;
    }
  }
  return entries[entries.length - 1].rarity;
}

export interface ChestRollResult {
  chestKind: MeowlandChestKind;
  baseCoins: number;
  duplicateBonusCoins: number;
  totalCoinsAwarded: number;
  xpAwarded: number;
  item: CatOutfitItem;
  duplicateConverted: boolean;
}

export function rollChestReward(
  ownedOutfitIds: readonly CatOutfitId[],
  chestKind: MeowlandChestKind,
  rng: () => number = Math.random
): ChestRollResult {
  const spec = CHEST_DROP_TABLES[chestKind] ?? CHEST_DROP_TABLES.common;
  const [minCoins, maxCoins] = spec.coinRange;
  const clampedCoinRng = Math.min(Math.max(0, rng()), 0.9999999);
  const baseCoins = minCoins + Math.floor(clampedCoinRng * (maxCoins - minCoins + 1));

  const rolledRarity = pickWeightedRarity(spec.rarityWeights, rng);
  const pool = getChestEligibleItems(rolledRarity);
  const fallbackPool = pool.length > 0 ? pool : getChestEligibleItems();
  const clampedItemRng = Math.min(Math.max(0, rng()), 0.9999999);
  const item = fallbackPool[Math.floor(clampedItemRng * fallbackPool.length)] ?? MYSTERY_DROP_ELIGIBLE_CATALOG[0];

  const ownedSet = new Set(ownedOutfitIds);
  const duplicateConverted = ownedSet.has(item.id);
  const duplicateBonusCoins = duplicateConverted
    ? RARITY_META[item.rarity].duplicateCoins
    : 0;

  return {
    chestKind: spec.kind,
    baseCoins,
    duplicateBonusCoins,
    totalCoinsAwarded: baseCoins + duplicateBonusCoins,
    xpAwarded: spec.xpReward,
    item,
    duplicateConverted,
  };
}

export function evaluateMilestonesAndGrantRewards(
  prev: UserProgress,
  todayIso: string
): {
  nextProgress: UserProgress;
  newlyUnlockedOutfitIds: CatOutfitId[];
  newlyGrantedChests: PendingMilestoneChest[];
} {
  const claimedSet = new Set(prev.claimedRewardIds ?? []);
  const ownedSet = new Set(prev.ownedOutfitIds ?? []);
  const openedSet = new Set(prev.meowlandProgress?.openedChestIds ?? []);
  const existingPending = prev.meowlandProgress?.pendingMilestoneChests ?? [];
  const pendingSourceKeys = new Set(existingPending.map((c) => c.sourceKey));

  const newlyUnlockedOutfitIds: CatOutfitId[] = [];
  const newlyGrantedChests: PendingMilestoneChest[] = [];

  // 1. CEFR A1 / A2 / B1 and Wave 2 milestone exclusive outfits (idempotent via claimedRewardIds)
  for (const item of CAT_OUTFIT_CATALOG) {
    if (item.source !== 'milestone' || !item.unlockCondition) continue;
    if (item.unlockCondition.kind === 'chest-drop') continue;
    const evalRes = evaluateShopUnlock(prev, item.unlockCondition, ownedSet.has(item.id));
    if (!evalRes.unlocked) continue;
    const claimKey = `milestone-outfit:${item.id}`;
    if (!claimedSet.has(claimKey) && !ownedSet.has(item.id)) {
      ownedSet.add(item.id);
      newlyUnlockedOutfitIds.push(item.id);
    }
    claimedSet.add(claimKey);
  }

  // 2. Thematic curriculum block chests
  const blockStats = getCurriculumBlockStats(prev);
  for (const block of blockStats) {
    if (!block.isComplete) continue;
    const sourceKey = `chest-block:${block.spec.category}`;
    if (
      claimedSet.has(sourceKey) ||
      openedSet.has(sourceKey) ||
      pendingSourceKeys.has(sourceKey)
    ) {
      continue;
    }
    claimedSet.add(sourceKey);
    pendingSourceKeys.add(sourceKey);
    newlyGrantedChests.push({
      id: sourceKey,
      kind: block.spec.chestKind,
      sourceKey,
      sourceLabel: block.spec.label,
      grantedAtIso: todayIso,
    });
  }

  // 3. Streak milestone chests
  const streakDays = prev.streakDays ?? 0;
  for (const milestone of STREAK_CHEST_MILESTONES) {
    if (streakDays < milestone.days) continue;
    const sourceKey = `chest-streak:${milestone.days}`;
    if (
      claimedSet.has(sourceKey) ||
      openedSet.has(sourceKey) ||
      pendingSourceKeys.has(sourceKey)
    ) {
      continue;
    }
    claimedSet.add(sourceKey);
    pendingSourceKeys.add(sourceKey);
    newlyGrantedChests.push({
      id: sourceKey,
      kind: milestone.chestKind,
      sourceKey,
      sourceLabel: milestone.label,
      grantedAtIso: todayIso,
    });
  }

  if (newlyUnlockedOutfitIds.length === 0 && newlyGrantedChests.length === 0) {
    return {
      nextProgress: prev,
      newlyUnlockedOutfitIds,
      newlyGrantedChests,
    };
  }

  const baseMp = prev.meowlandProgress ?? {
    cityQuests: {
      visitedDistrictIds: ['fountain-plaza'],
      completedStepIds: [],
      completedQuestIds: [],
    },
    scavenger: {
      foundTrinketIds: [],
      activeHintTrinketId: 'trinket-plaza-coin',
      completedAllBonusClaimed: false,
    },
    claimedNpcChoiceKeys: [],
    completedFavorHotspots: [],
    completedVoiceChallengeIds: [],
    completedCityQuestIds: [],
  };

  return {
    nextProgress: {
      ...prev,
      ownedOutfitIds: Array.from(ownedSet),
      claimedRewardIds: Array.from(claimedSet).slice(-300),
      meowlandProgress: {
        ...baseMp,
        openedChestIds: baseMp.openedChestIds ?? [],
        pendingMilestoneChests: [...existingPending, ...newlyGrantedChests],
      },
    },
    newlyUnlockedOutfitIds,
    newlyGrantedChests,
  };
}
