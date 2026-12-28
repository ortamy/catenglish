import { mergeKidsAdventureIds } from '../data/kidsAdventures.ts';
import {
  isValidCatDecorId,
  isValidCatEmoteId,
  isValidCatStateId,
  isValidCatToyId,
  isValidCatWishId,
  resolveOwnedEmoteIds,
  resolveOwnedStateIds,
  sanitizeCatCareState,
} from './catCareAndCatalogEngine';
import { isValidCatOutfitId } from './catOutfitShopEngine';
import type { GrandWorldDistrictId } from './catTownWorld';
import { isValidCryptoItemId } from './cryptoStoreEngine';
import { clampAudioVolume, createInitialProgress, DEFAULT_AI_PROVIDER_CONFIG, getTodayIso } from './progressEngine';
import { sanitizeSocialGrowthState } from './socialGrowthEngine';
import {
  computeShowRussianFlag,
  sanitizeScaffoldingMode,
  sanitizeUiLocale,
} from '../i18n/index.ts';
import type {
  AiProviderConfig,
  ArchipelagoIslandId,
  CatDecorId,
  CatEmoteId,
  CatStateId,
  CatToyId,
  CatWishId,
  MeowlandChestKind,
  PendingMilestoneChest,
  TalkDifficultyPreference,
  UserProgress,
} from '../types/learning';

const STORAGE_KEY = 'catenglish_progress_v2';
const LEGACY_KEY = 'catenglish_progress_v1';
const LANDING_VISITED_KEY = 'catenglish_landing_visited_v1';

// Only select an account scope after the server has authenticated that account.
export function accountProgressScope(account: { email: string; playerId: string }): string {
  return `catenglish_account_progress_v1:${encodeURIComponent(account.email.trim().toLowerCase())}:${encodeURIComponent(account.playerId)}`;
}

export function hasAccountProgress(scope: string): boolean {
  try { return typeof window !== 'undefined' && window.localStorage.getItem(scope) !== null; } catch { return false; }
}

