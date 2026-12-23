import {
  CAT_OUTFIT_CATALOG,
  type CatOutfitItem,
  INITIAL_COINS,
  isValidCatOutfitId,
  MYSTERY_DROP_ELIGIBLE_CATALOG,
  resolveEffectiveEquippedOutfits,
} from './catOutfitShopEngine.ts';
import type {
  MysteryDropRecord,
  MysteryDropSource,
  MysteryRarity,
  SocialClaimRecord,
  SocialGrowthState,
  SocialPlatform,
} from '../types/growth.ts';
import type { CatOutfitId, UserProgress } from '../types/learning.ts';

export const REFERRAL_NEWCOMER_COINS = 35;
export const REFERRAL_INVITER_COINS = 75;
export const REFERRAL_MILESTONE_INVITER_COINS = 50;
export const REFERRAL_MILESTONE_NEWCOMER_COINS = 25;
export const GIFT_WELCOME_COINS = 15;
export const SOCIAL_CRATE_BONUS_COINS = 45;
export const SOCIAL_ALREADY_OWNED_FALLBACK_COINS = 40;
export const SOCIAL_CRATE_COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24 hours between social crate claims
export const SOCIAL_CRATE_MAX_CLAIMS = 3;

export const OFFICIAL_SOCIAL_HANDLE = '@Catenglish';
export const OFFICIAL_X_PROFILE_URL = 'https://x.com/Catenglish';
export const OFFICIAL_THREADS_PROFILE_URL = 'https://www.threads.net/@catenglish';

export const RARITY_WEIGHTS: Record<MysteryRarity, number> = {
  common: 50,
  rare: 30,
  epic: 15,
  legendary: 5,
};

export const RARITY_LABELS: Record<MysteryRarity, { label: string; ruLabel: string }> = {
  common: { label: 'Common', ruLabel: 'Обычный' },
  rare: { label: 'Rare', ruLabel: 'Редкий' },
  epic: { label: 'Epic', ruLabel: 'Эпический' },
  legendary: { label: 'Legendary', ruLabel: 'Легендарный' },
};

const REFERRAL_CODE_REGEX = /^[A-Z0-9][A-Z0-9-]{2,22}[A-Z0-9]$/;
const ALLOWED_X_HOSTS = new Set([
  'x.com',
  'www.x.com',
  'twitter.com',
  'www.twitter.com',
  'mobile.twitter.com',
]);
const ALLOWED_THREADS_HOSTS = new Set([
  'threads.net',
  'www.threads.net',
  'threads.com',
  'www.threads.com',
]);

export function generateReferralCode(seed?: string): string {
  if (seed) {
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      hash ^= seed.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let suffix = '';
    let value = hash >>> 0;
    for (let i = 0; i < 6; i++) {
      suffix += alphabet[value % alphabet.length];
      value = Math.floor(value / alphabet.length) || (value + i * 7 + 13);
    }
    return `CAT-${suffix}`;
  }
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `CAT-${suffix}`;
}

export function normalizeReferralCode(raw: string | null | undefined): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().toUpperCase();
  if (!trimmed) return null;
  // Support pasting a full referral URL into the code field
  if (trimmed.includes('REF=')) {
    try {
      const parsed = new URL(raw.trim());
      const param = parsed.searchParams.get('ref');
      if (param) {
        return normalizeReferralCode(param);
      }
    } catch {
      // Fall through to standard regex check
    }
  }
  if (!REFERRAL_CODE_REGEX.test(trimmed)) return null;
  return trimmed;
}

export function createDefaultSocialGrowthState(seedCode?: string): SocialGrowthState {
  return {
    myReferralCode: normalizeReferralCode(seedCode) ?? generateReferralCode(),
    incomingRefCode: null,
    referredByCode: null,
    referralActivatedAtIso: null,
    referralMilestoneUnlocked: false,
    referralMilestoneUnlockedAtIso: null,
    referralMilestonesCompleted: 0,
    giftDropClaimed: false,
    referralCount: 0,
    referralCoinsEarned: 0,
    lastMysteryDrop: null,
    mysteryDropHistory: [],
    socialClaims: [],
    followedOfficialHandle: false,
    lastSocialClaimAtIso: null,
  };
}

