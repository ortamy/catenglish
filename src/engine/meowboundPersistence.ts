import {
  createInitialWordGardenState,
  type WordGardenState,
} from './wordGardenEngine.ts';
import type { MeowboundPromotionBranch } from './meowboundEngine.ts';

/**
 * Local/guest persistence for Meowbound & Word Garden meta progress.
 * Strictly non-monetary (Purrstone / Star Shards / cosmetics / SRS garden plots).
 * Never promises cloud persistence for guests — UI nudges signup after first Golden Word.
 */

export const MEOWBOUND_META_STORAGE_KEY = 'catenglish_meowbound_meta_v1';

export interface MeowboundMetaState {
  purrstoneBalance: number;
  starShardsBalance: number;
  totalRunsFinished: number;
  goldenWordsUnlocked: number;
  clearedGateIds: string[];
  lockedCardIds: string[];
  absorbLevels: Record<string, number>;
  promotionChoices: Record<string, MeowboundPromotionBranch>;
  ownedCosmeticIds: string[];
  extraGardenSlots: number;
  bonusDailyNudgeDateIso: string | null;
  seasonXp: number;
  claimedSeasonTiers: number[];
  garden: WordGardenState;
  signupPromptDismissed: boolean;
}

export function createDefaultMeowboundMeta(): MeowboundMetaState {
  return {
    purrstoneBalance: 0,
    starShardsBalance: 0,
    totalRunsFinished: 0,
    goldenWordsUnlocked: 0,
    clearedGateIds: [],
    lockedCardIds: [],
    absorbLevels: {},
    promotionChoices: {},
    ownedCosmeticIds: [],
    extraGardenSlots: 0,
    bonusDailyNudgeDateIso: null,
    seasonXp: 0,
    claimedSeasonTiers: [],
    garden: createInitialWordGardenState(),
    signupPromptDismissed: false,
  };
}

export function sanitizeMeowboundMeta(raw: unknown): MeowboundMetaState {
  const base = createDefaultMeowboundMeta();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<MeowboundMetaState>;
  const safeNum = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0;

  return {
    purrstoneBalance: safeNum(r.purrstoneBalance),
    starShardsBalance: safeNum(r.starShardsBalance),
    totalRunsFinished: safeNum(r.totalRunsFinished),
    goldenWordsUnlocked: safeNum(r.goldenWordsUnlocked),
    clearedGateIds: Array.isArray(r.clearedGateIds)
      ? Array.from(new Set(r.clearedGateIds.filter((x): x is string => typeof x === 'string')))
      : [],
    lockedCardIds: Array.isArray(r.lockedCardIds)
      ? Array.from(new Set(r.lockedCardIds.filter((x): x is string => typeof x === 'string')))
      : [],
    absorbLevels:
      r.absorbLevels && typeof r.absorbLevels === 'object' ? { ...r.absorbLevels } : {},
    promotionChoices:
      r.promotionChoices && typeof r.promotionChoices === 'object'
        ? { ...r.promotionChoices }
        : {},
    ownedCosmeticIds: Array.isArray(r.ownedCosmeticIds)
      ? Array.from(new Set(r.ownedCosmeticIds.filter((x): x is string => typeof x === 'string')))
      : [],
    extraGardenSlots: Math.min(8, safeNum(r.extraGardenSlots)),
    bonusDailyNudgeDateIso:
      typeof r.bonusDailyNudgeDateIso === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(r.bonusDailyNudgeDateIso)
        ? r.bonusDailyNudgeDateIso
        : null,
    seasonXp: safeNum(r.seasonXp),
    claimedSeasonTiers: Array.isArray(r.claimedSeasonTiers)
      ? Array.from(new Set(r.claimedSeasonTiers.filter((x): x is number => typeof x === 'number')))
      : [],
    garden:
      r.garden && Array.isArray(r.garden.plots)
        ? {
            ...createInitialWordGardenState(),
            ...r.garden,
            plots: r.garden.plots,
          }
        : createInitialWordGardenState(),
    signupPromptDismissed: Boolean(r.signupPromptDismissed),
  };
}

export function loadMeowboundMeta(): MeowboundMetaState {
  if (typeof window === 'undefined') return createDefaultMeowboundMeta();
  try {
    const raw = window.localStorage?.getItem(MEOWBOUND_META_STORAGE_KEY);
    if (!raw) return createDefaultMeowboundMeta();
    return sanitizeMeowboundMeta(JSON.parse(raw));
  } catch {
    return createDefaultMeowboundMeta();
  }
}

export function saveMeowboundMeta(meta: MeowboundMetaState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage?.setItem(MEOWBOUND_META_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // Ignore quota errors in private mode
  }
}