export function loadProgress(scope?: string): UserProgress {
  if (typeof window === 'undefined') {
    return createInitialProgress('teens');
  }
  try {
    const raw =
      scope ? window.localStorage.getItem(scope) : (window.localStorage.getItem(STORAGE_KEY) ?? window.localStorage.getItem(LEGACY_KEY));
    if (!raw) {
      return createInitialProgress('teens');
    }
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    const base = createInitialProgress(parsed.track ?? 'teens');

    // Migrate legacy lesson records cleanly if missing new fields
    const migratedRecords: UserProgress['lessonRecords'] = {};
    if (parsed.lessonRecords) {
      for (const [id, rec] of Object.entries(parsed.lessonRecords)) {
        migratedRecords[id] = {
          lessonId: rec.lessonId ?? id,
          completedCount: rec.completedCount ?? 1,
          bestAccuracy: rec.bestAccuracy ?? 100,
          firstAttemptAccuracy: rec.firstAttemptAccuracy ?? rec.bestAccuracy ?? 100,
          xpAwarded: rec.xpAwarded ?? true,
          lastCompletedAt: rec.lastCompletedAt ?? base.lastActiveDateIso ?? '',
          tracksCompleted: Array.isArray(rec.tracksCompleted) ? rec.tracksCompleted : ['teens'],
          needsReview: rec.needsReview ?? false,
        };
      }
    }

    return {
      ...base,
      ...parsed,
      catMeowVolume: clampAudioVolume(parsed.catMeowVolume, 1.0),
      uiChirpVolume: clampAudioVolume(parsed.uiChirpVolume, 1.0),
      speechVolume: clampAudioVolume(parsed.speechVolume, 1.0),
      lessonRecords: migratedRecords,
      kidsAdventureCompletedIds: mergeKidsAdventureIds(parsed.kidsAdventureCompletedIds),
      solvedDetectiveIds: Array.isArray(parsed.solvedDetectiveIds)
        ? parsed.solvedDetectiveIds
        : [],
      sleuthpawyPracticeSolvedIds: Array.isArray(parsed.sleuthpawyPracticeSolvedIds)
        ? parsed.sleuthpawyPracticeSolvedIds
        : [],
      solvedPuzzleIds: Array.isArray(parsed.solvedPuzzleIds)
        ? parsed.solvedPuzzleIds
        : [],
      kidsAlphabetLetters: Array.isArray(parsed.kidsAlphabetLetters)
        ? parsed.kidsAlphabetLetters
        : [],
      kidsAlphabetWords: Array.isArray(parsed.kidsAlphabetWords)
        ? parsed.kidsAlphabetWords
        : [],
      vocabSrs:
        parsed.vocabSrs && typeof parsed.vocabSrs === 'object' && !Array.isArray(parsed.vocabSrs)
          ? parsed.vocabSrs
          : {},
      customVocabCards: Array.isArray(parsed.customVocabCards)
        ? parsed.customVocabCards.filter(
            (card) =>
              Boolean(card) &&
              typeof card === 'object' &&
              typeof card.id === 'string' &&
              typeof card.word === 'string' &&
              typeof card.meaning === 'string'
          )
        : [],
      memoryAnchorsByCardId:
        parsed.memoryAnchorsByCardId &&
        typeof parsed.memoryAnchorsByCardId === 'object' &&
        !Array.isArray(parsed.memoryAnchorsByCardId)
          ? parsed.memoryAnchorsByCardId
          : {},
      categoryXp: { ...base.categoryXp, ...(parsed.categoryXp ?? {}) },
      mistakeCountsByTag: {
        ...base.mistakeCountsByTag,
        ...(parsed.mistakeCountsByTag ?? {}),
      },
      reviewQueue: Array.isArray(parsed.reviewQueue) ? parsed.reviewQueue : [],
      unlockedBadgeIds: Array.isArray(parsed.unlockedBadgeIds)
        ? parsed.unlockedBadgeIds
        : base.unlockedBadgeIds,
      activityHistory:
        Array.isArray(parsed.activityHistory) && parsed.activityHistory.length > 0
          ? parsed.activityHistory
          : base.activityHistory,
      moodDiary: Array.isArray(parsed.moodDiary) ? parsed.moodDiary : base.moodDiary,
      morningLessonsCount:
        typeof parsed.morningLessonsCount === 'number' && parsed.morningLessonsCount >= 0
          ? parsed.morningLessonsCount
          : base.morningLessonsCount,
      spatialQuizStats:
        parsed.spatialQuizStats &&
        typeof parsed.spatialQuizStats === 'object' &&
        !Array.isArray(parsed.spatialQuizStats)
          ? {
              totalAnswered: Math.max(0, Number(parsed.spatialQuizStats.totalAnswered) || 0),
              totalCorrect: Math.max(0, Number(parsed.spatialQuizStats.totalCorrect) || 0),
              currentStreak: Math.max(0, Number(parsed.spatialQuizStats.currentStreak) || 0),
              bestStreak: Math.max(0, Number(parsed.spatialQuizStats.bestStreak) || 0),
            }
          : base.spatialQuizStats,
      firstAttemptCorrect:
        parsed.firstAttemptCorrect ?? parsed.totalCorrectAnswers ?? 0,
      firstAttemptTotal: parsed.firstAttemptTotal ?? parsed.totalAnswers ?? 0,
      coins:
        typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) && parsed.coins >= 0
          ? Math.round(parsed.coins)
          : base.coins,
      activeCatPersona:
        parsed.activeCatPersona === 'pink-teacher' ? 'pink-teacher' : 'classic',
      ownedOutfitIds: Array.isArray(parsed.ownedOutfitIds)
        ? parsed.ownedOutfitIds.filter((id): id is UserProgress['ownedOutfitIds'][number] =>
            typeof id === 'string' && isValidCatOutfitId(id)
          )
        : parsed.professorAccessories
          ? ['professor-set']
          : [],
      equippedOutfitIds: (Array.isArray(parsed.equippedOutfitIds)
        ? parsed.equippedOutfitIds
        : parsed.professorAccessories
          ? ['professor-set']
          : []
      ).filter(
        (id): id is UserProgress['equippedOutfitIds'][number] =>
          typeof id === 'string' && isValidCatOutfitId(id)
      ),
      ownedToyIds: Array.isArray(parsed.ownedToyIds)
        ? Array.from(new Set(parsed.ownedToyIds.filter((id): id is CatToyId => isValidCatToyId(id))))
        : [],
      activeToyId: isValidCatToyId(parsed.activeToyId) ? parsed.activeToyId : null,
      ownedEmoteIds: resolveOwnedEmoteIds({
        ownedEmoteIds: Array.isArray(parsed.ownedEmoteIds)
          ? parsed.ownedEmoteIds.filter((id): id is CatEmoteId => isValidCatEmoteId(id))
          : [],
      }),
      ownedDecorIds: Array.isArray(parsed.ownedDecorIds)
        ? Array.from(new Set(parsed.ownedDecorIds.filter((id): id is CatDecorId => isValidCatDecorId(id))))
        : [],
      equippedDecorIds: Array.isArray(parsed.equippedDecorIds)
        ? Array.from(
            new Set(
              parsed.equippedDecorIds.filter(
                (id): id is CatDecorId =>
                  isValidCatDecorId(id) &&
                  Array.isArray(parsed.ownedDecorIds) &&
                  parsed.ownedDecorIds.includes(id)
              )
            )
          )
        : [],
      ownedWishIds: Array.isArray(parsed.ownedWishIds)
        ? Array.from(new Set(parsed.ownedWishIds.filter((id): id is CatWishId => isValidCatWishId(id))))
        : [],
      activeWishId:
        isValidCatWishId(parsed.activeWishId) &&
        Array.isArray(parsed.ownedWishIds) &&
        parsed.ownedWishIds.includes(parsed.activeWishId)
          ? parsed.activeWishId
          : null,
      ownedStateIds: resolveOwnedStateIds({
        ownedStateIds: Array.isArray(parsed.ownedStateIds)
          ? parsed.ownedStateIds.filter((id): id is CatStateId => isValidCatStateId(id))
          : [],
      }),
      activeStateId: isValidCatStateId(parsed.activeStateId)
        ? parsed.activeStateId
        : base.activeStateId,
      catCare: sanitizeCatCareState(parsed.catCare, getTodayIso()),
      ownedCryptoItemIds: Array.isArray(parsed.ownedCryptoItemIds)
        ? parsed.ownedCryptoItemIds.filter(
            (id): id is NonNullable<UserProgress['ownedCryptoItemIds']>[number] =>
              typeof id === 'string' && isValidCryptoItemId(id)
          )
        : [],
      equippedCryptoLoadout:
        parsed.equippedCryptoLoadout && typeof parsed.equippedCryptoLoadout === 'object'
          ? {
              locationId:
                typeof parsed.equippedCryptoLoadout.locationId === 'string' &&
                isValidCryptoItemId(parsed.equippedCryptoLoadout.locationId)
                  ? parsed.equippedCryptoLoadout.locationId
                  : null,
              trailId:
                typeof parsed.equippedCryptoLoadout.trailId === 'string' &&
                isValidCryptoItemId(parsed.equippedCryptoLoadout.trailId)
                  ? parsed.equippedCryptoLoadout.trailId
                  : null,
              auraId:
                typeof parsed.equippedCryptoLoadout.auraId === 'string' &&
                isValidCryptoItemId(parsed.equippedCryptoLoadout.auraId)
                  ? parsed.equippedCryptoLoadout.auraId
                  : null,
              gambitFlairId:
                typeof parsed.equippedCryptoLoadout.gambitFlairId === 'string' &&
                isValidCryptoItemId(parsed.equippedCryptoLoadout.gambitFlairId)
                  ? parsed.equippedCryptoLoadout.gambitFlairId
                  : null,
            }
          : base.equippedCryptoLoadout,
      townCompletedChallengeIds: Array.isArray(parsed.townCompletedChallengeIds)
        ? Array.from(
            new Set(
              parsed.townCompletedChallengeIds.filter(
                (id): id is string =>
                  typeof id === 'string' && !id.startsWith('gw-') && !id.startsWith('vc-')
              )
            )
          )
        : [],
      townVisitedLandmarks: Array.isArray(parsed.townVisitedLandmarks)
        ? parsed.townVisitedLandmarks
        : [],
      townActivityCount:
        typeof parsed.townActivityCount === 'number' && parsed.townActivityCount >= 0
          ? Math.round(parsed.townActivityCount)
          : 0,
      onboardingConfirmed: Boolean(parsed.onboardingConfirmed),
      preferredCefrLevel:
        parsed.preferredCefrLevel === 'A1' ||
        parsed.preferredCefrLevel === 'A2' ||
        parsed.preferredCefrLevel === 'B1+'
          ? parsed.preferredCefrLevel
          : undefined,
      learnerFor:
        parsed.learnerFor === 'self' ||
        parsed.learnerFor === 'child' ||
        parsed.learnerFor === 'students' ||
        parsed.learnerFor === 'skipped'
          ? parsed.learnerFor
          : undefined,
      mainLearningGoal:
        parsed.mainLearningGoal === 'speak' ||
        parsed.mainLearningGoal === 'school' ||
        parsed.mainLearningGoal === 'travel' ||
        parsed.mainLearningGoal === 'work-or-study' ||
        parsed.mainLearningGoal === 'skipped'
          ? parsed.mainLearningGoal
          : undefined,
      meowlandProgress: sanitizeOrMigrateMeowlandProgress(
        parsed.meowlandProgress,
        parsed.townCompletedChallengeIds
      ),
      talkCompletedTaskIds: Array.isArray(parsed.talkCompletedTaskIds)
        ? parsed.talkCompletedTaskIds
        : [],
      completedCinemaEpisodeIds: Array.isArray(parsed.completedCinemaEpisodeIds)
        ? parsed.completedCinemaEpisodeIds.filter((id): id is string => typeof id === 'string')
        : [],
      gambitBestScore:
        typeof parsed.gambitBestScore === 'number' && parsed.gambitBestScore >= 0
          ? Math.round(parsed.gambitBestScore)
          : 0,
      gambitRunsCompleted:
        typeof parsed.gambitRunsCompleted === 'number' && parsed.gambitRunsCompleted >= 0
          ? Math.round(parsed.gambitRunsCompleted)
          : 0,
      gambitRunsWon:
        typeof parsed.gambitRunsWon === 'number' && parsed.gambitRunsWon >= 0
          ? Math.round(parsed.gambitRunsWon)
          : 0,
      meowthonBestScore:
        typeof parsed.meowthonBestScore === 'number' && parsed.meowthonBestScore >= 0
          ? Math.round(parsed.meowthonBestScore)
          : 0,
      meowthonRunsCompleted:
        typeof parsed.meowthonRunsCompleted === 'number' && parsed.meowthonRunsCompleted >= 0
          ? Math.round(parsed.meowthonRunsCompleted)
          : 0,
      lastDailyGoalCoinDateIso:
        typeof parsed.lastDailyGoalCoinDateIso === 'string'
          ? parsed.lastDailyGoalCoinDateIso
          : null,
      aiProviderConfig: sanitizeAiProviderConfig(parsed.aiProviderConfig),
      talkDifficultyPreference: sanitizeTalkDifficultyPreference(
        parsed.talkDifficultyPreference
      ),
      profileTitle:
        typeof parsed.profileTitle === 'string' && parsed.profileTitle.trim()
          ? parsed.profileTitle.trim().slice(0, 48)
          : undefined,
      profileBio:
        typeof parsed.profileBio === 'string'
          ? parsed.profileBio.replace(/\s+/g, ' ').trim().slice(0, 120)
          : '',
      socialGrowth: sanitizeSocialGrowthState(
        parsed.socialGrowth,
        base.socialGrowth?.myReferralCode
      ),
      claimedRewardIds: sanitizeStringList(parsed.claimedRewardIds).slice(-250),
      quickSessionsCompleted:
        typeof parsed.quickSessionsCompleted === 'number' && parsed.quickSessionsCompleted >= 0
          ? Math.round(parsed.quickSessionsCompleted)
          : 0,
      lastQuickSessionDateIso:
        typeof parsed.lastQuickSessionDateIso === 'string'
          ? parsed.lastQuickSessionDateIso
          : null,
      first60sOnboarding:
        parsed.first60sOnboarding && typeof parsed.first60sOnboarding === 'object'
          ? {
              completed: Boolean(parsed.first60sOnboarding.completed),
              completedAtIso:
                typeof parsed.first60sOnboarding.completedAtIso === 'string'
                  ? parsed.first60sOnboarding.completedAtIso
                  : null,
              calibratedLevel:
                parsed.first60sOnboarding.calibratedLevel === 'A1' ||
                parsed.first60sOnboarding.calibratedLevel === 'B1-B2'
                  ? parsed.first60sOnboarding.calibratedLevel
                  : null,
              rewardClaimed: Boolean(parsed.first60sOnboarding.rewardClaimed),
              rewardCoinsAwarded:
                typeof parsed.first60sOnboarding.rewardCoinsAwarded === 'number' &&
                parsed.first60sOnboarding.rewardCoinsAwarded >= 0
                  ? Math.round(parsed.first60sOnboarding.rewardCoinsAwarded)
                  : 0,
              selectedPromptsCount:
                typeof parsed.first60sOnboarding.selectedPromptsCount === 'number' &&
                parsed.first60sOnboarding.selectedPromptsCount >= 0
                  ? Math.round(parsed.first60sOnboarding.selectedPromptsCount)
                  : 0,
              skipped: Boolean(parsed.first60sOnboarding.skipped),
            }
          : undefined,
      ...(() => {
        const uiLocale = sanitizeUiLocale(parsed.uiLocale, parsed.showRussian);
        const scaffoldingMode = sanitizeScaffoldingMode(parsed.scaffoldingMode);
        const showRussian =
          parsed.uiLocale !== undefined || parsed.scaffoldingMode !== undefined
            ? computeShowRussianFlag(uiLocale, scaffoldingMode)
            : Boolean(parsed.showRussian);
        return { uiLocale, scaffoldingMode, showRussian };
      })(),
    };
  } catch {
    return createInitialProgress('teens');
  }
}