export function sanitizeSocialGrowthState(raw: unknown, fallbackCode?: string): SocialGrowthState {
  const base = createDefaultSocialGrowthState(fallbackCode);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return base;
  }
  const obj = raw as Partial<SocialGrowthState>;

  const sanitizeDrop = (entry: unknown): MysteryDropRecord | null => {
    if (!entry || typeof entry !== 'object') return null;
    const d = entry as Partial<MysteryDropRecord>;
    if (typeof d.outfitId !== 'string' || !isValidCatOutfitId(d.outfitId)) return null;
    const rarity: MysteryRarity =
      d.rarity === 'common' || d.rarity === 'rare' || d.rarity === 'epic' || d.rarity === 'legendary'
        ? d.rarity
        : getOutfitRarity(d.outfitId);
    const source: MysteryDropSource =
      d.source === 'social-crate' ? 'social-crate' : 'referral-gift';
    return {
      id: typeof d.id === 'string' && d.id ? d.id.slice(0, 64) : `drop-${d.outfitId}`,
      outfitId: d.outfitId,
      rarity,
      source,
      claimedAtIso: typeof d.claimedAtIso === 'string' ? d.claimedAtIso : new Date(0).toISOString(),
      bonusCoins:
        typeof d.bonusCoins === 'number' && Number.isFinite(d.bonusCoins) && d.bonusCoins >= 0
          ? Math.round(d.bonusCoins)
          : 0,
      alreadyOwnedFallbackCoins:
        typeof d.alreadyOwnedFallbackCoins === 'number' &&
        Number.isFinite(d.alreadyOwnedFallbackCoins) &&
        d.alreadyOwnedFallbackCoins >= 0
          ? Math.round(d.alreadyOwnedFallbackCoins)
          : undefined,
    };
  };

  const history = Array.isArray(obj.mysteryDropHistory)
    ? obj.mysteryDropHistory
        .map(sanitizeDrop)
        .filter((d): d is MysteryDropRecord => Boolean(d))
        .slice(-20)
    : [];

  const socialClaims: SocialClaimRecord[] = Array.isArray(obj.socialClaims)
    ? obj.socialClaims
        .filter((c): c is SocialClaimRecord => Boolean(c && typeof c === 'object'))
        .map((c) => {
          const validUrl = validateAndNormalizeSocialPostUrl(c.normalizedUrl ?? '');
          if (!validUrl.ok || !validUrl.normalizedUrl || !validUrl.platform) return null;
          return {
            id: typeof c.id === 'string' && c.id ? c.id.slice(0, 64) : `claim-${validUrl.postId}`,
            platform: validUrl.platform,
            normalizedUrl: validUrl.normalizedUrl,
            claimedAtIso:
              typeof c.claimedAtIso === 'string' ? c.claimedAtIso : new Date(0).toISOString(),
            mysteryOutfitId:
              typeof c.mysteryOutfitId === 'string' && isValidCatOutfitId(c.mysteryOutfitId)
                ? c.mysteryOutfitId
                : null,
            rarity:
              c.rarity === 'common' ||
              c.rarity === 'rare' ||
              c.rarity === 'epic' ||
              c.rarity === 'legendary'
                ? c.rarity
                : null,
            coinsAwarded:
              typeof c.coinsAwarded === 'number' && Number.isFinite(c.coinsAwarded)
                ? Math.max(0, Math.round(c.coinsAwarded))
                : 0,
          };
        })
        .filter((c): c is SocialClaimRecord => Boolean(c))
        .slice(-10)
    : [];

  return {
    myReferralCode: normalizeReferralCode(obj.myReferralCode) ?? base.myReferralCode,
    incomingRefCode: normalizeReferralCode(obj.incomingRefCode),
    referredByCode: normalizeReferralCode(obj.referredByCode),
    referralActivatedAtIso:
      typeof obj.referralActivatedAtIso === 'string' ? obj.referralActivatedAtIso : null,
    referralMilestoneUnlocked: Boolean(obj.referralMilestoneUnlocked),
    referralMilestoneUnlockedAtIso:
      typeof obj.referralMilestoneUnlockedAtIso === 'string'
        ? obj.referralMilestoneUnlockedAtIso
        : null,
    referralMilestonesCompleted:
      typeof obj.referralMilestonesCompleted === 'number' &&
      Number.isFinite(obj.referralMilestonesCompleted)
        ? Math.max(0, Math.round(obj.referralMilestonesCompleted))
        : 0,
    giftDropClaimed: Boolean(obj.giftDropClaimed),
    referralCount:
      typeof obj.referralCount === 'number' && Number.isFinite(obj.referralCount)
        ? Math.max(0, Math.round(obj.referralCount))
        : 0,
    referralCoinsEarned:
      typeof obj.referralCoinsEarned === 'number' && Number.isFinite(obj.referralCoinsEarned)
        ? Math.max(0, Math.round(obj.referralCoinsEarned))
        : 0,
    lastMysteryDrop: sanitizeDrop(obj.lastMysteryDrop) ?? (history[history.length - 1] ?? null),
    mysteryDropHistory: history,
    socialClaims,
    followedOfficialHandle: Boolean(obj.followedOfficialHandle),
    lastSocialClaimAtIso:
      typeof obj.lastSocialClaimAtIso === 'string'
        ? obj.lastSocialClaimAtIso
        : socialClaims[socialClaims.length - 1]?.claimedAtIso ?? null,
  };
}

