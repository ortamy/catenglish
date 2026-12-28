import { mergeKidsAdventureIds } from '../data/kidsAdventures.ts';
import type { CryptoItemId, CryptoLoadout } from '../types/cryptoStore.ts';
import type { MysteryDropRecord, SocialClaimRecord, SocialGrowthState } from '../types/growth.ts';
import type {
  AgeTrack,
  ArchipelagoIslandId,
  CatDecorId,
  CatEmoteId,
  CatMoodDiaryEntry,
  CatOutfitId,
  CatStateId,
  CatToyId,
  CatWishId,
  DailyActivity,
  LessonCategory,
  LessonRecord,
  MeowlandProgressState,
  PendingMilestoneChest,
  ReviewItem,
  UserProgress,
  VocabCardEntry,
  VocabCardProgress,
  VocabMemoryAnchor,
} from '../types/learning.ts';
import type { GrandWorldDistrictId } from './catTownWorld.ts';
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
import { mergeMoodDiaryEntries } from './catMoodDiaryEngine.ts';
import { isValidCryptoItemId } from './cryptoStoreEngine.ts';
import {
  ACTIVITY_HISTORY_RETENTION_DAYS,
  createDefaultMeowlandProgress,
  evaluateUnlockedBadges,
} from './progressEngine.ts';
import {
  computeShowRussianFlag,
  resolveScaffoldingMode,
  resolveUiLocale,
} from '../i18n/index.ts';
import { sanitizeSocialGrowthState } from './socialGrowthEngine.ts';

function unionStrings(a: readonly string[] | undefined, b: readonly string[] | undefined): string[] {
  return Array.from(
    new Set(
      [...(a ?? []), ...(b ?? [])].filter(
        (item): item is string => typeof item === 'string' && item.trim().length > 0
      )
    )
  );
}

function pickLaterIso(a: string | null | undefined, b: string | null | undefined): string | null {
  const cleanA = typeof a === 'string' && a.trim() ? a.trim() : null;
  const cleanB = typeof b === 'string' && b.trim() ? b.trim() : null;
  if (!cleanA) return cleanB;
  if (!cleanB) return cleanA;
  const msA = Date.parse(cleanA);
  const msB = Date.parse(cleanB);
  if (Number.isFinite(msA) && Number.isFinite(msB)) {
    return msA >= msB ? cleanA : cleanB;
  }
  return cleanA >= cleanB ? cleanA : cleanB;
}

function mergeLessonRecords(
  localRecords: Record<string, LessonRecord> | undefined,
  cloudRecords: Record<string, LessonRecord> | undefined
): Record<string, LessonRecord> {
  const merged: Record<string, LessonRecord> = {};
  const allIds = new Set([
    ...Object.keys(cloudRecords ?? {}),
    ...Object.keys(localRecords ?? {}),
  ]);

  for (const id of allIds) {
    const a = localRecords?.[id];
    const b = cloudRecords?.[id];
    if (a && !b) {
      merged[id] = { ...a, tracksCompleted: [...(a.tracksCompleted ?? [])] };
      continue;
    }
    if (b && !a) {
      merged[id] = { ...b, tracksCompleted: [...(b.tracksCompleted ?? [])] };
      continue;
    }
    if (!a || !b) continue;

    const tracksCompleted = Array.from(
      new Set<AgeTrack>([...(b.tracksCompleted ?? []), ...(a.tracksCompleted ?? [])])
    );
    const newerLastCompleted = pickLaterIso(a.lastCompletedAt, b.lastCompletedAt) ?? '';
    const aIsNewer = newerLastCompleted === a.lastCompletedAt;

    merged[id] = {
      lessonId: a.lessonId || b.lessonId || id,
      completedCount: Math.max(a.completedCount ?? 0, b.completedCount ?? 0),
      bestAccuracy: Math.max(a.bestAccuracy ?? 0, b.bestAccuracy ?? 0),
      firstAttemptAccuracy: Math.max(a.firstAttemptAccuracy ?? 0, b.firstAttemptAccuracy ?? 0),
      xpAwarded: Boolean(a.xpAwarded || b.xpAwarded),
      lastCompletedAt: newerLastCompleted,
      tracksCompleted: tracksCompleted.length > 0 ? tracksCompleted : ['teens'],
      needsReview: aIsNewer ? Boolean(a.needsReview) : Boolean(b.needsReview),
    };
  }

  return merged;
}

