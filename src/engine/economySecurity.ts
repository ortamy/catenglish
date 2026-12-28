import { mergeKidsAdventureIds } from '../data/kidsAdventures.ts';
import type { CryptoItemId } from '../types/cryptoStore.ts';
import type {
  ArchipelagoIslandId,
  CatDecorId,
  CatEmoteId,
  CatStateId,
  CatToyId,
  CatWishId,
  LessonCategory,
  PendingMilestoneChest,
  UserProgress,
} from '../types/learning.ts';
import {
  isValidCatDecorId,
  isValidCatEmoteId,
  isValidCatStateId,
  isValidCatToyId,
  isValidCatWishId,
  mergeCatCareStates,
  STARTER_EMOTE_ID,
  STARTER_STATE_ID,
} from './catCareAndCatalogEngine.ts';
import { isValidCatOutfitId } from './catOutfitShopEngine.ts';
import { isValidCryptoItemId } from './cryptoStoreEngine.ts';
import { ISLAND_PUZZLE_SPECS } from './meowlandPuzzlesEngine.ts';
import { SOCIAL_CRATE_MAX_CLAIMS, normalizeReferralCode, sanitizeSocialGrowthState } from './socialGrowthEngine.ts';

export const FIRST_60S_CLAIM_ID = 'first-60s-welcome';
export const GIFT_WELCOME_CLAIM_ID = 'gift-drop-welcome';

export const FIRST_60S_WELCOME_REWARD_COINS = 25;
export const FIRST_60S_WELCOME_REWARD_XP = 20;
export const QUICK_SESSION_DAILY_COINS = 15;
export const QUICK_SESSION_REPEAT_COINS = 5;
export const DAILY_MICRO_DAILY_COINS = 15;
export const DAILY_MICRO_DAILY_XP = 15;
export const DAILY_GAME_SPOTLIGHT_COINS = 15;
export const DAILY_GAME_SPOTLIGHT_XP = 20;
export const MAX_PLAUSIBLE_COIN_BALANCE = 1_000_000;

export type EconomyRewardKind =
  | 'first-60s-welcome'
  | 'quick-session-daily'
  | 'daily-micro-challenge'
  | 'daily-game-spotlight'
  | 'lost-compass-quest'
  | 'island-puzzle-solve'
  | 'gift-drop-welcome'
  | 'meowbound-spin-earned'
  | 'meowbound-run-payout';

export interface EconomyRewardSpec {
  kind: EconomyRewardKind;
  coins: number;
  xp: number;
  category: LessonCategory;
}