export function getOutfitRarity(outfitId: CatOutfitId): MysteryRarity {
  const item = CAT_OUTFIT_CATALOG.find((o) => o.id === outfitId);
  if (!item) return 'common';
  if (item.price >= 55) return 'legendary';
  if (item.price >= 45) return 'epic';
  if (item.price >= 30) return 'rare';
  return 'common';
}

export function rollWeightedMysteryOutfit(
  ownedOutfitIds: CatOutfitId[] = [],
  rng: () => number = Math.random
): {
  outfit: CatOutfitItem;
  rarity: MysteryRarity;
  poolSize: number;
  allAlreadyOwned: boolean;
} | null {
  const ownedSet = new Set(ownedOutfitIds);
  const dropPool = MYSTERY_DROP_ELIGIBLE_CATALOG;
  const unowned = dropPool.filter((item) => !ownedSet.has(item.id));
  const pool = unowned.length > 0 ? unowned : dropPool;
  if (pool.length === 0) return null;

  const weighted = pool.map((item) => {
    const rarity = getOutfitRarity(item.id);
    return {
      item,
      rarity,
      weight: RARITY_WEIGHTS[rarity],
    };
  });

  const totalWeight = weighted.reduce((sum, entry) => sum + entry.weight, 0);
  const clampedRoll = Math.min(0.9999999, Math.max(0, rng())) * totalWeight;
  let running = 0;
  for (const entry of weighted) {
    running += entry.weight;
    if (clampedRoll <= running) {
      return {
        outfit: entry.item,
        rarity: entry.rarity,
        poolSize: pool.length,
        allAlreadyOwned: unowned.length === 0,
      };
    }
  }

  const last = weighted[weighted.length - 1];
  return {
    outfit: last.item,
    rarity: last.rarity,
    poolSize: pool.length,
    allAlreadyOwned: unowned.length === 0,
  };
}