function mergeVocabSrs(
  localSrs: Record<string, VocabCardProgress> | undefined,
  cloudSrs: Record<string, VocabCardProgress> | undefined
): Record<string, VocabCardProgress> {
  const merged: Record<string, VocabCardProgress> = {};
  const allIds = new Set([
    ...Object.keys(cloudSrs ?? {}),
    ...Object.keys(localSrs ?? {}),
  ]);

  for (const id of allIds) {
    const a = localSrs?.[id];
    const b = cloudSrs?.[id];
    if (a && !b) {
      merged[id] = { ...a };
      continue;
    }
    if (b && !a) {
      merged[id] = { ...b };
      continue;
    }
    if (!a || !b) continue;

    const newerReviewed = pickLaterIso(a.lastReviewedAt, b.lastReviewedAt);
    const preferA =
      (a.repetitions ?? 0) > (b.repetitions ?? 0) ||
      ((a.repetitions ?? 0) === (b.repetitions ?? 0) && newerReviewed === a.lastReviewedAt);
    const primary = preferA ? a : b;

    merged[id] = {
      ...primary,
      cardId: primary.cardId || id,
      savedManually: Boolean(a.savedManually || b.savedManually),
      flaggedChallenging: Boolean(a.flaggedChallenging || b.flaggedChallenging),
      repetitions: Math.max(a.repetitions ?? 0, b.repetitions ?? 0),
      intervalDays: Math.max(a.intervalDays ?? 0, b.intervalDays ?? 0),
      easeFactor: Math.max(a.easeFactor ?? 2.5, b.easeFactor ?? 2.5),
      lapses: Math.max(a.lapses ?? 0, b.lapses ?? 0),
      lastReviewedAt: newerReviewed,
    };
  }

  return merged;
}

function mergeCustomVocabCards(
  localCards: VocabCardEntry[] | undefined,
  cloudCards: VocabCardEntry[] | undefined
): VocabCardEntry[] {
  const byId = new Map<string, VocabCardEntry>();
  for (const card of [...(cloudCards ?? []), ...(localCards ?? [])]) {
    if (card && typeof card.id === 'string' && card.id) {
      byId.set(card.id, card);
    }
  }
  return Array.from(byId.values());
}

function mergeActivityHistory(
  localHistory: DailyActivity[] | undefined,
  cloudHistory: DailyActivity[] | undefined
): DailyActivity[] {
  const byDate = new Map<string, DailyActivity>();
  for (const entry of [...(cloudHistory ?? []), ...(localHistory ?? [])]) {
    if (!entry || typeof entry.dateIso !== 'string' || !entry.dateIso) continue;
    const prev = byDate.get(entry.dateIso);
    if (!prev) {
      byDate.set(entry.dateIso, {
        dateIso: entry.dateIso,
        xp: Math.max(0, Math.round(entry.xp ?? 0)),
        lessonsCompleted: Math.max(0, Math.round(entry.lessonsCompleted ?? 0)),
      });
    } else {
      byDate.set(entry.dateIso, {
        dateIso: entry.dateIso,
        xp: Math.max(prev.xp, Math.round(entry.xp ?? 0)),
        lessonsCompleted: Math.max(prev.lessonsCompleted, Math.round(entry.lessonsCompleted ?? 0)),
      });
    }
  }

  return Array.from(byDate.values())
    .sort((a, b) => a.dateIso.localeCompare(b.dateIso))
    .slice(-ACTIVITY_HISTORY_RETENTION_DAYS);
}

function mergeReviewQueue(
  localQueue: ReviewItem[] | undefined,
  cloudQueue: ReviewItem[] | undefined
): ReviewItem[] {
  const byId = new Map<string, ReviewItem>();
  for (const item of [...(cloudQueue ?? []), ...(localQueue ?? [])]) {
    if (!item || typeof item.id !== 'string' || !item.id) continue;
    const prev = byId.get(item.id);
    if (!prev) {
      byId.set(item.id, item);
    } else {
      const newerReview = pickLaterIso(prev.lastReviewedAtIso, item.lastReviewedAtIso) ?? undefined;
      const preferNewer = newerReview && newerReview === item.lastReviewedAtIso;
      byId.set(item.id, {
        ...prev,
        ...item,
        timesMissed: Math.max(prev.timesMissed ?? 0, item.timesMissed ?? 0),
        timesResolved: Math.max(prev.timesResolved ?? 0, item.timesResolved ?? 0),
        missedAtIso: pickLaterIso(prev.missedAtIso, item.missedAtIso) ?? item.missedAtIso,
        hesitatedMs:
          Math.max(prev.hesitatedMs ?? 0, item.hesitatedMs ?? 0) || undefined,
        easeFactor: preferNewer
          ? item.easeFactor ?? prev.easeFactor
          : prev.easeFactor ?? item.easeFactor,
        intervalDays: preferNewer
          ? item.intervalDays ?? prev.intervalDays
          : prev.intervalDays ?? item.intervalDays,
        nextReviewDateIso: preferNewer
          ? item.nextReviewDateIso ?? prev.nextReviewDateIso
          : prev.nextReviewDateIso ?? item.nextReviewDateIso,
        lastReviewedAtIso: newerReview,
      });
    }
  }
  return Array.from(byId.values());
}

