import type { CatOutfitId } from './learning.ts';

export type MysteryRarity = 'common' | 'rare' | 'epic' | 'legendary';

export type MysteryDropSource = 'referral-gift' | 'social-crate';

export interface MysteryDropRecord {
  id: string;
  outfitId: CatOutfitId;
  rarity: MysteryRarity;
  source: MysteryDropSource;
  claimedAtIso: string;
  bonusCoins: number;
  alreadyOwnedFallbackCoins?: number;
}

export type SocialPlatform = 'x' | 'threads';

export interface SocialClaimRecord {
  id: string;
  platform: SocialPlatform;
  normalizedUrl: string;
  claimedAtIso: string;
  mysteryOutfitId: CatOutfitId | null;
  rarity: MysteryRarity | null;
  coinsAwarded: number;
}

export interface SocialGrowthState {
  myReferralCode: string;
  incomingRefCode: string | null;
  referredByCode: string | null;
  referralActivatedAtIso: string | null;
  giftDropClaimed: boolean;
  referralCount: number;
  referralCoinsEarned: number;
  referralMilestoneUnlocked?: boolean;
  referralMilestoneUnlockedAtIso?: string | null;
  referralMilestonesCompleted?: number;
  lastMysteryDrop: MysteryDropRecord | null;
  mysteryDropHistory: MysteryDropRecord[];
  socialClaims: SocialClaimRecord[];
  followedOfficialHandle: boolean;
  lastSocialClaimAtIso: string | null;
}

export interface GrowthStatusResponse {
  ok: boolean;
  referralCode: string;
  referredByCode: string | null;
  referralCount: number;
  referralCoinsEarned: number;
  referralMilestonesCompleted?: number;
  referralMilestoneUnlocked?: boolean;
  socialClaimsCount: number;
  maxSocialClaims: number;
  cooldownRemainingMs: number;
  nextEligibleAtIso: string | null;
}

export interface ClaimSocialCrateServerResponse {
  ok: boolean;
  error?: string;
  platform?: SocialPlatform;
  normalizedUrl?: string;
  mysteryOutfitId?: CatOutfitId | null;
  rarity?: MysteryRarity | null;
  bonusCoins?: number;
  alreadyOwnedFallbackCoins?: number;
  claimedAtIso?: string;
  nextEligibleAtIso?: string;
  cooldownRemainingMs?: number;
}