function sanitizeStringList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(
    new Set(raw.filter((item): item is string => typeof item === 'string' && item.trim().length > 0))
  );
}

function sanitizeOrMigrateMeowlandProgress(
  raw: UserProgress['meowlandProgress'] | undefined,
  legacyTownChallengeIds: unknown
): NonNullable<UserProgress['meowlandProgress']> {
  const legacyList = sanitizeStringList(legacyTownChallengeIds);
  const legacyQuestIds = legacyList.filter((id) => id.startsWith('gw-quest-'));
  const legacyVoiceIds = legacyList.filter((id) => id.startsWith('vc-'));

  let legacyQuests:
    | { visitedDistrictIds?: unknown; completedStepIds?: unknown; completedQuestIds?: unknown }
    | null = null;
  let legacyScavenger:
    | { foundTrinketIds?: unknown; activeHintTrinketId?: unknown; completedAllBonusClaimed?: unknown }
    | null = null;

  if (!raw && typeof window !== 'undefined') {
    try {
      const qRaw = window.localStorage.getItem('catenglish_gw_quests_v1');
      if (qRaw) legacyQuests = JSON.parse(qRaw);
    } catch {
      // ignore legacy quest storage parse error
    }
    try {
      const sRaw = window.localStorage.getItem('catenglish_meowland_scavenger_v1');
      if (sRaw) legacyScavenger = JSON.parse(sRaw);
    } catch {
      // ignore legacy scavenger storage parse error
    }
  }

  const validDistrictIds = new Set<string>([
    'fountain-plaza',
    'cat-cafe',
    'sunny-park',
    'harbor-market',
    'library-clocktower',
    'sunny-cove',
    'pine-peaks',
  ]);
  const visitedDistrictIds: GrandWorldDistrictId[] = sanitizeStringList(
    raw?.cityQuests?.visitedDistrictIds ?? legacyQuests?.visitedDistrictIds
  ).filter((id): id is GrandWorldDistrictId => validDistrictIds.has(id));
  if (!visitedDistrictIds.includes('fountain-plaza')) {
    visitedDistrictIds.unshift('fountain-plaza');
  }

  const foundTrinketIds = sanitizeStringList(
    raw?.scavenger?.foundTrinketIds ?? legacyScavenger?.foundTrinketIds
  );
  const rawHint =
    raw?.scavenger?.activeHintTrinketId ?? legacyScavenger?.activeHintTrinketId;

  return {
    cityQuests: {
      visitedDistrictIds,
      completedStepIds: sanitizeStringList(
        raw?.cityQuests?.completedStepIds ?? legacyQuests?.completedStepIds
      ),
      completedQuestIds: sanitizeStringList(
        raw?.cityQuests?.completedQuestIds ?? legacyQuests?.completedQuestIds
      ),
    },
    scavenger: {
      foundTrinketIds,
      activeHintTrinketId: typeof rawHint === 'string' ? rawHint : 'trinket-plaza-coin',
      completedAllBonusClaimed: Boolean(
        raw?.scavenger?.completedAllBonusClaimed ?? legacyScavenger?.completedAllBonusClaimed
      ),
    },
    claimedNpcChoiceKeys: sanitizeStringList(raw?.claimedNpcChoiceKeys),
    completedFavorHotspots: sanitizeStringList(raw?.completedFavorHotspots),
    completedVoiceChallengeIds: Array.from(
      new Set([...sanitizeStringList(raw?.completedVoiceChallengeIds), ...legacyVoiceIds])
    ),
    completedCityQuestIds: Array.from(
      new Set([...sanitizeStringList(raw?.completedCityQuestIds), ...legacyQuestIds])
    ),
    openedChestIds: sanitizeStringList(raw?.openedChestIds),
    pendingMilestoneChests: Array.isArray(raw?.pendingMilestoneChests)
      ? raw.pendingMilestoneChests.filter((entry): entry is PendingMilestoneChest => {
          if (!entry || typeof entry !== 'object') return false;
          const kind = entry.kind as MeowlandChestKind;
          return (
            typeof entry.id === 'string' &&
            entry.id.trim().length > 0 &&
            typeof entry.sourceKey === 'string' &&
            entry.sourceKey.trim().length > 0 &&
            typeof entry.sourceLabel === 'string' &&
            (kind === 'common' || kind === 'rare' || kind === 'mythic' || kind === 'legendary')
          );
        })
      : [],
    archipelago: (() => {
      const validIslandIds = new Set<string>([
        'lighthouse-port',
        'lantern-cove',
        'compass-atoll',
        'mist-observatory',
        'aurora-citadel',
        'oasis-dunes',
        'coral-lagoon',
        'citrus-harbor',
        'frost-hearth',
      ]);
      const rawArch = raw?.archipelago;
      const currentIslandId: ArchipelagoIslandId =
        typeof rawArch?.currentIslandId === 'string' && validIslandIds.has(rawArch.currentIslandId)
          ? (rawArch.currentIslandId as ArchipelagoIslandId)
          : 'lighthouse-port';
      const visitedIslandIds = sanitizeStringList(rawArch?.visitedIslandIds).filter(
        (id): id is ArchipelagoIslandId => validIslandIds.has(id)
      );
      if (!visitedIslandIds.includes('lighthouse-port')) {
        visitedIslandIds.unshift('lighthouse-port');
      }
      const litBeaconIslandIds = sanitizeStringList(rawArch?.litBeaconIslandIds).filter(
        (id): id is ArchipelagoIslandId => validIslandIds.has(id) && id !== 'lighthouse-port'
      );
      const isOnIsland = currentIslandId !== 'lighthouse-port';
      const currentHarborId =
        typeof rawArch?.currentHarborId === 'string' && rawArch.currentHarborId.trim().length > 0
          ? rawArch.currentHarborId.trim()
          : 'grand-world';
      const voyageStatus: 'boarded' | 'returned' | 'skipped' =
        rawArch?.voyageStatus === 'boarded' ||
        rawArch?.voyageStatus === 'returned' ||
        rawArch?.voyageStatus === 'skipped'
          ? rawArch.voyageStatus
          : isOnIsland
            ? 'boarded'
            : 'skipped';
      return {
        currentIslandId,
        visitedIslandIds,
        completedChallengeIds: sanitizeStringList(rawArch?.completedChallengeIds),
        litBeaconIslandIds,
        totalVoyages: Math.max(0, Math.round(rawArch?.totalVoyages ?? 0)),
        isOnIsland,
        currentHarborId,
        voyageStatus,
      };
    })(),
    completedTrialIds: sanitizeStringList(raw?.completedTrialIds),
    solvedIslandPuzzleIds: sanitizeStringList(raw?.solvedIslandPuzzleIds),
    trialBestStars: (() => {
      const out: Record<string, number> = {};
      const src = raw?.trialBestStars;
      if (src && typeof src === 'object' && !Array.isArray(src)) {
        for (const [k, v] of Object.entries(src)) {
          if (typeof k === 'string' && k.trim() && typeof v === 'number' && Number.isFinite(v)) {
            out[k] = Math.max(0, Math.min(3, Math.round(v)));
          }
        }
      }
      return out;
    })(),
    dailyPatrolDateIso:
      typeof raw?.dailyPatrolDateIso === 'string' && raw.dailyPatrolDateIso.trim()
        ? raw.dailyPatrolDateIso.trim()
        : null,
    dailyPatrolCount:
      typeof raw?.dailyPatrolCount === 'number' && Number.isFinite(raw.dailyPatrolCount)
        ? Math.max(0, Math.round(raw.dailyPatrolCount))
        : 0,
    openSea: (() => {
      const s = raw?.openSea;
      const maxHull =
        typeof s?.maxHull === 'number' && Number.isFinite(s.maxHull)
          ? Math.max(60, Math.min(200, Math.round(s.maxHull)))
          : 100;
      const hull =
        typeof s?.hull === 'number' && Number.isFinite(s.hull)
          ? Math.max(0, Math.min(maxHull, Math.round(s.hull)))
          : maxHull;
      const rematchMarkers = Array.isArray(s?.rematchMarkers)
        ? s.rematchMarkers
            .filter(
              (m): m is NonNullable<typeof s.rematchMarkers>[number] =>
                Boolean(m) &&
                typeof m.id === 'string' &&
                typeof m.wordOrTag === 'string' &&
                typeof m.prompt === 'string' &&
                typeof m.correctAnswer === 'string' &&
                typeof m.x === 'number' &&
                Number.isFinite(m.x) &&
                typeof m.z === 'number' &&
                Number.isFinite(m.z)
            )
            .slice(-12)
        : [];
      const bp = s?.lastBoatPos;
      const lastBoatPos =
        bp &&
        typeof bp.x === 'number' &&
        Number.isFinite(bp.x) &&
        typeof bp.z === 'number' &&
        Number.isFinite(bp.z) &&
        typeof bp.yaw === 'number' &&
        Number.isFinite(bp.yaw)
          ? { x: bp.x, z: bp.z, yaw: bp.yaw }
          : { x: -12, z: 62, yaw: Math.PI };
      return {
        hull,
        maxHull,
        planks:
          typeof s?.planks === 'number' && Number.isFinite(s.planks)
            ? Math.max(0, Math.min(99, Math.round(s.planks)))
            : 2,
        cargoCapacity:
          typeof s?.cargoCapacity === 'number' && Number.isFinite(s.cargoCapacity)
            ? Math.max(4, Math.min(30, Math.round(s.cargoCapacity)))
            : 6,
        cardFragments:
          typeof s?.cardFragments === 'number' && Number.isFinite(s.cardFragments)
            ? Math.max(0, Math.min(999, Math.round(s.cardFragments)))
            : 0,
        exploredCells: Array.isArray(s?.exploredCells)
          ? sanitizeStringList(s.exploredCells)
          : ['-1:1', '-1:0', '0:2', '-1:2'],
        collectedPickupIds: sanitizeStringList(s?.collectedPickupIds),
        clearedEncounterIds: sanitizeStringList(s?.clearedEncounterIds),
        rematchMarkers,
        lastBoatPos,
      };
    })(),
  };
}