function mergeMeowlandProgress(
  localMp: MeowlandProgressState | undefined,
  cloudMp: MeowlandProgressState | undefined
): MeowlandProgressState {
  const def = createDefaultMeowlandProgress();
  const a = localMp ?? def;
  const b = cloudMp ?? def;

  const visitedDistrictIds = unionStrings(
    a.cityQuests?.visitedDistrictIds,
    b.cityQuests?.visitedDistrictIds
  ) as GrandWorldDistrictId[];
  if (!visitedDistrictIds.includes('fountain-plaza')) {
    visitedDistrictIds.unshift('fountain-plaza');
  }

  return {
    cityQuests: {
      visitedDistrictIds,
      completedStepIds: unionStrings(
        a.cityQuests?.completedStepIds,
        b.cityQuests?.completedStepIds
      ),
      completedQuestIds: unionStrings(
        a.cityQuests?.completedQuestIds,
        b.cityQuests?.completedQuestIds
      ),
    },
    scavenger: {
      foundTrinketIds: unionStrings(
        a.scavenger?.foundTrinketIds,
        b.scavenger?.foundTrinketIds
      ),
      activeHintTrinketId:
        a.scavenger?.activeHintTrinketId ??
        b.scavenger?.activeHintTrinketId ??
        'trinket-plaza-coin',
      completedAllBonusClaimed: Boolean(
        a.scavenger?.completedAllBonusClaimed || b.scavenger?.completedAllBonusClaimed
      ),
    },
    claimedNpcChoiceKeys: unionStrings(a.claimedNpcChoiceKeys, b.claimedNpcChoiceKeys),
    completedFavorHotspots: unionStrings(a.completedFavorHotspots, b.completedFavorHotspots),
    completedVoiceChallengeIds: unionStrings(
      a.completedVoiceChallengeIds,
      b.completedVoiceChallengeIds
    ),
    completedCityQuestIds: unionStrings(a.completedCityQuestIds, b.completedCityQuestIds),
    openedChestIds: unionStrings(a.openedChestIds, b.openedChestIds),
    pendingMilestoneChests: (() => {
      const openedSet = new Set(unionStrings(a.openedChestIds, b.openedChestIds));
      const map = new Map<string, PendingMilestoneChest>();
      for (const entry of [...(b.pendingMilestoneChests ?? []), ...(a.pendingMilestoneChests ?? [])]) {
        if (!entry || typeof entry.sourceKey !== 'string' || !entry.sourceKey) continue;
        if (openedSet.has(entry.sourceKey) || openedSet.has(entry.id)) continue;
        map.set(entry.sourceKey, entry);
      }
      return Array.from(map.values());
    })(),
    archipelago: (() => {
      const aArch = a.archipelago;
      const bArch = b.archipelago;
      const visitedIslandIds = unionStrings(
        aArch?.visitedIslandIds,
        bArch?.visitedIslandIds
      ) as ArchipelagoIslandId[];
      if (!visitedIslandIds.includes('lighthouse-port')) {
        visitedIslandIds.unshift('lighthouse-port');
      }
      const mergedCurrentIslandId =
        aArch?.currentIslandId ?? bArch?.currentIslandId ?? 'lighthouse-port';
      const mergedIsOnIsland = mergedCurrentIslandId !== 'lighthouse-port';
      return {
        currentIslandId: mergedCurrentIslandId,
        visitedIslandIds,
        completedChallengeIds: unionStrings(
          aArch?.completedChallengeIds,
          bArch?.completedChallengeIds
        ),
        litBeaconIslandIds: unionStrings(
          aArch?.litBeaconIslandIds,
          bArch?.litBeaconIslandIds
        ) as ArchipelagoIslandId[],
        totalVoyages: Math.max(aArch?.totalVoyages ?? 0, bArch?.totalVoyages ?? 0),
        isOnIsland: mergedIsOnIsland,
        currentHarborId: aArch?.currentHarborId ?? bArch?.currentHarborId ?? 'grand-world',
        voyageStatus:
          mergedIsOnIsland
            ? 'boarded'
            : aArch?.voyageStatus === 'returned' || bArch?.voyageStatus === 'returned'
              ? 'returned'
              : 'skipped',
      };
    })(),
    completedTrialIds: unionStrings(a.completedTrialIds, b.completedTrialIds),
    solvedIslandPuzzleIds: unionStrings(a.solvedIslandPuzzleIds, b.solvedIslandPuzzleIds),
    trialBestStars: (() => {
      const merged: Record<string, number> = {};
      for (const key of new Set([
        ...Object.keys(b.trialBestStars ?? {}),
        ...Object.keys(a.trialBestStars ?? {}),
      ])) {
        merged[key] = Math.max(a.trialBestStars?.[key] ?? 0, b.trialBestStars?.[key] ?? 0);
      }
      return merged;
    })(),
    dailyPatrolDateIso:
      pickLaterIso(a.dailyPatrolDateIso ?? undefined, b.dailyPatrolDateIso ?? undefined) ?? null,
    dailyPatrolCount: Math.max(a.dailyPatrolCount ?? 0, b.dailyPatrolCount ?? 0),
    openSea: (() => {
      const sa = a.openSea;
      const sb = b.openSea;
      const maxHull = Math.max(sa?.maxHull ?? 100, sb?.maxHull ?? 100);
      const markerMap = new Map<
        string,
        NonNullable<NonNullable<typeof sa>['rematchMarkers']>[number]
      >();
      for (const m of sb?.rematchMarkers ?? []) markerMap.set(m.id, m);
      for (const m of sa?.rematchMarkers ?? []) markerMap.set(m.id, m);
      return {
        hull: Math.max(0, Math.min(maxHull, sa?.hull ?? sb?.hull ?? maxHull)),
        maxHull,
        planks: Math.max(sa?.planks ?? 2, sb?.planks ?? 2),
        cargoCapacity: Math.max(sa?.cargoCapacity ?? 6, sb?.cargoCapacity ?? 6),
        cardFragments: Math.max(sa?.cardFragments ?? 0, sb?.cardFragments ?? 0),
        exploredCells: Array.from(
          new Set([...(sb?.exploredCells ?? []), ...(sa?.exploredCells ?? [])])
        ),
        collectedPickupIds: Array.from(
          new Set([...(sb?.collectedPickupIds ?? []), ...(sa?.collectedPickupIds ?? [])])
        ),
        clearedEncounterIds: Array.from(
          new Set([...(sb?.clearedEncounterIds ?? []), ...(sa?.clearedEncounterIds ?? [])])
        ),
        rematchMarkers: Array.from(markerMap.values()).slice(-12),
        lastBoatPos: sa?.lastBoatPos ?? sb?.lastBoatPos ?? { x: -12, z: 62, yaw: Math.PI },
      };
    })(),
  };
}