function equipWithSlotCleanly(
  currentEquipped: CatOutfitId[],
  targetItem: CatOutfitItem
): CatOutfitId[] {
  const filtered = currentEquipped.filter((id) => {
    if (id === targetItem.id) return false;
    const existing = CAT_OUTFIT_CATALOG.find((o) => o.id === id);
    return existing?.slot !== targetItem.slot;
  });
  filtered.push(targetItem.id);
  return filtered;
}

export function buildReferralShareUrl(origin: string, referralCode: string): string {
  const cleanOrigin = (origin || 'https://catenglish.app').replace(/\/+$/, '');
  const normalized = normalizeReferralCode(referralCode) ?? generateReferralCode();
  return `${cleanOrigin}/?ref=${encodeURIComponent(normalized)}&gift=1`;
}

export type SocialCaptionTemplateId = 'witty-note' | 'outfit-streak' | 'daily-phrase';

export interface SocialCaptionTemplate {
  id: SocialCaptionTemplateId;
  title: string;
  text: string;
}

export function buildSocialCaptionTemplates(params: {
  personaName: string;
  level: number;
  streakDays: number;
  xp: number;
  equippedCount: number;
  shareUrl: string;
  dailyPhrase?: string;
}): SocialCaptionTemplate[] {
  const cleanPhrase =
    params.dailyPhrase?.trim() || 'Could I have an oat latte to go, please?';
  return [
    {
      id: 'witty-note',
      title: '3D Study Note',
      text: `Practicing real English scenes in 3D with my ${params.personaName} in @Catenglish (Rank ${params.level}, ${params.xp} XP). Grab a free Mystery Cat Outfit gift here: ${params.shareUrl}`,
    },
    {
      id: 'outfit-streak',
      title: 'Outfit & Streak',
      text: `Day ${params.streakDays} streak + ${params.equippedCount} 3D outfits equipped on my ${params.personaName} in @Catenglish! Claim your Mystery Cat Outfit drop: ${params.shareUrl}`,
    },
    {
      id: 'daily-phrase',
      title: 'English Phrase Card',
      text: `Today’s 30s English phrase with my ${params.personaName} in @Catenglish: "${cleanPhrase}" — Try a 3D scene & claim a cat gift: ${params.shareUrl}`,
    },
  ];
}

export function buildPostOnXIntentUrl(referralUrl: string, customText?: string): string {
  const defaultText = `Learning English with my 3D cat companion in Catenglish! Claim your Mystery Cat Outfit gift here:`;
  if (customText && customText.trim()) {
    return `https://twitter.com/intent/tweet?text=${encodeURIComponent(customText.trim())}&hashtags=Catenglish,LearnEnglish`;
  }
  return `https://twitter.com/intent/tweet?text=${encodeURIComponent(defaultText)}&url=${encodeURIComponent(
    referralUrl
  )}&hashtags=Catenglish,LearnEnglish`;
}

export function buildPostOnThreadsIntentUrl(referralUrl: string, customText?: string): string {
  const text =
    customText && customText.trim()
      ? customText.trim()
      : `Learning English with my 3D cat companion in Catenglish! Claim a Mystery Cat Outfit gift here: ${referralUrl}`;
  return `https://www.threads.net/intent/post?text=${encodeURIComponent(text)}`;
}

export interface SocialPostUrlValidation {
  ok: boolean;
  error?: string;
  platform?: SocialPlatform;
  normalizedUrl?: string;
  postId?: string;
}