export function resolveAuthoritativeRewardSpec(
  kind: EconomyRewardKind,
  claimId: string,
  todayIso: string
): { ok: true; spec: EconomyRewardSpec; normalizedClaimId: string } | { ok: false; error: string } {
  const cleanId = typeof claimId === 'string' ? claimId.trim().slice(0, 64) : '';
  if (kind === 'first-60s-welcome') {
    if (cleanId !== FIRST_60S_CLAIM_ID) {
      return { ok: false, error: 'Invalid claimId for First 60s reward.' };
    }
    return {
      ok: true,
      normalizedClaimId: FIRST_60S_CLAIM_ID,
      spec: {
        kind,
        coins: FIRST_60S_WELCOME_REWARD_COINS,
        xp: FIRST_60S_WELCOME_REWARD_XP,
        category: 'prepositions',
      },
    };
  }

  if (kind === 'quick-session-daily') {
    const expectedId = `quick-session:${todayIso}`;
    if (cleanId !== expectedId) {
      return { ok: false, error: 'Quick Session daily bonus claimId mismatch.' };
    }
    return {
      ok: true,
      normalizedClaimId: expectedId,
      spec: {
        kind,
        coins: QUICK_SESSION_DAILY_COINS,
        xp: 0,
        category: 'fluency',
      },
    };
  }

  if (kind === 'daily-micro-challenge') {
    const expectedId = `daily-micro:${todayIso}`;
    if (cleanId !== expectedId) {
      return { ok: false, error: 'Daily 30s Micro-Challenge claimId mismatch.' };
    }
    return {
      ok: true,
      normalizedClaimId: expectedId,
      spec: {
        kind,
        coins: DAILY_MICRO_DAILY_COINS,
        xp: DAILY_MICRO_DAILY_XP,
        category: 'fluency',
      },
    };
  }

  if (kind === 'daily-game-spotlight') {
    const expectedId = `daily-game:${todayIso}`;
    if (cleanId !== expectedId) {
      return { ok: false, error: 'Daily Game Spotlight claimId mismatch.' };
    }
    return {
      ok: true,
      normalizedClaimId: expectedId,
      spec: {
        kind,
        coins: DAILY_GAME_SPOTLIGHT_COINS,
        xp: DAILY_GAME_SPOTLIGHT_XP,
        category: 'fluency',
      },
    };
  }

  if (kind === 'lost-compass-quest') {
    if (cleanId !== 'lost-compass-compass-atoll') {
      return { ok: false, error: 'Invalid claimId for Lost Compass quest reward.' };
    }
    return {
      ok: true,
      normalizedClaimId: 'lost-compass-compass-atoll',
      spec: {
        kind,
        coins: 60,
        xp: 45,
        category: 'prepositions',
      },
    };
  }

  if (kind === 'island-puzzle-solve') {
    if (!cleanId.startsWith('puzzle:')) {
      return { ok: false, error: 'Invalid claimId for island puzzle reward.' };
    }
    const spec = ISLAND_PUZZLE_SPECS.find((p) => cleanId === `puzzle:${p.id}`);
    if (!spec) {
      return { ok: false, error: 'Unknown island puzzle reward.' };
    }
    return {
      ok: true,
      normalizedClaimId: `puzzle:${spec.id}`,
      spec: {
        kind,
        coins: spec.rewardCoins,
        xp: spec.rewardXp,
        category: 'fluency',
      },
    };
  }

  if (kind === 'gift-drop-welcome') {
    if (cleanId !== GIFT_WELCOME_CLAIM_ID) {
      return { ok: false, error: 'Invalid claimId for gift welcome drop.' };
    }
    return {
      ok: true,
      normalizedClaimId: GIFT_WELCOME_CLAIM_ID,
      spec: {
        kind,
        coins: 15,
        xp: 0,
        category: 'vocabulary',
      },
    };
  }

  if (kind === 'meowbound-spin-earned') {
    if (!cleanId.startsWith('meowbound-spin:')) {
      return { ok: false, error: 'Invalid claimId for earned Meowbound spin.' };
    }
    return {
      ok: true,
      normalizedClaimId: cleanId,
      spec: {
        kind,
        coins: 0, // Spins are earned from 3 hint-free answers, never bought with money/coins
        xp: 0,
        category: 'vocabulary',
      },
    };
  }

  if (kind === 'meowbound-run-payout') {
    if (!cleanId.startsWith('meowbound-run:')) {
      return { ok: false, error: 'Invalid claimId for Meowbound run payout.' };
    }
    return {
      ok: true,
      normalizedClaimId: cleanId,
      spec: {
        kind,
        coins: 10, // Capped earned run bonus; Purrstone/Star Shards tracked separately
        xp: 15,
        category: 'vocabulary',
      },
    };
  }

  return { ok: false, error: 'Unknown reward kind.' };
}

export function normalizeClaimedRewardIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(
    new Set(
      raw
        .filter((item): item is string => typeof item === 'string')
        .map((item) => item.trim().slice(0, 64))
        .filter((item) => item.length > 0)
    )
  ).slice(-250);
}

/**
 * Reconciles client-submitted progress against authoritative server account state.
 * Blocks forged permanent crypto unlocks, duplicate one-time reward claims,
 * forged referral counters, and anomalous unearned coin spikes during /api/auth/sync.
 */