function mergeSocialGrowth(
  localRaw: SocialGrowthState | undefined,
  cloudRaw: SocialGrowthState | undefined
): SocialGrowthState {
  const cloud = sanitizeSocialGrowthState(cloudRaw);
  const local = sanitizeSocialGrowthState(localRaw, cloud.myReferralCode);

  const dropMap = new Map<string, MysteryDropRecord>();
  for (const drop of [...cloud.mysteryDropHistory, ...local.mysteryDropHistory]) {
    dropMap.set(drop.id, drop);
  }
  const mergedDrops = Array.from(dropMap.values())
    .sort((a, b) => a.claimedAtIso.localeCompare(b.claimedAtIso))
    .slice(-20);

  const claimMap = new Map<string, SocialClaimRecord>();
  for (const claim of [...cloud.socialClaims, ...local.socialClaims]) {
    claimMap.set(claim.normalizedUrl, claim);
  }
  const mergedClaims = Array.from(claimMap.values())
    .sort((a, b) => a.claimedAtIso.localeCompare(b.claimedAtIso))
    .slice(-10);

  const lastSocialClaimAtIso =
    pickLaterIso(local.lastSocialClaimAtIso, cloud.lastSocialClaimAtIso) ??
    mergedClaims[mergedClaims.length - 1]?.claimedAtIso ??
    null;

  return {
    myReferralCode: cloud.myReferralCode || local.myReferralCode,
    incomingRefCode: cloud.incomingRefCode ?? local.incomingRefCode,
    referredByCode: cloud.referredByCode ?? local.referredByCode,
    referralActivatedAtIso: pickLaterIso(
      local.referralActivatedAtIso,
      cloud.referralActivatedAtIso
    ),
    referralMilestoneUnlocked: Boolean(
      local.referralMilestoneUnlocked || cloud.referralMilestoneUnlocked
    ),
    referralMilestoneUnlockedAtIso: pickLaterIso(
      local.referralMilestoneUnlockedAtIso,
      cloud.referralMilestoneUnlockedAtIso
    ),
    referralMilestonesCompleted: Math.max(
      local.referralMilestonesCompleted ?? 0,
      cloud.referralMilestonesCompleted ?? 0
    ),
    giftDropClaimed: Boolean(local.giftDropClaimed || cloud.giftDropClaimed),
    referralCount: Math.max(local.referralCount, cloud.referralCount),
    referralCoinsEarned: Math.max(local.referralCoinsEarned, cloud.referralCoinsEarned),
    lastMysteryDrop:
      mergedDrops[mergedDrops.length - 1] ??
      cloud.lastMysteryDrop ??
      local.lastMysteryDrop,
    mysteryDropHistory: mergedDrops,
    socialClaims: mergedClaims,
    followedOfficialHandle: Boolean(
      local.followedOfficialHandle || cloud.followedOfficialHandle
    ),
    lastSocialClaimAtIso,
  };
}