export function validateAndNormalizeSocialPostUrl(rawUrl: string): SocialPostUrlValidation {
  const trimmed = String(rawUrl ?? '').trim();
  if (!trimmed) {
    return {
      ok: false,
      error: 'Paste the public link to your X or Threads post first.',
    };
  }
  if (trimmed.length > 400) {
    return {
      ok: false,
      error: 'Post URL is too long.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      ok: false,
      error: 'Please enter a valid https:// link from X (x.com) or Threads (threads.net).',
    };
  }

  if (parsed.protocol !== 'https:') {
    return {
      ok: false,
      error: 'Post URL must start with https://.',
    };
  }

  const host = parsed.hostname.toLowerCase();
  if (ALLOWED_X_HOSTS.has(host)) {
    const match = parsed.pathname.match(
      /^\/([A-Za-z0-9_]{1,30})\/status\/(\d{8,24})(?:\/.*)?$/i
    );
    if (!match) {
      return {
        ok: false,
        error: 'Paste a direct X/Twitter post URL (for example: https://x.com/yourname/status/123456789012345).',
      };
    }
    const handle = match[1].toLowerCase();
    const postId = match[2];
    return {
      ok: true,
      platform: 'x',
      postId,
      normalizedUrl: `https://x.com/${handle}/status/${postId}`,
    };
  }

  if (ALLOWED_THREADS_HOSTS.has(host)) {
    const match = parsed.pathname.match(
      /^\/(@?[A-Za-z0-9._]{1,35})\/post\/([A-Za-z0-9_-]{6,32})(?:\/.*)?$/i
    );
    if (!match) {
      return {
        ok: false,
        error: 'Paste a direct Threads post URL (for example: https://www.threads.net/@yourname/post/C9abc123).',
      };
    }
    const handle = match[1].replace(/^@+/, '').toLowerCase();
    const postId = match[2];
    return {
      ok: true,
      platform: 'threads',
      postId,
      normalizedUrl: `https://www.threads.net/@${handle}/post/${postId}`,
    };
  }

  return {
    ok: false,
    error: 'Only public X (x.com / twitter.com) or Threads (threads.net) post URLs are supported.',
  };
}

export function getSocialCrateCooldownRemainingMs(
  growth: SocialGrowthState | undefined,
  nowMs = Date.now()
): number {
  if (!growth?.lastSocialClaimAtIso) return 0;
  const lastMs = Date.parse(growth.lastSocialClaimAtIso);
  if (!Number.isFinite(lastMs)) return 0;
  return Math.max(0, SOCIAL_CRATE_COOLDOWN_MS - (nowMs - lastMs));
}

