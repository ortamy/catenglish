import { isValidCatOutfitId } from './catOutfitShopEngine';
import { isValidCryptoItemId } from './cryptoStoreEngine';
import { createInitialProgress, DEFAULT_AI_PROVIDER_CONFIG } from './progressEngine';
import { AiProviderConfig, TalkDifficultyPreference, UserProgress } from '../types/learning';

const STORAGE_KEY = 'catenglish_progress_v2';
const LEGACY_KEY = 'catenglish_progress_v1';
const LANDING_VISITED_KEY = 'catenglish_landing_visited_v1';

export function loadProgress(): UserProgress {
  if (typeof window === 'undefined') {
    return createInitialProgress('teens');
  }
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ??
      window.localStorage.getItem(LEGACY_KEY);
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
      lessonRecords: migratedRecords,
      solvedDetectiveIds: Array.isArray(parsed.solvedDetectiveIds)
        ? parsed.solvedDetectiveIds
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
      equippedOutfitIds: Array.isArray(parsed.equippedOutfitIds)
        ? parsed.equippedOutfitIds.filter((id): id is UserProgress['equippedOutfitIds'][number] =>
            typeof id === 'string' && isValidCatOutfitId(id)
          )
        : parsed.professorAccessories
          ? ['professor-set']
          : [],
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
        ? parsed.townCompletedChallengeIds
        : [],
      townVisitedLandmarks: Array.isArray(parsed.townVisitedLandmarks)
        ? parsed.townVisitedLandmarks
        : [],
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
    };
  } catch {
    return createInitialProgress('teens');
  }
}

function sanitizeTalkDifficultyPreference(raw: unknown): TalkDifficultyPreference {
  if (raw === 'kids' || raw === 'easy-a2' || raw === 'natural-b1' || raw === 'auto') {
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

export function saveProgress(progress: UserProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearProgress(): UserProgress {
  const fresh = createInitialProgress('teens');
  saveProgress(fresh);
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