/**
 * Non-destructive union-merge of local guest progress and cloud account progress.
 * Never wipes earned XP, coins, streaks, completed lessons, outfits, vocab cards,
 * badges, or Meowland progress on login or multi-device reload.
 */
export function mergeUserProgress(
  local: UserProgress,
  cloud: UserProgress
): UserProgress {
  const cloudPrimary = (cloud.xp ?? 0) > (local.xp ?? 0);
  const primary = cloudPrimary ? cloud : local;
  const secondary = cloudPrimary ? local : cloud;

  const ownedOutfitIds = Array.from(
    new Set<CatOutfitId>([
      ...(cloud.ownedOutfitIds ?? []),
      ...(local.ownedOutfitIds ?? []),
      ...(cloud.professorAccessories || local.professorAccessories
        ? (['professor-set'] as CatOutfitId[])
        : []),
    ])
  ).filter((id) => isValidCatOutfitId(id));

  const ownedOutfitSet = new Set<CatOutfitId>(ownedOutfitIds);
  const preferredEquipped =
    (local.equippedOutfitIds?.length ?? 0) > 0
      ? local.equippedOutfitIds
      : cloud.equippedOutfitIds ?? [];
  const equippedOutfitIds = Array.from(new Set(preferredEquipped)).filter((id) =>
    ownedOutfitSet.has(id)
  );

  const ownedToyIds = Array.from(
    new Set<CatToyId>([...(cloud.ownedToyIds ?? []), ...(local.ownedToyIds ?? [])])
  ).filter((id) => isValidCatToyId(id));
  const ownedToySet = new Set<CatToyId>(ownedToyIds);
  const candidateActiveToy = local.activeToyId ?? cloud.activeToyId ?? null;
  const activeToyId =
    candidateActiveToy && ownedToySet.has(candidateActiveToy) ? candidateActiveToy : null;

  const ownedEmoteIds = Array.from(
    new Set<CatEmoteId>([
      STARTER_EMOTE_ID,
      ...(cloud.ownedEmoteIds ?? []),
      ...(local.ownedEmoteIds ?? []),
    ])
  ).filter((id) => isValidCatEmoteId(id));

  const ownedDecorIds = Array.from(
    new Set<CatDecorId>([...(cloud.ownedDecorIds ?? []), ...(local.ownedDecorIds ?? [])])
  ).filter((id) => isValidCatDecorId(id));
  const ownedDecorSet = new Set<CatDecorId>(ownedDecorIds);
  const preferredEquippedDecor =
    (local.equippedDecorIds?.length ?? 0) > 0
      ? local.equippedDecorIds
      : cloud.equippedDecorIds ?? [];
  const equippedDecorIds = Array.from(new Set(preferredEquippedDecor)).filter((id) =>
    ownedDecorSet.has(id)
  );

  const ownedWishIds = Array.from(
    new Set<CatWishId>([...(cloud.ownedWishIds ?? []), ...(local.ownedWishIds ?? [])])
  ).filter((id) => isValidCatWishId(id));
  const ownedWishSet = new Set<CatWishId>(ownedWishIds);
  const candidateActiveWish = local.activeWishId ?? cloud.activeWishId ?? null;
  const activeWishId =
    candidateActiveWish && ownedWishSet.has(candidateActiveWish) ? candidateActiveWish : null;

  const ownedStateIds = Array.from(
    new Set<CatStateId>([
      STARTER_STATE_ID,
      ...(cloud.ownedStateIds ?? []),
      ...(local.ownedStateIds ?? []),
    ])
  ).filter((id) => isValidCatStateId(id));
  const ownedStateSet = new Set<CatStateId>(ownedStateIds);
  const candidateActiveState = local.activeStateId ?? cloud.activeStateId ?? STARTER_STATE_ID;
  const activeStateId =
    candidateActiveState && ownedStateSet.has(candidateActiveState)
      ? candidateActiveState
      : STARTER_STATE_ID;

  const ownedCryptoItemIds = Array.from(
    new Set<CryptoItemId>([
      ...(cloud.ownedCryptoItemIds ?? []),
      ...(local.ownedCryptoItemIds ?? []),
    ])
  ).filter((id) => isValidCryptoItemId(id));

  const cryptoOwnedSet = new Set<CryptoItemId>(ownedCryptoItemIds);
  const rawLoadout = local.equippedCryptoLoadout ?? cloud.equippedCryptoLoadout;
  const equippedCryptoLoadout: CryptoLoadout = {
    locationId:
      rawLoadout?.locationId && cryptoOwnedSet.has(rawLoadout.locationId)
        ? rawLoadout.locationId
        : cloud.equippedCryptoLoadout?.locationId ?? null,
    trailId:
      rawLoadout?.trailId && cryptoOwnedSet.has(rawLoadout.trailId)
        ? rawLoadout.trailId
        : cloud.equippedCryptoLoadout?.trailId ?? null,
    auraId:
      rawLoadout?.auraId && cryptoOwnedSet.has(rawLoadout.auraId)
        ? rawLoadout.auraId
        : cloud.equippedCryptoLoadout?.auraId ?? null,
    gambitFlairId:
      rawLoadout?.gambitFlairId && cryptoOwnedSet.has(rawLoadout.gambitFlairId)
        ? rawLoadout.gambitFlairId
        : cloud.equippedCryptoLoadout?.gambitFlairId ?? null,
  };

  const categoryXp = { ...(cloud.categoryXp ?? {}), ...(local.categoryXp ?? {}) } as Record<
    LessonCategory,
    number
  >;
  for (const key of new Set([
    ...Object.keys(cloud.categoryXp ?? {}),
    ...Object.keys(local.categoryXp ?? {}),
  ]) as Set<LessonCategory>) {
    categoryXp[key] = Math.max(local.categoryXp?.[key] ?? 0, cloud.categoryXp?.[key] ?? 0);
  }

  const mistakeCountsByTag: Record<string, number> = {};
  for (const tag of new Set([
    ...Object.keys(cloud.mistakeCountsByTag ?? {}),
    ...Object.keys(local.mistakeCountsByTag ?? {}),
  ])) {
    mistakeCountsByTag[tag] = Math.max(
      local.mistakeCountsByTag?.[tag] ?? 0,
      cloud.mistakeCountsByTag?.[tag] ?? 0
    );
  }

  const lastActiveDateIso = pickLaterIso(local.lastActiveDateIso, cloud.lastActiveDateIso);
  let todayXp = 0;
  if (lastActiveDateIso) {
    if (local.lastActiveDateIso === lastActiveDateIso && cloud.lastActiveDateIso === lastActiveDateIso) {
      todayXp = Math.max(local.todayXp ?? 0, cloud.todayXp ?? 0);
    } else if (local.lastActiveDateIso === lastActiveDateIso) {
      todayXp = local.todayXp ?? 0;
    } else {
      todayXp = cloud.todayXp ?? 0;
    }
  } else {
    todayXp = Math.max(local.todayXp ?? 0, cloud.todayXp ?? 0);
  }

  const totalCorrectAnswers = Math.max(
    local.totalCorrectAnswers ?? 0,
    cloud.totalCorrectAnswers ?? 0
  );
  const totalAnswers = Math.max(
    totalCorrectAnswers,
    local.totalAnswers ?? 0,
    cloud.totalAnswers ?? 0
  );
  const firstAttemptCorrect = Math.max(
    local.firstAttemptCorrect ?? 0,
    cloud.firstAttemptCorrect ?? 0
  );
  const firstAttemptTotal = Math.max(
    firstAttemptCorrect,
    local.firstAttemptTotal ?? 0,
    cloud.firstAttemptTotal ?? 0
  );

  const memoryAnchorsByCardId: Record<string, VocabMemoryAnchor> = {
    ...(cloud.memoryAnchorsByCardId ?? {}),
    ...(local.memoryAnchorsByCardId ?? {}),
  };

  let moodDiary: CatMoodDiaryEntry[] = [...(cloud.moodDiary ?? [])];
  for (const entry of local.moodDiary ?? []) {
    if (entry && entry.id) {
      moodDiary = mergeMoodDiaryEntries(moodDiary, entry);
    }
  }

  const mergedBase: UserProgress = {
    ...primary,
    track: local.onboardingConfirmed
      ? local.track
      : cloud.onboardingConfirmed
        ? cloud.track
        : primary.track,
    onboardingConfirmed: Boolean(local.onboardingConfirmed || cloud.onboardingConfirmed),
    preferredCefrLevel:
      local.preferredCefrLevel ?? cloud.preferredCefrLevel ?? secondary.preferredCefrLevel,
    learnerFor:
      local.learnerFor && local.learnerFor !== 'skipped'
        ? local.learnerFor
        : cloud.learnerFor && cloud.learnerFor !== 'skipped'
          ? cloud.learnerFor
          : local.learnerFor ?? cloud.learnerFor,
    mainLearningGoal:
      local.mainLearningGoal && local.mainLearningGoal !== 'skipped'
        ? local.mainLearningGoal
        : cloud.mainLearningGoal && cloud.mainLearningGoal !== 'skipped'
          ? cloud.mainLearningGoal
          : local.mainLearningGoal ?? cloud.mainLearningGoal,
    xp: Math.max(local.xp ?? 0, cloud.xp ?? 0),
    coins: (cloud.paidCoinsRevision ?? 0)>0 ? cloud.coins : Math.max(local.coins ?? 0, cloud.coins ?? 0),
    paidCoinsRevision: cloud.paidCoinsRevision ?? 0,
    streakDays: Math.max(local.streakDays ?? 0, cloud.streakDays ?? 0),
    lastActiveDateIso,
    lastDailyGoalCoinDateIso: pickLaterIso(
      local.lastDailyGoalCoinDateIso,
      cloud.lastDailyGoalCoinDateIso
    ),
    dailyGoalXp: local.dailyGoalXp || cloud.dailyGoalXp || 60,
    todayXp,
    soundEnabled: local.soundEnabled ?? cloud.soundEnabled ?? true,
    voiceEnabled: local.voiceEnabled ?? cloud.voiceEnabled ?? true,
    catMeowVolume: local.catMeowVolume ?? cloud.catMeowVolume ?? 1.0,
    uiChirpVolume: local.uiChirpVolume ?? cloud.uiChirpVolume ?? 1.0,
    speechVolume: local.speechVolume ?? cloud.speechVolume ?? 1.0,
    professorAccessories: Boolean(
      local.professorAccessories ||
        cloud.professorAccessories ||
        equippedOutfitIds.includes('professor-set')
    ),
    activeCatPersona: primary.activeCatPersona ?? 'classic',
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
    catCare: mergeCatCareStates(local.catCare, cloud.catCare),
    ownedCryptoItemIds,
    equippedCryptoLoadout,
    profileTitle: cloud.profileTitle || local.profileTitle,
    profileBio: (cloud.profileBio || local.profileBio || '').trim(),
    ...(() => {
      const hasLocalLocale =
        local.uiLocale !== undefined || local.showRussian === true;
      const uiLocale = hasLocalLocale
        ? resolveUiLocale(local)
        : resolveUiLocale(cloud);
      const scaffoldingMode =
        local.scaffoldingMode !== undefined
          ? resolveScaffoldingMode(local)
          : resolveScaffoldingMode(cloud);
      const showRussian = computeShowRussianFlag(uiLocale, scaffoldingMode);
      return { uiLocale, scaffoldingMode, showRussian };
    })(),
    reducedMotion: Boolean(local.reducedMotion ?? cloud.reducedMotion),
    staticSceneMode: Boolean(local.staticSceneMode ?? cloud.staticSceneMode),
    sleuthpawyTouchJoystick: Boolean(
      local.sleuthpawyTouchJoystick ?? cloud.sleuthpawyTouchJoystick
    ),
    aiProviderConfig: local.aiProviderConfig ?? cloud.aiProviderConfig,
    talkDifficultyPreference:
      local.talkDifficultyPreference ?? cloud.talkDifficultyPreference ?? 'auto',
    lessonRecords: mergeLessonRecords(local.lessonRecords, cloud.lessonRecords),
    solvedDetectiveIds: unionStrings(local.solvedDetectiveIds, cloud.solvedDetectiveIds),
    sleuthpawyPracticeSolvedIds: unionStrings(
      local.sleuthpawyPracticeSolvedIds,
      cloud.sleuthpawyPracticeSolvedIds
    ),
    solvedPuzzleIds: unionStrings(local.solvedPuzzleIds, cloud.solvedPuzzleIds),
    kidsAlphabetLetters: unionStrings(local.kidsAlphabetLetters, cloud.kidsAlphabetLetters),
    kidsAlphabetWords: unionStrings(local.kidsAlphabetWords, cloud.kidsAlphabetWords),
    townCompletedChallengeIds: unionStrings(
      local.townCompletedChallengeIds,
      cloud.townCompletedChallengeIds
    ).filter((id) => !id.startsWith('gw-') && !id.startsWith('vc-')),
    townVisitedLandmarks: unionStrings(
      local.townVisitedLandmarks,
      cloud.townVisitedLandmarks
    ),
    townActivityCount: Math.max(local.townActivityCount ?? 0, cloud.townActivityCount ?? 0),
    meowlandProgress: mergeMeowlandProgress(local.meowlandProgress, cloud.meowlandProgress),
    talkCompletedTaskIds: unionStrings(
      local.talkCompletedTaskIds,
      cloud.talkCompletedTaskIds
    ),
    completedCinemaEpisodeIds: unionStrings(
      local.completedCinemaEpisodeIds,
      cloud.completedCinemaEpisodeIds
    ),
    gambitBestScore: Math.max(local.gambitBestScore ?? 0, cloud.gambitBestScore ?? 0),
    gambitRunsCompleted: Math.max(
      local.gambitRunsCompleted ?? 0,
      cloud.gambitRunsCompleted ?? 0
    ),
    gambitRunsWon: Math.max(local.gambitRunsWon ?? 0, cloud.gambitRunsWon ?? 0),
    meowthonBestScore: Math.max(local.meowthonBestScore ?? 0, cloud.meowthonBestScore ?? 0),
    meowthonRunsCompleted: Math.max(
      local.meowthonRunsCompleted ?? 0,
      cloud.meowthonRunsCompleted ?? 0
    ),
    vocabSrs: mergeVocabSrs(local.vocabSrs, cloud.vocabSrs),
    customVocabCards: mergeCustomVocabCards(local.customVocabCards, cloud.customVocabCards),
    memoryAnchorsByCardId,
    categoryXp,
    mistakeCountsByTag,
    reviewQueue: mergeReviewQueue(local.reviewQueue, cloud.reviewQueue),
    unlockedBadgeIds: unionStrings(local.unlockedBadgeIds, cloud.unlockedBadgeIds),
    activityHistory: mergeActivityHistory(local.activityHistory, cloud.activityHistory),
    moodDiary,
    morningLessonsCount: Math.max(
      local.morningLessonsCount ?? 0,
      cloud.morningLessonsCount ?? 0
    ),
    spatialQuizStats: {
      totalAnswered: Math.max(
        local.spatialQuizStats?.totalAnswered ?? 0,
        cloud.spatialQuizStats?.totalAnswered ?? 0
      ),
      totalCorrect: Math.max(
        local.spatialQuizStats?.totalCorrect ?? 0,
        cloud.spatialQuizStats?.totalCorrect ?? 0
      ),
      bestStreak: Math.max(
        local.spatialQuizStats?.bestStreak ?? 0,
        cloud.spatialQuizStats?.bestStreak ?? 0
      ),
      currentStreak: Math.max(
        local.spatialQuizStats?.currentStreak ?? 0,
        cloud.spatialQuizStats?.currentStreak ?? 0
      ),
    },
    firstAttemptCorrect,
    firstAttemptTotal,
    totalCorrectAnswers,
    totalAnswers,
    socialGrowth: mergeSocialGrowth(local.socialGrowth, cloud.socialGrowth),
    first60sOnboarding:
      local.first60sOnboarding?.completed || cloud.first60sOnboarding?.completed
        ? {
            completed: true,
            completedAtIso: pickLaterIso(
              local.first60sOnboarding?.completedAtIso,
              cloud.first60sOnboarding?.completedAtIso
            ),
            calibratedLevel:
              local.first60sOnboarding?.calibratedLevel ??
              cloud.first60sOnboarding?.calibratedLevel ??
              null,
            rewardClaimed: Boolean(
              local.first60sOnboarding?.rewardClaimed || cloud.first60sOnboarding?.rewardClaimed
            ),
            rewardCoinsAwarded: Math.max(
              local.first60sOnboarding?.rewardCoinsAwarded ?? 0,
              cloud.first60sOnboarding?.rewardCoinsAwarded ?? 0
            ),
            selectedPromptsCount: Math.max(
              local.first60sOnboarding?.selectedPromptsCount ?? 0,
              cloud.first60sOnboarding?.selectedPromptsCount ?? 0
            ),
            skipped: Boolean(
              local.first60sOnboarding?.skipped && cloud.first60sOnboarding?.skipped !== false
            ),
          }
        : undefined,
    claimedRewardIds: unionStrings(local.claimedRewardIds, cloud.claimedRewardIds),
    kidsAdventureCompletedIds: mergeKidsAdventureIds(local.kidsAdventureCompletedIds, cloud.kidsAdventureCompletedIds),
    completedMiniSceneIds: unionStrings(
      local.completedMiniSceneIds,
      cloud.completedMiniSceneIds
    ),
    dailyMicroChallenge:
      local.dailyMicroChallenge || cloud.dailyMicroChallenge
        ? {
            lastCompletedDateIso: pickLaterIso(
              local.dailyMicroChallenge?.lastCompletedDateIso,
              cloud.dailyMicroChallenge?.lastCompletedDateIso
            ),
            totalCompleted: Math.max(
              local.dailyMicroChallenge?.totalCompleted ?? 0,
              cloud.dailyMicroChallenge?.totalCompleted ?? 0
            ),
            streakDays: Math.max(
              local.dailyMicroChallenge?.streakDays ?? 0,
              cloud.dailyMicroChallenge?.streakDays ?? 0
            ),
            lastCorrect:
              local.dailyMicroChallenge?.lastCorrect ?? cloud.dailyMicroChallenge?.lastCorrect,
          }
        : undefined,
    quickSessionsCompleted: Math.max(
      local.quickSessionsCompleted ?? 0,
      cloud.quickSessionsCompleted ?? 0
    ),
    lastQuickSessionDateIso: pickLaterIso(
      local.lastQuickSessionDateIso,
      cloud.lastQuickSessionDateIso
    ),
  };

  const newlyUnlocked = evaluateUnlockedBadges(mergedBase);
  return {
    ...mergedBase,
    unlockedBadgeIds: unionStrings(mergedBase.unlockedBadgeIds, newlyUnlocked),
  };
}