export function formatCooldownDuration(ms: number): string {
  if (ms <= 0) return 'Ready now';
  const totalMinutes = Math.ceil(ms / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours <= 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

export function applyReferralGiftDropInProgress(
  prev: UserProgress,
  params: {
    refCode?: string | null;
    isGift?: boolean;
    nowIso?: string;
    rng?: () => number;
  }
): {
  nextProgress: UserProgress;
  dropped: MysteryDropRecord | null;
  welcomeCoins: number;
  reason?: string;
} {
  const growth = sanitizeSocialGrowthState(prev.socialGrowth);
  const normalizedRef = normalizeReferralCode(params.refCode);
  const triggered = Boolean(normalizedRef || params.isGift);

  if (!triggered) {
    return { nextProgress: prev, dropped: null, welcomeCoins: 0, reason: 'No gift trigger.' };
  }

  const nextIncomingRef =
    normalizedRef && normalizedRef !== growth.myReferralCode
      ? growth.incomingRefCode ?? normalizedRef
      : growth.incomingRefCode;

  const existingClaimedRewards = Array.isArray(prev.claimedRewardIds) ? prev.claimedRewardIds : [];
  if (growth.giftDropClaimed || existingClaimedRewards.includes('gift-drop-welcome')) {
    if (nextIncomingRef !== growth.incomingRefCode || !prev.socialGrowth) {
      return {
        nextProgress: {
          ...prev,
          claimedRewardIds: Array.from(new Set([...existingClaimedRewards, 'gift-drop-welcome'])),
          socialGrowth: {
            ...growth,
            incomingRefCode: nextIncomingRef,
            giftDropClaimed: true,
          },
        },
        dropped: null,
        welcomeCoins: 0,
        reason: 'Mystery gift drop already claimed.',
      };
    }
    return {
      nextProgress: prev,
      dropped: null,
      welcomeCoins: 0,
      reason: 'Mystery gift drop already claimed.',
    };
  }

  if (normalizedRef && normalizedRef === growth.myReferralCode) {
    return {
      nextProgress: prev,
      dropped: null,
      welcomeCoins: 0,
      reason: 'Cannot claim your own referral link.',
    };
  }

  const nowIso = params.nowIso ?? new Date().toISOString();
  const owned = new Set<CatOutfitId>(
    (prev.ownedOutfitIds ?? []).filter((id) => isValidCatOutfitId(id))
  );
  if (prev.professorAccessories) {
    owned.add('professor-set');
  }

  const roll = rollWeightedMysteryOutfit(Array.from(owned), params.rng);
  if (!roll) {
    return { nextProgress: prev, dropped: null, welcomeCoins: 0, reason: 'Catalog unavailable.' };
  }

  const fallbackCoins = roll.allAlreadyOwned ? SOCIAL_ALREADY_OWNED_FALLBACK_COINS : 0;
  const welcomeCoins = GIFT_WELCOME_COINS + fallbackCoins;
  owned.add(roll.outfit.id);

  const nextEquipped = equipWithSlotCleanly(
    resolveEffectiveEquippedOutfits(prev),
    roll.outfit
  );

  const dropRecord: MysteryDropRecord = {
    id: `gift-${Date.now()}-${roll.outfit.id}`,
    outfitId: roll.outfit.id,
    rarity: roll.rarity,
    source: 'referral-gift',
    claimedAtIso: nowIso,
    bonusCoins: welcomeCoins,
    alreadyOwnedFallbackCoins: fallbackCoins || undefined,
  };

  return {
    nextProgress: {
      ...prev,
      coins: (prev.coins ?? INITIAL_COINS) + welcomeCoins,
      ownedOutfitIds: Array.from(owned),
      equippedOutfitIds: nextEquipped,
      professorAccessories: nextEquipped.includes('professor-set'),
      claimedRewardIds: Array.from(new Set([...existingClaimedRewards, 'gift-drop-welcome'])),
      socialGrowth: {
        ...growth,
        incomingRefCode: nextIncomingRef,
        giftDropClaimed: true,
        lastMysteryDrop: dropRecord,
        mysteryDropHistory: [...growth.mysteryDropHistory, dropRecord].slice(-20),
      },
    },
    dropped: dropRecord,
    welcomeCoins,
  };
}

export function activateReferralAttributionInProgress(
  prev: UserProgress,
  params: {
    refCode: string;
    nowIso?: string;
    awardNewcomerCoins?: boolean;
  }
): {
  nextProgress: UserProgress;
  activated: boolean;
  coinsAwarded: number;
  error?: string;
} {
  const growth = sanitizeSocialGrowthState(prev.socialGrowth);
  const normalized = normalizeReferralCode(params.refCode);
  if (!normalized) {
    return {
      nextProgress: prev,
      activated: false,
      coinsAwarded: 0,
      error: 'Enter a valid referral code (for example, CAT-A2B3C4).',
    };
  }
  if (normalized === growth.myReferralCode) {
    return {
      nextProgress: prev,
      activated: false,
      coinsAwarded: 0,
      error: 'You cannot use your own referral code.',
    };
  }
  if (growth.referredByCode) {
    return {
      nextProgress: prev,
      activated: false,
      coinsAwarded: 0,
      error: `Referral already activated (${growth.referredByCode}).`,
    };
  }

  const coinsAwarded = params.awardNewcomerCoins === false ? 0 : REFERRAL_NEWCOMER_COINS;
  const nowIso = params.nowIso ?? new Date().toISOString();

  return {
    nextProgress: {
      ...prev,
      coins: (prev.coins ?? INITIAL_COINS) + coinsAwarded,
      socialGrowth: {
        ...growth,
        incomingRefCode: normalized,
        referredByCode: normalized,
        referralActivatedAtIso: nowIso,
      },
    },
    activated: true,
    coinsAwarded,
  };
}

export function hasEarnedReferralMilestoneActivity(progress: UserProgress): boolean {
  const completedFirst60 = Boolean(
    progress.first60sOnboarding?.completed && !progress.first60sOnboarding?.skipped
  );
  const completedQuickSession = (progress.quickSessionsCompleted ?? 0) > 0;
  const completedDailyMicro = (progress.dailyMicroChallenge?.totalCompleted ?? 0) > 0;
  const completedMiniScene = (progress.completedMiniSceneIds?.length ?? 0) > 0;
  return (
    completedFirst60 ||
    completedQuickSession ||
    completedDailyMicro ||
    completedMiniScene
  );
}

export function applyReferralMilestoneInProgress(
  prev: UserProgress,
  params: { nowIso?: string; awardNewcomerCoins?: boolean } = {}
): {
  nextProgress: UserProgress;
  unlocked: boolean;
  coinsAwarded: number;
} {
  const growth = sanitizeSocialGrowthState(prev.socialGrowth);
  const claimId = 'referral-milestone-newcomer';
  const existingClaims = Array.isArray(prev.claimedRewardIds) ? prev.claimedRewardIds : [];
  if (
    !growth.referredByCode ||
    growth.referralMilestoneUnlocked ||
    existingClaims.includes(claimId)
  ) {
    return { nextProgress: prev, unlocked: false, coinsAwarded: 0 };
  }

  const coinsAwarded =
    params.awardNewcomerCoins === false ? 0 : REFERRAL_MILESTONE_NEWCOMER_COINS;
  const nowIso = params.nowIso ?? new Date().toISOString();

  return {
    nextProgress: {
      ...prev,
      coins: (prev.coins ?? INITIAL_COINS) + coinsAwarded,
      claimedRewardIds: [...existingClaims, claimId],
      socialGrowth: {
        ...growth,
        referralMilestoneUnlocked: true,
        referralMilestoneUnlockedAtIso: nowIso,
      },
    },
    unlocked: true,
    coinsAwarded,
  };
}

export function claimSocialCrateInProgress(
  prev: UserProgress,
  params: {
    postUrl: string;
    followedOfficialHandle: boolean;
    forcedOutfitId?: CatOutfitId | null;
    forcedRarity?: MysteryRarity | null;
    forcedBonusCoins?: number;
    nowMs?: number;
    nowIso?: string;
    rng?: () => number;
  }
): {
  nextProgress: UserProgress;
  claimed: boolean;
  error?: string;
  dropRecord?: MysteryDropRecord | null;
  claimRecord?: SocialClaimRecord;
  coinsAwarded: number;
} {
  const growth = sanitizeSocialGrowthState(prev.socialGrowth);
  if (!params.followedOfficialHandle) {
    return {
      nextProgress: prev,
      claimed: false,
      coinsAwarded: 0,
      error: `Complete Step 2: follow ${OFFICIAL_SOCIAL_HANDLE} and check the confirmation toggle.`,
    };
  }

  const parsedUrl = validateAndNormalizeSocialPostUrl(params.postUrl);
  if (!parsedUrl.ok || !parsedUrl.normalizedUrl || !parsedUrl.platform) {
    return {
      nextProgress: prev,
      claimed: false,
      coinsAwarded: 0,
      error: parsedUrl.error ?? 'Invalid social post URL.',
    };
  }

  if (
    growth.socialClaims.some((claim) => claim.normalizedUrl === parsedUrl.normalizedUrl)
  ) {
    return {
      nextProgress: prev,
      claimed: false,
      coinsAwarded: 0,
      error: 'This post URL has already been claimed. Share a new post to unlock another crate.',
    };
  }

  if (growth.socialClaims.length >= SOCIAL_CRATE_MAX_CLAIMS) {
    return {
      nextProgress: prev,
      claimed: false,
      coinsAwarded: 0,
      error: `Maximum of ${SOCIAL_CRATE_MAX_CLAIMS} Social Mystery Crates claimed on this account.`,
    };
  }

  const nowMs = params.nowMs ?? Date.now();
  const remainingMs = getSocialCrateCooldownRemainingMs(growth, nowMs);
  if (remainingMs > 0) {
    return {
      nextProgress: prev,
      claimed: false,
      coinsAwarded: 0,
      error: `Social crate cooldown active. Try again in ${formatCooldownDuration(remainingMs)}.`,
    };
  }

  const nowIso = params.nowIso ?? new Date(nowMs).toISOString();
  const owned = new Set<CatOutfitId>(
    (prev.ownedOutfitIds ?? []).filter((id) => isValidCatOutfitId(id))
  );
  if (prev.professorAccessories) {
    owned.add('professor-set');
  }

  let selectedItem: CatOutfitItem | null = null;
  let rarity: MysteryRarity = 'common';
  let alreadyOwned = false;

  if (params.forcedOutfitId && isValidCatOutfitId(params.forcedOutfitId)) {
    selectedItem = CAT_OUTFIT_CATALOG.find((o) => o.id === params.forcedOutfitId) ?? null;
    if (selectedItem) {
      alreadyOwned = owned.has(selectedItem.id);
      rarity = params.forcedRarity ?? getOutfitRarity(selectedItem.id);
    }
  }

  if (!selectedItem) {
    const roll = rollWeightedMysteryOutfit(Array.from(owned), params.rng);
    if (roll) {
      selectedItem = roll.outfit;
      rarity = roll.rarity;
      alreadyOwned = roll.allAlreadyOwned;
    }
  }

  const baseCoins = params.forcedBonusCoins ?? SOCIAL_CRATE_BONUS_COINS;
  const fallbackCoins = alreadyOwned ? SOCIAL_ALREADY_OWNED_FALLBACK_COINS : 0;
  const totalCoinsAwarded = baseCoins + fallbackCoins;

  let nextEquipped = resolveEffectiveEquippedOutfits(prev);
  let dropRecord: MysteryDropRecord | null = null;

  if (selectedItem) {
    owned.add(selectedItem.id);
    nextEquipped = equipWithSlotCleanly(nextEquipped, selectedItem);
    dropRecord = {
      id: `crate-${nowMs}-${selectedItem.id}`,
      outfitId: selectedItem.id,
      rarity,
      source: 'social-crate',
      claimedAtIso: nowIso,
      bonusCoins: totalCoinsAwarded,
      alreadyOwnedFallbackCoins: fallbackCoins || undefined,
    };
  }

  const claimRecord: SocialClaimRecord = {
    id: `social-${nowMs}-${parsedUrl.postId ?? 'post'}`,
    platform: parsedUrl.platform,
    normalizedUrl: parsedUrl.normalizedUrl,
    claimedAtIso: nowIso,
    mysteryOutfitId: selectedItem?.id ?? null,
    rarity: selectedItem ? rarity : null,
    coinsAwarded: totalCoinsAwarded,
  };

  return {
    nextProgress: {
      ...prev,
      coins: (prev.coins ?? INITIAL_COINS) + totalCoinsAwarded,
      ownedOutfitIds: Array.from(owned),
      equippedOutfitIds: nextEquipped,
      professorAccessories: nextEquipped.includes('professor-set'),
      socialGrowth: {
        ...growth,
        followedOfficialHandle: true,
        lastSocialClaimAtIso: nowIso,
        socialClaims: [...growth.socialClaims, claimRecord].slice(-10),
        lastMysteryDrop: dropRecord ?? growth.lastMysteryDrop,
        mysteryDropHistory: dropRecord
          ? [...growth.mysteryDropHistory, dropRecord].slice(-20)
          : growth.mysteryDropHistory,
      },
    },
    claimed: true,
    dropRecord,
    claimRecord,
    coinsAwarded: totalCoinsAwarded,
  };
}