export function reconcileSyncedProgressWithServer(params: {
  clientProgress: UserProgress;
  serverProgress: UserProgress;
  verifiedCryptoItemIds?: readonly CryptoItemId[];
  serverReferralCode: string;
  serverReferredByCode: string | null;
  serverReferralCount: number;
  serverReferralCoinsEarned: number;
  serverReferralMilestonesCompleted?: number;
  serverReferralMilestoneUnlocked?: boolean;
  unseenReferralCoins: number;
}): UserProgress {
  const { clientProgress, serverProgress } = params;

  // 1. Only retain crypto items already owned on server or verified via /api/crypto/verify-tron
  const allowedCryptoSet = new Set<CryptoItemId>(
    [...(serverProgress.ownedCryptoItemIds ?? []), ...(params.verifiedCryptoItemIds ?? [])].filter(
      (id): id is CryptoItemId => isValidCryptoItemId(id)
    )
  );
  const ownedCryptoItemIds = Array.from(allowedCryptoSet);

  const rawLoadout = clientProgress.equippedCryptoLoadout ?? serverProgress.equippedCryptoLoadout;
  const equippedCryptoLoadout = {
    locationId:
      rawLoadout?.locationId && allowedCryptoSet.has(rawLoadout.locationId)
        ? rawLoadout.locationId
        : null,
    trailId:
      rawLoadout?.trailId && allowedCryptoSet.has(rawLoadout.trailId) ? rawLoadout.trailId : null,
    auraId:
      rawLoadout?.auraId && allowedCryptoSet.has(rawLoadout.auraId) ? rawLoadout.auraId : null,
    gambitFlairId:
      rawLoadout?.gambitFlairId && allowedCryptoSet.has(rawLoadout.gambitFlairId)
        ? rawLoadout.gambitFlairId
        : null,
  };

  // 2. Reconcile claimedRewardIds union (never un-claim a one-time reward)
  const serverClaims = normalizeClaimedRewardIds(serverProgress.claimedRewardIds);
  const clientClaims = normalizeClaimedRewardIds(clientProgress.claimedRewardIds);
  const claimedRewardIds = Array.from(new Set([...serverClaims, ...clientClaims]));

  // 3. Reconcile outfits, toys, emotes, and home decor cleanly
  const ownedOutfitIds = Array.from(
    new Set([...(serverProgress.ownedOutfitIds ?? []), ...(clientProgress.ownedOutfitIds ?? [])])
  ).filter((id) => isValidCatOutfitId(id));
  const ownedOutfitSet = new Set(ownedOutfitIds);
  const equippedOutfitIds = Array.from(new Set(clientProgress.equippedOutfitIds ?? [])).filter(
    (id) => ownedOutfitSet.has(id)
  );

  const ownedToyIds = Array.from(
    new Set<CatToyId>([...(serverProgress.ownedToyIds ?? []), ...(clientProgress.ownedToyIds ?? [])])
  ).filter((id) => isValidCatToyId(id));
  const ownedToySet = new Set(ownedToyIds);
  const activeToyId =
    clientProgress.activeToyId && ownedToySet.has(clientProgress.activeToyId)
      ? clientProgress.activeToyId
      : null;

  const ownedEmoteIds = Array.from(
    new Set<CatEmoteId>([
      STARTER_EMOTE_ID,
      ...(serverProgress.ownedEmoteIds ?? []),
      ...(clientProgress.ownedEmoteIds ?? []),
    ])
  ).filter((id) => isValidCatEmoteId(id));

  const ownedDecorIds = Array.from(
    new Set<CatDecorId>([
      ...(serverProgress.ownedDecorIds ?? []),
      ...(clientProgress.ownedDecorIds ?? []),
    ])
  ).filter((id) => isValidCatDecorId(id));
  const ownedDecorSet = new Set(ownedDecorIds);
  const equippedDecorIds = Array.from(new Set(clientProgress.equippedDecorIds ?? [])).filter((id) =>
    ownedDecorSet.has(id)
  );

  const ownedWishIds = Array.from(
    new Set<CatWishId>([
      ...(serverProgress.ownedWishIds ?? []),
      ...(clientProgress.ownedWishIds ?? []),
    ])
  ).filter((id) => isValidCatWishId(id));
  const ownedWishSet = new Set(ownedWishIds);
  const activeWishId =
    clientProgress.activeWishId && ownedWishSet.has(clientProgress.activeWishId)
      ? clientProgress.activeWishId
      : null;

  const ownedStateIds = Array.from(
    new Set<CatStateId>([
      STARTER_STATE_ID,
      ...(serverProgress.ownedStateIds ?? []),
      ...(clientProgress.ownedStateIds ?? []),
    ])
  ).filter((id) => isValidCatStateId(id));
  const ownedStateSet = new Set(ownedStateIds);
  const activeStateId =
    clientProgress.activeStateId && ownedStateSet.has(clientProgress.activeStateId)
      ? clientProgress.activeStateId
      : STARTER_STATE_ID;

  const catCare = mergeCatCareStates(serverProgress.catCare, clientProgress.catCare);

  // 4. Authoritative social growth reconciliation (server wins on referral totals & claims cap)
  const prevGrowth = sanitizeSocialGrowthState(serverProgress.socialGrowth, params.serverReferralCode);
  const clientGrowth = sanitizeSocialGrowthState(
    clientProgress.socialGrowth,
    params.serverReferralCode
  );
  const claimsMap = new Map(prevGrowth.socialClaims.map((c) => [c.normalizedUrl, c] as const));
  for (const c of clientGrowth.socialClaims) {
    if (claimsMap.size < SOCIAL_CRATE_MAX_CLAIMS || claimsMap.has(c.normalizedUrl)) {
      claimsMap.set(c.normalizedUrl, c);
    }
  }

  // 5. Coin tampering guard: allow spending coins freely or earning within plausible XP/activity bounds
  const prevCoins = Math.max(0, Math.round(serverProgress.coins ?? 60));
  const rawClientCoins = Number.isFinite(clientProgress.coins)
    ? Math.max(0, Math.round(clientProgress.coins))
    : prevCoins;
  const prevXp = Math.max(0, Math.round(serverProgress.xp ?? 0));
  const nextXp = Math.max(prevXp, Number.isFinite(clientProgress.xp) ? Math.round(clientProgress.xp) : prevXp);
  const xpDelta = Math.max(0, nextXp - prevXp);
  const maxPlausibleCoinGain = Math.max(300, xpDelta * 3 + 350);
  const clampedClientCoins = Math.min(
    MAX_PLAUSIBLE_COIN_BALANCE,
    rawClientCoins > prevCoins ? Math.min(rawClientCoins, prevCoins + maxPlausibleCoinGain) : rawClientCoins
  );
  const paidCoinsRevision = Number.isSafeInteger(serverProgress.paidCoinsRevision) && (serverProgress.paidCoinsRevision ?? 0)>0
    ? serverProgress.paidCoinsRevision! : 0;
  const clientPaidRevision = clientProgress.paidCoinsRevision ?? 0;
  // A stale client may submit ordinary learning progress, but it cannot overwrite the newer paid balance.
  // A client cannot advance the server-owned revision.
  const finalCoins = Math.min(MAX_PLAUSIBLE_COIN_BALANCE,
    (clientPaidRevision === paidCoinsRevision ? clampedClientCoins : prevCoins) + Math.max(0, params.unseenReferralCoins));

  const completedMiniSceneIds = Array.from(
    new Set([...(serverProgress.completedMiniSceneIds ?? []), ...(clientProgress.completedMiniSceneIds ?? [])])
  ).filter((id): id is string => typeof id === 'string' && id.trim().length > 0);

  const serverMicro = serverProgress.dailyMicroChallenge;
  const clientMicro = clientProgress.dailyMicroChallenge;
  const dailyMicroChallenge =
    serverMicro || clientMicro
      ? {
          lastCompletedDateIso:
            [serverMicro?.lastCompletedDateIso, clientMicro?.lastCompletedDateIso]
              .filter((d): d is string => Boolean(d))
              .sort()
              .pop() ?? null,
          totalCompleted: Math.max(
            serverMicro?.totalCompleted ?? 0,
            clientMicro?.totalCompleted ?? 0
          ),
          streakDays: Math.max(serverMicro?.streakDays ?? 0, clientMicro?.streakDays ?? 0),
          lastCorrect: clientMicro?.lastCorrect ?? serverMicro?.lastCorrect,
        }
      : undefined;

  return {
    ...clientProgress,
    xp: nextXp,
    coins: finalCoins,
    paidCoinsRevision,
    ownedOutfitIds,
    equippedOutfitIds,
    ownedToyIds,
    activeToyId,
    ownedEmoteIds,
    ownedDecorIds,
    equippedDecorIds,
    ownedWishIds,
    activeWishId,
    ownedStateIds,
    activeStateId,
    catCare,
    ownedCryptoItemIds,
    equippedCryptoLoadout,
    claimedRewardIds,
    completedMiniSceneIds,
    kidsAdventureCompletedIds: mergeKidsAdventureIds(serverProgress.kidsAdventureCompletedIds, clientProgress.kidsAdventureCompletedIds),
    dailyMicroChallenge,
    quickSessionsCompleted: Math.max(
      serverProgress.quickSessionsCompleted ?? 0,
      clientProgress.quickSessionsCompleted ?? 0
    ),
    meowthonBestScore: Math.max(
      serverProgress.meowthonBestScore ?? 0,
      clientProgress.meowthonBestScore ?? 0
    ),
    meowthonRunsCompleted: Math.max(
      serverProgress.meowthonRunsCompleted ?? 0,
      clientProgress.meowthonRunsCompleted ?? 0
    ),
    meowlandProgress: clientProgress.meowlandProgress || serverProgress.meowlandProgress
      ? (() => {
          const baseClient = clientProgress.meowlandProgress;
          const baseServer = serverProgress.meowlandProgress;
          const openedChestIds = Array.from(
            new Set([...(baseServer?.openedChestIds ?? []), ...(baseClient?.openedChestIds ?? [])])
          ).filter((id): id is string => typeof id === 'string' && id.trim().length > 0);
          const openedSet = new Set(openedChestIds);
          const pendingMap = new Map<string, PendingMilestoneChest>();
          for (const entry of [
            ...(baseServer?.pendingMilestoneChests ?? []),
            ...(baseClient?.pendingMilestoneChests ?? []),
          ]) {
            if (!entry || typeof entry.sourceKey !== 'string' || !entry.sourceKey) continue;
            if (openedSet.has(entry.sourceKey) || openedSet.has(entry.id)) continue;
            pendingMap.set(entry.sourceKey, entry);
          }
          return {
            ...(baseClient ?? baseServer)!,
            openedChestIds,
            pendingMilestoneChests: Array.from(pendingMap.values()),
            archipelago: {
              currentIslandId:
                baseClient?.archipelago?.currentIslandId ??
                baseServer?.archipelago?.currentIslandId ??
                'lighthouse-port',
              visitedIslandIds: Array.from(
                new Set([
                  'lighthouse-port',
                  ...(baseServer?.archipelago?.visitedIslandIds ?? []),
                  ...(baseClient?.archipelago?.visitedIslandIds ?? []),
                ])
              ) as ArchipelagoIslandId[],
              completedChallengeIds: Array.from(
                new Set([
                  ...(baseServer?.archipelago?.completedChallengeIds ?? []),
                  ...(baseClient?.archipelago?.completedChallengeIds ?? []),
                ])
              ),
              litBeaconIslandIds: Array.from(
                new Set([
                  ...(baseServer?.archipelago?.litBeaconIslandIds ?? []),
                  ...(baseClient?.archipelago?.litBeaconIslandIds ?? []),
                ])
              ) as ArchipelagoIslandId[],
              totalVoyages: Math.max(
                baseServer?.archipelago?.totalVoyages ?? 0,
                baseClient?.archipelago?.totalVoyages ?? 0
              ),
            },
            completedTrialIds: Array.from(
              new Set([
                ...(baseServer?.completedTrialIds ?? []),
                ...(baseClient?.completedTrialIds ?? []),
              ])
            ).filter((id): id is string => typeof id === 'string' && id.trim().length > 0),
            solvedIslandPuzzleIds: Array.from(
              new Set([
                ...(baseServer?.solvedIslandPuzzleIds ?? []),
                ...(baseClient?.solvedIslandPuzzleIds ?? []),
              ])
            ).filter((id): id is string => typeof id === 'string' && id.trim().length > 0),
            trialBestStars: (() => {
              const merged: Record<string, number> = {};
              for (const k of new Set([
                ...Object.keys(baseServer?.trialBestStars ?? {}),
                ...Object.keys(baseClient?.trialBestStars ?? {}),
              ])) {
                const sv = baseServer?.trialBestStars?.[k] ?? 0;
                const cv = baseClient?.trialBestStars?.[k] ?? 0;
                merged[k] = Math.max(0, Math.min(3, Math.round(Math.max(sv, cv))));
              }
              return merged;
            })(),
            dailyPatrolDateIso:
              [baseServer?.dailyPatrolDateIso, baseClient?.dailyPatrolDateIso]
                .filter((d): d is string => Boolean(d))
                .sort()
                .pop() ?? null,
            dailyPatrolCount: Math.max(
              baseServer?.dailyPatrolCount ?? 0,
              baseClient?.dailyPatrolCount ?? 0
            ),
            openSea: (() => {
              const sSea = baseServer?.openSea;
              const cSea = baseClient?.openSea;
              const maxHull = Math.max(
                60,
                Math.min(200, Math.round(Math.max(sSea?.maxHull ?? 100, cSea?.maxHull ?? 100)))
              );
              const hull = Math.max(
                0,
                Math.min(maxHull, Math.round(cSea?.hull ?? sSea?.hull ?? maxHull))
              );
              const markerMap = new Map<
                string,
                NonNullable<NonNullable<typeof sSea>['rematchMarkers']>[number]
              >();
              for (const m of sSea?.rematchMarkers ?? []) markerMap.set(m.id, m);
              for (const m of cSea?.rematchMarkers ?? []) markerMap.set(m.id, m);
              return {
                hull,
                maxHull,
                planks: Math.max(
                  0,
                  Math.min(99, Math.round(Math.max(sSea?.planks ?? 2, cSea?.planks ?? 2)))
                ),
                cargoCapacity: Math.max(
                  4,
                  Math.min(30, Math.round(Math.max(sSea?.cargoCapacity ?? 6, cSea?.cargoCapacity ?? 6)))
                ),
                cardFragments: Math.max(
                  0,
                  Math.min(999, Math.round(Math.max(sSea?.cardFragments ?? 0, cSea?.cardFragments ?? 0)))
                ),
                exploredCells: Array.from(
                  new Set([...(sSea?.exploredCells ?? []), ...(cSea?.exploredCells ?? [])])
                ).slice(0, 400),
                collectedPickupIds: Array.from(
                  new Set([...(sSea?.collectedPickupIds ?? []), ...(cSea?.collectedPickupIds ?? [])])
                ).slice(0, 200),
                clearedEncounterIds: Array.from(
                  new Set([
                    ...(sSea?.clearedEncounterIds ?? []),
                    ...(cSea?.clearedEncounterIds ?? []),
                  ])
                ).slice(0, 100),
                rematchMarkers: Array.from(markerMap.values()).slice(-12),
                lastBoatPos: cSea?.lastBoatPos ?? sSea?.lastBoatPos ?? { x: -12, z: 62, yaw: Math.PI },
              };
            })(),
          };
      })()
      : undefined,
    socialGrowth: {
      ...clientGrowth,
      myReferralCode: params.serverReferralCode,
      referredByCode:
        normalizeReferralCode(params.serverReferredByCode) ??
        prevGrowth.referredByCode ??
        clientGrowth.referredByCode,
      referralCount: params.serverReferralCount,
      referralCoinsEarned: params.serverReferralCoinsEarned,
      referralMilestoneUnlocked: Boolean(
        params.serverReferralMilestoneUnlocked ?? prevGrowth.referralMilestoneUnlocked
      ),
      referralMilestoneUnlockedAtIso:
        prevGrowth.referralMilestoneUnlockedAtIso ?? clientGrowth.referralMilestoneUnlockedAtIso,
      referralMilestonesCompleted: Math.max(
        params.serverReferralMilestonesCompleted ?? 0,
        prevGrowth.referralMilestonesCompleted ?? 0
      ),
      socialClaims: Array.from(claimsMap.values()).slice(-SOCIAL_CRATE_MAX_CLAIMS),
    },
  };
}