function sanitizeTalkDifficultyPreference(raw: unknown): TalkDifficultyPreference {
  if (
    raw === 'kids' ||
    raw === 'easy-a2' ||
    raw === 'natural-b1' ||
    raw === 'fluent-c1' ||
    raw === 'auto'
  ) {
    return raw;
  }
  return 'auto';
}

function sanitizeAiProviderConfig(raw: unknown): AiProviderConfig {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_AI_PROVIDER_CONFIG };
  }
  const obj = raw as Partial<AiProviderConfig>;
  const mode =
    obj.mode === 'paid' || obj.mode === 'local' || obj.mode === 'free'
      ? obj.mode
      : 'free';
  return {
    mode,
    paidEndpoint:
      typeof obj.paidEndpoint === 'string' && obj.paidEndpoint.trim()
        ? obj.paidEndpoint.trim().slice(0, 300)
        : DEFAULT_AI_PROVIDER_CONFIG.paidEndpoint,
    paidApiKey:
      typeof obj.paidApiKey === 'string' ? obj.paidApiKey.trim().slice(0, 300) : '',
    paidModel:
      typeof obj.paidModel === 'string' && obj.paidModel.trim()
        ? obj.paidModel.trim().slice(0, 120)
        : DEFAULT_AI_PROVIDER_CONFIG.paidModel,
    localBaseUrl:
      typeof obj.localBaseUrl === 'string' && obj.localBaseUrl.trim()
        ? obj.localBaseUrl.trim().slice(0, 240)
        : DEFAULT_AI_PROVIDER_CONFIG.localBaseUrl,
    localModel:
      typeof obj.localModel === 'string' && obj.localModel.trim()
        ? obj.localModel.trim().slice(0, 120)
        : DEFAULT_AI_PROVIDER_CONFIG.localModel,
  };
}

export function saveProgress(progress: UserProgress, scope?: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(scope ?? STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function consumeGuestProgress(): UserProgress {
  const fresh = createInitialProgress('teens');
  try {
    window.localStorage.removeItem(LEGACY_KEY);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
  } catch { /* private browsing */ }
  return fresh;
}

export function clearProgress(scope?: string): UserProgress {
  const fresh = createInitialProgress('teens');
  saveProgress(fresh, scope);
  return fresh;
}

export function hasVisitedLanding(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(LANDING_VISITED_KEY) === '1';
  } catch {
    return false;
  }
}

export function markLandingVisited(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LANDING_VISITED_KEY, '1');
  } catch {
    // Ignore storage quota errors
  }
}
