import { BADGE_DEFINITIONS } from '../data/badges.ts';
import type {
  AgeTrack,
  AiProviderConfig,
  BadgeDefinition,
  CatOutfitId,
  ExerciseItem,
  Lesson,
  LessonCategory,
  LevelInfo,
  MeowlandChestKind,
  PendingMilestoneChest,
  ReviewItem,
  UserProgress,
} from '../types/learning.ts';
import {
  createMoodDiaryEntryForLesson,
  mergeMoodDiaryEntries,
} from './catMoodDiaryEngine.ts';
import { grantOwnedOutfitInProgress } from './catOutfitShopEngine.ts';
import {
  type ChestRollResult,
  evaluateMilestonesAndGrantRewards,
  rollChestReward,
} from './chestDropEngine.ts';
import {
  DAILY_SPOTLIGHT_COINS,
  DAILY_SPOTLIGHT_XP,
  getDailySpotlightClaimId,
  resolveDailySpotlightModeId,
  type SpotlightGameModeId,
} from './dailySpotlightEngine.ts';
import { createDefaultSocialGrowthState } from './socialGrowthEngine.ts';

export const DEFAULT_AI_PROVIDER_CONFIG: AiProviderConfig = {
  mode: 'free',
  paidEndpoint: 'https://api.openai.com/v1/chat/completions',
  paidApiKey: '',
  paidModel: 'gpt-4o-mini',
  localBaseUrl: 'http://localhost:11434',
  localModel: 'llama3.2',
};

export const LEVEL_THRESHOLDS: { level: number; minXp: number; title: string }[] = [
  { level: 1, minXp: 0, title: 'Curious Kitten' },
  { level: 2, minXp: 100, title: 'Word Explorer' },
  { level: 3, minXp: 240, title: 'Sentence Builder' },
  { level: 4, minXp: 420, title: 'Grammar Scholar' },
  { level: 5, minXp: 650, title: 'Fluency Cat' },
  { level: 6, minXp: 950, title: 'Professor Whiskers' },
];

export const DAILY_GOAL_COIN_BONUS = 25;

export function createDefaultMeowlandProgress(): NonNullable<UserProgress['meowlandProgress']> {
  return {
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
    openedChestIds: [],
    pendingMilestoneChests: [],
    archipelago: {
      currentIslandId: 'lighthouse-port',
      visitedIslandIds: ['lighthouse-port'],
      completedChallengeIds: [],
      litBeaconIslandIds: [],
      totalVoyages: 0,
      isOnIsland: false,
      currentHarborId: 'grand-world',
      voyageStatus: 'skipped',
    },
    completedTrialIds: [],
    trialBestStars: {},
    solvedIslandPuzzleIds: [],
    dailyPatrolDateIso: null,
    dailyPatrolCount: 0,
    openSea: {
      hull: 100,
      maxHull: 100,
      planks: 2,
      cargoCapacity: 6,
      cardFragments: 0,
      exploredCells: ['-1:1', '-1:0', '0:2', '-1:2'],
      collectedPickupIds: [],
      clearedEncounterIds: [],
      rematchMarkers: [],
      lastBoatPos: { x: -12, z: 62, yaw: Math.PI },
    },
  };
}

export function solveSleuthpawyPracticeRoomInProgress(
  prev: UserProgress,
  practiceRoomId: string,
  xpReward = 10,
  todayIso = getTodayIso()
): {
  nextProgress: UserProgress;
  awardedXp: number;
  alreadySolved: boolean;
  awardedCoins: number;
  dailyGoalCoinsAwarded: number;
} {
  const existing = prev.sleuthpawyPracticeSolvedIds ?? [];
  const alreadySolved = existing.includes(practiceRoomId);
  const awardedXp = alreadySolved ? 0 : xpReward;
  const nextPractice = alreadySolved ? existing : [...existing, practiceRoomId];

  const nextStreak = awardedXp > 0
    ? updateStreakForDate(prev.streakDays, prev.lastActiveDateIso, todayIso)
    : prev.streakDays;
  const isSameDay = prev.lastActiveDateIso === todayIso;
  const nextTodayXp = (isSameDay || !prev.lastActiveDateIso ? prev.todayXp : 0) + awardedXp;

  const nextHistory = mergeActivityHistory(prev.activityHistory, todayIso, {
    xp: awardedXp,
    lessonsCompleted: 0,
  });

  const coinBonus = awardedXp > 0 ? 5 : 0;
  const { dailyGoalCoinsAwarded, nextLastDailyGoalCoinDateIso } = resolveDailyGoalCoinBonus(
    prev,
    nextTodayXp,
    todayIso
  );
  const awardedCoins = coinBonus + dailyGoalCoinsAwarded;

  const draft: UserProgress = {
    ...prev,
    xp: prev.xp + awardedXp,
    coins: (prev.coins ?? 60) + awardedCoins,
    streakDays: nextStreak,
    lastActiveDateIso: awardedXp > 0 ? todayIso : prev.lastActiveDateIso,
    lastDailyGoalCoinDateIso: nextLastDailyGoalCoinDateIso,
    todayXp: nextTodayXp,
    sleuthpawyPracticeSolvedIds: nextPractice,
    categoryXp: {
      ...prev.categoryXp,
      vocabulary: (prev.categoryXp.vocabulary ?? 0) + awardedXp,
    },
    activityHistory: nextHistory,
  };

  return {
    nextProgress: {
      ...draft,
      unlockedBadgeIds: evaluateUnlockedBadges(draft),
    },
    awardedXp,
    alreadySolved,
    awardedCoins,
    dailyGoalCoinsAwarded,
  };
}

export function clampAudioVolume(value: unknown, fallback = 1.0): number {
  const num = typeof value === 'number' ? value : Number.NaN;
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(2, Math.round(num * 100) / 100));
}

export function createInitialProgress(
  track: AgeTrack = 'teens',
  todayIso = getTodayIso()
): UserProgress {
  return {
    track,
    onboardingConfirmed: false,
    preferredCefrLevel: undefined,
    xp: 0,
    streakDays: 0,
    lastActiveDateIso: null,
    lastDailyGoalCoinDateIso: null,
    dailyGoalXp: 60,
    todayXp: 0,
    soundEnabled: true,
    voiceEnabled: true,
    catMeowVolume: 1.0,
    uiChirpVolume: 1.0,
    speechVolume: 1.0,
    professorAccessories: false,
    uiLocale: 'en',
    scaffoldingMode: 'guided',
    showRussian: false,
    reducedMotion: false,
    staticSceneMode: false,
    sleuthpawyTouchJoystick: false,
    aiProviderConfig: { ...DEFAULT_AI_PROVIDER_CONFIG },
    talkDifficultyPreference: 'auto',
    coins: 60,
    activeCatPersona: 'classic',
    ownedOutfitIds: [],
    equippedOutfitIds: [],
    ownedToyIds: [],
    activeToyId: null,
    ownedEmoteIds: ['purr-happy'],
    ownedDecorIds: [],
    equippedDecorIds: [],
    ownedWishIds: [],
    activeWishId: null,
    ownedStateIds: ['state-warm-welcome'],
    activeStateId: 'state-warm-welcome',
    catCare: {
      lastFedAtMs: null,
      lastWateredAtMs: null,
      lastSleptAtMs: null,
      storyDateIso: null,
      storiesSolvedToday: 0,
      solvedStoryIds: [],
      activeStoryId: 'story-yarn-cushion',
      totalCareActions: 0,
    },
    ownedCryptoItemIds: [],
    equippedCryptoLoadout: {
      locationId: null,
      trailId: null,
      auraId: null,
      gambitFlairId: null,
    },
    profileTitle: undefined,
    profileBio: '',
    townCompletedChallengeIds: [],
    townVisitedLandmarks: [],
    townActivityCount: 0,
    meowlandProgress: createDefaultMeowlandProgress(),
    talkCompletedTaskIds: [],
    completedCinemaEpisodeIds: [],
    gambitBestScore: 0,
    gambitRunsCompleted: 0,
    gambitRunsWon: 0,
    meowthonBestScore: 0,
    meowthonRunsCompleted: 0,
    lessonRecords: {},
    solvedDetectiveIds: [],
    sleuthpawyPracticeSolvedIds: [],
    solvedPuzzleIds: [],
    kidsAlphabetLetters: [],
    kidsAlphabetWords: [],
    vocabSrs: {},
    customVocabCards: [],
    memoryAnchorsByCardId: {},
    categoryXp: {
      'sentence-structure': 0,
      'pronouns-verbs': 0,
      prepositions: 0,
      'verbs-perspective': 0,
      perception: 0,
      grammar: 0,
      vocabulary: 0,
      'phrasal-verbs': 0,
      fluency: 0,
    },
    mistakeCountsByTag: {},
    reviewQueue: [],
    unlockedBadgeIds: [],
    activityHistory: buildRollingWeek(todayIso),
    moodDiary: [],
    morningLessonsCount: 0,
    spatialQuizStats: {
      totalAnswered: 0,
      totalCorrect: 0,
      currentStreak: 0,
      bestStreak: 0,
    },
    firstAttemptCorrect: 0,
    firstAttemptTotal: 0,
    totalCorrectAnswers: 0,
    totalAnswers: 0,
    socialGrowth: createDefaultSocialGrowthState(),
    first60sOnboarding: undefined,
    claimedRewardIds: [],
    quickSessionsCompleted: 0,
    lastQuickSessionDateIso: null,
  };
}

export function hasCompletedFirstLearningAction(
  progress: Pick<
    UserProgress,
    | 'xp'
    | 'lessonRecords'
    | 'first60sOnboarding'
    | 'quickSessionsCompleted'
    | 'spatialQuizStats'
    | 'townCompletedChallengeIds'
    | 'talkCompletedTaskIds'
    | 'solvedDetectiveIds'
    | 'solvedPuzzleIds'
    | 'completedCinemaEpisodeIds'
    | 'gambitRunsCompleted'
  >
): boolean {
  if ((progress.xp ?? 0) > 0) return true;
  if (Object.keys(progress.lessonRecords ?? {}).length > 0) return true;
  if (progress.first60sOnboarding?.completed && !progress.first60sOnboarding?.skipped) return true;
  if ((progress.quickSessionsCompleted ?? 0) > 0) return true;
  if ((progress.spatialQuizStats?.totalAnswered ?? 0) > 0) return true;
  if ((progress.townCompletedChallengeIds ?? []).length > 0) return true;
  if ((progress.talkCompletedTaskIds ?? []).length > 0) return true;
  if ((progress.solvedDetectiveIds ?? []).length > 0) return true;
  if ((progress.solvedPuzzleIds ?? []).length > 0) return true;
  if ((progress.completedCinemaEpisodeIds ?? []).length > 0) return true;
  if ((progress.gambitRunsCompleted ?? 0) > 0) return true;
  return false;
}

export function isMorningLessonHour(hour: number): boolean {
  return Number.isFinite(hour) && hour >= 5 && hour < 12;
}

export function getTodayIso(now = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftIsoDate(dateIso: string, offsetDays: number): string {
  const [y, m, d] = dateIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + offsetDays));
  return dt.toISOString().slice(0, 10);
}

export const ACTIVITY_HISTORY_RETENTION_DAYS = 35;

export function buildRollingWeek(
  todayIso: string,
  daysCount = 7
): { dateIso: string; xp: number; lessonsCompleted: number }[] {
  const days = [];
  for (let i = -(daysCount - 1); i <= 0; i++) {
    days.push({
      dateIso: shiftIsoDate(todayIso, i),
      xp: 0,
      lessonsCompleted: 0,
    });
  }
  return days;
}

export function mergeActivityHistory(
  existing: { dateIso: string; xp: number; lessonsCompleted: number }[],
  todayIso: string,
  delta: { xp: number; lessonsCompleted?: number },
  retentionDays = ACTIVITY_HISTORY_RETENTION_DAYS
): { dateIso: string; xp: number; lessonsCompleted: number }[] {
  const windowDays = Math.max(7, retentionDays);
  const cutoffIso = shiftIsoDate(todayIso, -(windowDays - 1));
  const map = new Map<string, { dateIso: string; xp: number; lessonsCompleted: number }>();

  for (const day of buildRollingWeek(todayIso, 7)) {
    map.set(day.dateIso, day);
  }

  for (const entry of existing) {
    if (entry.dateIso >= cutoffIso && entry.dateIso <= todayIso) {
      map.set(entry.dateIso, {
        dateIso: entry.dateIso,
        xp: Math.max(0, entry.xp),
        lessonsCompleted: Math.max(0, entry.lessonsCompleted),
      });
    }
  }

  const currentToday = map.get(todayIso) ?? {
    dateIso: todayIso,
    xp: 0,
    lessonsCompleted: 0,
  };

  map.set(todayIso, {
    dateIso: todayIso,
    xp: currentToday.xp + Math.max(0, delta.xp),
    lessonsCompleted:
      currentToday.lessonsCompleted + Math.max(0, delta.lessonsCompleted ?? 0),
  });

  return Array.from(map.values()).sort((a, b) => a.dateIso.localeCompare(b.dateIso));
}

export function calculateExerciseXp(
  isCorrect: boolean,
  consecutiveCorrect: number,
  difficulty: 1 | 2 | 3 = 1
): number {
  if (!isCorrect) return 0;
  const base = 10 + (difficulty - 1) * 5;
  const comboBonus = Math.min(Math.max(consecutiveCorrect - 1, 0) * 3, 12);
  return base + comboBonus;
}

export function computeLevelFromXp(xp: number): LevelInfo {
  const safeXp = Math.max(0, Math.floor(xp));
  let current = LEVEL_THRESHOLDS[0];
  let next = LEVEL_THRESHOLDS[1];

  for (let i = 0; i < LEVEL_THRESHOLDS.length; i++) {
    if (safeXp >= LEVEL_THRESHOLDS[i].minXp) {
      current = LEVEL_THRESHOLDS[i];
      next = LEVEL_THRESHOLDS[i + 1] ?? {
        level: current.level + 1,
        minXp: current.minXp + 400,
        title: current.title,
      };
    }
  }

  const span = Math.max(1, next.minXp - current.minXp);
  const progressPercent = Math.min(
    100,
    Math.round(((safeXp - current.minXp) / span) * 100)
  );

  return {
    level: current.level,
    title: current.title,
    currentLevelXp: current.minXp,
    nextLevelXp: next.minXp,
    progressPercent,
  };
}

export function updateStreakForDate(
  currentStreak: number,
  lastActiveDateIso: string | null,
  todayIso: string
): number {
  if (!lastActiveDateIso) return 1;
  if (lastActiveDateIso === todayIso) return Math.max(1, currentStreak);
  const yesterdayIso = shiftIsoDate(todayIso, -1);
  if (lastActiveDateIso === yesterdayIso) {
    return currentStreak + 1;
  }
  return 1;
}

export function normalizeSentence(text: string): string {
  return text.trim().replace(/\s+/g, ' ');
}

export function normalizeAnswerForTypedCheck(text: string): string {
  return text
    .normalize('NFC')
    .replace(/[‘’ʼ]/g, "'")
    .trim()
    .toLowerCase()
    .replace(/[.!?]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function checkSentenceOrder(
  selectedTokens: string[],
  targetSentence: string
): boolean {
  return (
    normalizeSentence(selectedTokens.join(' ')) === normalizeSentence(targetSentence)
  );
}

export function checkTypedAnswer(
  input: string,
  correctAnswer: string,
  acceptedAnswers: string[] = []
): boolean {
  const normalized = normalizeAnswerForTypedCheck(input);
  if (!normalized) return false;
  const validSet = new Set(
    [correctAnswer, ...acceptedAnswers].map(normalizeAnswerForTypedCheck)
  );
  return validSet.has(normalized);
}

export function shuffleDeterministically<T>(items: T[], seedStr: string): T[] {
  const copy = [...items];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  for (let i = copy.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function evaluateUnlockedBadges(progress: UserProgress): string[] {
  const unlocked = new Set(progress.unlockedBadgeIds);
  const completedLessonsCount = Object.keys(progress.lessonRecords).length;
  const hasPerfectLesson = Object.values(progress.lessonRecords).some(
    (rec) => rec.bestAccuracy >= 100
  );
  const reviewedCardsCount = Object.values(progress.vocabSrs ?? {}).filter((card) =>
    Boolean(card.lastReviewedAt)
  ).length;
  const spatialTotal = progress.spatialQuizStats?.totalAnswered ?? 0;
  const spatialCorrect = progress.spatialQuizStats?.totalCorrect ?? 0;
  const spatialAccuracy =
    spatialTotal > 0 ? Math.round((spatialCorrect / spatialTotal) * 100) : 0;

  if (completedLessonsCount >= 1) unlocked.add('first-purr');
  if ((progress.morningLessonsCount ?? 0) >= 1) unlocked.add('early-bird');
  if (progress.lessonRecords['in-on-at']) unlocked.add('spatial-whisker');
  if (hasPerfectLesson) unlocked.add('sharp-ears');
  if (spatialTotal >= 5 && spatialAccuracy >= 80) unlocked.add('grammar-guru');
  if (progress.streakDays >= 3) unlocked.add('three-day-streak');
  if (completedLessonsCount >= 3) unlocked.add('all-age-scholar');
  if (progress.xp >= 500) unlocked.add('grammar-professor');
  if (progress.solvedDetectiveIds.length >= 3) unlocked.add('word-detective');
  if (reviewedCardsCount >= 5) unlocked.add('vocab-collector');
  if ((progress.moodDiary?.length ?? 0) >= 5) unlocked.add('cat-chronicler');
  if (
    progress.lessonRecords['phrasal-verbs-picture'] ||
    progress.lessonRecords['simple-continuous-perfect'] ||
    progress.lessonRecords['modal-verbs-nuance'] ||
    progress.lessonRecords['word-parts-noun-suffixes'] ||
    progress.lessonRecords['b2-conditionals-hindsight'] ||
    progress.lessonRecords['negative-inversion'] ||
    progress.lessonRecords['c1-register-hedging'] ||
    progress.lessonRecords['c2-precision-mastery'] ||
    progress.lessonRecords['b1-passive-relative-clauses'] ||
    progress.lessonRecords['b2-participles-mixed-clauses'] ||
    progress.lessonRecords['c1-inversion-concessive-syntax'] ||
    progress.lessonRecords['c2-correlatives-subjunctive-clauses'] ||
    progress.lessonRecords['b1-passive-voice-blueprint'] ||
    progress.lessonRecords['b2-modal-perfects-blueprint'] ||
    progress.lessonRecords['c1-inversion-fronting-blueprint'] ||
    progress.lessonRecords['c2-subjunctive-mood-blueprint']
  ) {
    unlocked.add('upper-level-explorer');
  }

  return BADGE_DEFINITIONS.map((b) => b.id).filter((id) => unlocked.has(id));
}

export function recordSpatialQuizAnswerInProgress(
  prev: UserProgress,
  isCorrect: boolean
): { nextProgress: UserProgress; newlyUnlockedBadges: BadgeDefinition[] } {
  const prevStats = prev.spatialQuizStats ?? {
    totalAnswered: 0,
    totalCorrect: 0,
    currentStreak: 0,
    bestStreak: 0,
  };
  const nextCurrentStreak = isCorrect ? prevStats.currentStreak + 1 : 0;
  const nextStats = {
    totalAnswered: prevStats.totalAnswered + 1,
    totalCorrect: prevStats.totalCorrect + (isCorrect ? 1 : 0),
    currentStreak: nextCurrentStreak,
    bestStreak: Math.max(prevStats.bestStreak, nextCurrentStreak),
  };

  const draft: UserProgress = {
    ...prev,
    spatialQuizStats: nextStats,
  };
  const nextUnlockedIds = evaluateUnlockedBadges(draft);
  const prevSet = new Set(prev.unlockedBadgeIds);
  const newlyUnlockedBadges = BADGE_DEFINITIONS.filter(
    (b) => nextUnlockedIds.includes(b.id) && !prevSet.has(b.id)
  );

  return {
    nextProgress: {
      ...draft,
      unlockedBadgeIds: nextUnlockedIds,
    },
    newlyUnlockedBadges,
  };
}

export function calculateLessonCompletionBonus(
  firstAttemptCorrectCount: number,
  totalCount: number
): { accuracy: number; completionBonus: number } {
  const accuracy =
    totalCount > 0
      ? Math.round((firstAttemptCorrectCount / totalCount) * 100)
      : 100;
  const completionBonus = accuracy >= 80 ? 20 : 10;
  return { accuracy, completionBonus };
}

function resolveDailyGoalCoinBonus(
  prev: UserProgress,
  nextTodayXp: number,
  todayIso: string
): { dailyGoalCoinsAwarded: number; nextLastDailyGoalCoinDateIso: string | null } {
  const goal = Math.max(1, prev.dailyGoalXp ?? 60);
  const alreadyClaimedToday = prev.lastDailyGoalCoinDateIso === todayIso;
  if (!alreadyClaimedToday && nextTodayXp >= goal) {
    return {
      dailyGoalCoinsAwarded: DAILY_GOAL_COIN_BONUS,
      nextLastDailyGoalCoinDateIso: todayIso,
    };
  }
  return {
    dailyGoalCoinsAwarded: 0,
    nextLastDailyGoalCoinDateIso: prev.lastDailyGoalCoinDateIso ?? null,
  };
}

export function completeLessonInProgress(
  prev: UserProgress,
  params: {
    lesson: Lesson;
    earnedXp: number;
    firstAttemptCorrectCount: number;
    totalCount: number;
    missedExercises?: ExerciseItem[];
    resolvedExerciseIds?: string[];
    /** Misses recorded immediately by the live lesson player. */
    alreadyEnqueuedMissIds?: string[];
    todayIso?: string;
    completedHour?: number;
  }
): {
  nextProgress: UserProgress;
  awardedXp: number;
  alreadyAwarded: boolean;
  awardedCoins: number;
  dailyGoalCoinsAwarded: number;
  newlyUnlockedOutfitIds?: CatOutfitId[];
  newlyGrantedChests?: PendingMilestoneChest[];
} {
  const todayIso = params.todayIso ?? getTodayIso();
  const completedHour = params.completedHour ?? new Date().getHours();
  const isMorning = isMorningLessonHour(completedHour);
  const { accuracy, completionBonus } = calculateLessonCompletionBonus(
    params.firstAttemptCorrectCount,
    params.totalCount
  );

  const existingRecord = prev.lessonRecords[params.lesson.id];
  const alreadyAwarded = Boolean(existingRecord?.xpAwarded);
  // Completion XP is awarded once per lesson; replay never duplicates XP!
  const awardedXp = alreadyAwarded ? 0 : params.earnedXp + completionBonus;

  const resolvedSet = new Set(params.resolvedExerciseIds ?? []);
  const missedList = (params.missedExercises ?? []).filter(ex => !resolvedSet.has(ex.id));
  const enqueuedIds = new Set(params.alreadyEnqueuedMissIds ?? []);
  // The player persists a stumble before a learner exits mid-lesson. Do not
  // count that same miss again at completion; direct/batch completion callers
  // still record misses normally. Require the matching item to exist.
  const newMisses = missedList.filter(ex => !(enqueuedIds.has(ex.id) && prev.reviewQueue.some(item =>
    item.id === `${params.lesson.id}:${ex.id}` && item.lessonId === params.lesson.id && item.exerciseId === ex.id
  )));

  // Update mistakeCountsByTag
  const nextMistakes = { ...prev.mistakeCountsByTag };
  for (const ex of newMisses) {
    nextMistakes[ex.reviewTag] = (nextMistakes[ex.reviewTag] ?? 0) + 1;
  }

  // Update reviewQueue: remove resolved items from this lesson, enqueue/increment missed items
  const queueMap = new Map<string, ReviewItem>();
  for (const item of prev.reviewQueue) {
    if (item.lessonId === params.lesson.id && resolvedSet.has(item.exerciseId)) {
      continue;
    }
    queueMap.set(item.id, item);
  }
  for (const ex of newMisses) {
    const key = `${params.lesson.id}:${ex.id}`;
    const existing = queueMap.get(key);
    const prevEase = existing?.easeFactor ?? 2.5;
    queueMap.set(key, {
      id: key,
      lessonId: params.lesson.id,
      exerciseId: ex.id,
      reviewTag: ex.reviewTag,
      prompt: ex.prompt,
      correctAnswer: ex.correctAnswer,
      missedAtIso: todayIso,
      timesMissed: (existing?.timesMissed ?? 0) + 1,
      timesResolved: existing?.timesResolved ?? 0,
      hesitatedMs: existing?.hesitatedMs,
      easeFactor: Math.max(1.3, Number((prevEase - 0.2).toFixed(2))),
      intervalDays: 0,
      nextReviewDateIso: todayIso,
      sourceKind: 'lesson',
    });
  }

  const nextReviewQueue = Array.from(queueMap.values());
  const lessonStillHasReview = nextReviewQueue.some(
    (item) => item.lessonId === params.lesson.id
  );
  const needsReview = lessonStillHasReview || accuracy < 80;

  const tracksSet = new Set(existingRecord?.tracksCompleted ?? []);
  tracksSet.add(prev.track);

  const updatedRecords = {
    ...prev.lessonRecords,
    [params.lesson.id]: {
      lessonId: params.lesson.id,
      completedCount: (existingRecord?.completedCount ?? 0) + 1,
      bestAccuracy: Math.max(existingRecord?.bestAccuracy ?? 0, accuracy),
      firstAttemptAccuracy: accuracy,
      xpAwarded: true,
      lastCompletedAt: todayIso,
      tracksCompleted: Array.from(tracksSet),
      needsReview,
    },
  };

  const nextStreak = updateStreakForDate(
    prev.streakDays,
    prev.lastActiveDateIso,
    todayIso
  );
  const isSameDay = prev.lastActiveDateIso === todayIso;
  const nextTodayXp = (isSameDay ? prev.todayXp : 0) + awardedXp;

  const nextHistory = mergeActivityHistory(prev.activityHistory, todayIso, {
    xp: awardedXp,
    lessonsCompleted: 1,
  });

  const moodEntry = createMoodDiaryEntryForLesson(
    params.lesson,
    accuracy,
    todayIso
  );
  const nextMoodDiary = mergeMoodDiaryEntries(prev.moodDiary ?? [], moodEntry);

  const nextCategoryXp = {
    ...prev.categoryXp,
    [params.lesson.category]:
      (prev.categoryXp[params.lesson.category] ?? 0) + awardedXp,
  };

  const coinsBonus = awardedXp > 0 ? Math.max(8, Math.round(awardedXp * 0.4)) : 0;
  const { dailyGoalCoinsAwarded, nextLastDailyGoalCoinDateIso } = resolveDailyGoalCoinBonus(
    prev,
    nextTodayXp,
    todayIso
  );
  const awardedCoins = coinsBonus + dailyGoalCoinsAwarded;

  const draft: UserProgress = {
    ...prev,
    xp: prev.xp + awardedXp,
    coins: (prev.coins ?? 60) + awardedCoins,
    streakDays: nextStreak,
    lastActiveDateIso: todayIso,
    lastDailyGoalCoinDateIso: nextLastDailyGoalCoinDateIso,
    todayXp: nextTodayXp,
    lessonRecords: updatedRecords,
    categoryXp: nextCategoryXp,
    mistakeCountsByTag: nextMistakes,
    reviewQueue: nextReviewQueue,
    activityHistory: nextHistory,
    moodDiary: nextMoodDiary,
    morningLessonsCount: (prev.morningLessonsCount ?? 0) + (isMorning ? 1 : 0),
    firstAttemptCorrect: prev.firstAttemptCorrect + params.firstAttemptCorrectCount,
    firstAttemptTotal: prev.firstAttemptTotal + params.totalCount,
    totalCorrectAnswers: prev.totalCorrectAnswers + params.firstAttemptCorrectCount,
    totalAnswers: prev.totalAnswers + params.totalCount,
  };

  const withMilestones = evaluateMilestonesAndGrantRewards(draft, todayIso);

  return {
    nextProgress: {
      ...withMilestones.nextProgress,
      unlockedBadgeIds: evaluateUnlockedBadges(withMilestones.nextProgress),
    },
    awardedXp,
    alreadyAwarded,
    awardedCoins,
    dailyGoalCoinsAwarded,
    newlyUnlockedOutfitIds: withMilestones.newlyUnlockedOutfitIds,
    newlyGrantedChests: withMilestones.newlyGrantedChests,
  };
}

export function resolveReviewItemInProgress(
  prev: UserProgress,
  reviewId: string
): UserProgress {
  const target = prev.reviewQueue.find((r) => r.id === reviewId);
  if (!target) return prev;
  const nextQueue = prev.reviewQueue.filter((r) => r.id !== reviewId);
  const lessonStillDue = nextQueue.some((r) => r.lessonId === target.lessonId);
  const existingRec = prev.lessonRecords[target.lessonId];

  const nextRecords = existingRec
    ? {
        ...prev.lessonRecords,
        [target.lessonId]: {
          ...existingRec,
          needsReview: lessonStillDue,
        },
      }
    : prev.lessonRecords;

  return {
    ...prev,
    reviewQueue: nextQueue,
    lessonRecords: nextRecords,
  };
}

export function solveDetectiveCaseInProgress(
  prev: UserProgress,
  caseId: string,
  xpReward = 15,
  todayIso = getTodayIso()
): {
  nextProgress: UserProgress;
  awardedXp: number;
  alreadySolved: boolean;
  awardedCoins: number;
  dailyGoalCoinsAwarded: number;
} {
  const alreadySolved = prev.solvedDetectiveIds.includes(caseId);
  const awardedXp = alreadySolved ? 0 : xpReward;
  const nextSolved = alreadySolved ? prev.solvedDetectiveIds : [...prev.solvedDetectiveIds, caseId];

  const nextStreak = awardedXp > 0
    ? updateStreakForDate(prev.streakDays, prev.lastActiveDateIso, todayIso)
    : prev.streakDays;
  const isSameDay = prev.lastActiveDateIso === todayIso;
  const nextTodayXp = (isSameDay || !prev.lastActiveDateIso ? prev.todayXp : 0) + awardedXp;

  const nextHistory = mergeActivityHistory(prev.activityHistory, todayIso, {
    xp: awardedXp,
    lessonsCompleted: 0,
  });

  const coinBonus = awardedXp > 0 ? 10 : 0;
  const { dailyGoalCoinsAwarded, nextLastDailyGoalCoinDateIso } = resolveDailyGoalCoinBonus(
    prev,
    nextTodayXp,
    todayIso
  );
  const awardedCoins = coinBonus + dailyGoalCoinsAwarded;

  const draft: UserProgress = {
    ...prev,
    xp: prev.xp + awardedXp,
    coins: (prev.coins ?? 60) + awardedCoins,
    streakDays: nextStreak,
    lastActiveDateIso: awardedXp > 0 ? todayIso : prev.lastActiveDateIso,
    lastDailyGoalCoinDateIso: nextLastDailyGoalCoinDateIso,
    todayXp: nextTodayXp,
    solvedDetectiveIds: nextSolved,
    categoryXp: {
      ...prev.categoryXp,
      vocabulary: (prev.categoryXp.vocabulary ?? 0) + awardedXp,
    },
    activityHistory: nextHistory,
  };

  return {
    nextProgress: {
      ...draft,
      unlockedBadgeIds: evaluateUnlockedBadges(draft),
    },
    awardedXp,
    alreadySolved,
    awardedCoins,
    dailyGoalCoinsAwarded,
  };
}

export function solvePhysicsPuzzleInProgress(
  prev: UserProgress,
  puzzleId: string,
  xpReward = 20,
  todayIso = getTodayIso()
): {
  nextProgress: UserProgress;
  awardedXp: number;
  alreadySolved: boolean;
  awardedCoins: number;
  dailyGoalCoinsAwarded: number;
} {
  const existingSolved = prev.solvedPuzzleIds ?? [];
  const alreadySolved = existingSolved.includes(puzzleId);
  const awardedXp = alreadySolved ? 0 : xpReward;
  const nextSolved = alreadySolved ? existingSolved : [...existingSolved, puzzleId];

  const nextStreak =
    awardedXp > 0
      ? updateStreakForDate(prev.streakDays, prev.lastActiveDateIso, todayIso)
      : prev.streakDays;
  const isSameDay = prev.lastActiveDateIso === todayIso;
  const nextTodayXp = (isSameDay || !prev.lastActiveDateIso ? prev.todayXp : 0) + awardedXp;

  const nextHistory = mergeActivityHistory(prev.activityHistory, todayIso, {
    xp: awardedXp,
    lessonsCompleted: 0,
  });

  const coinBonus = awardedXp > 0 ? 12 : 0;
  const { dailyGoalCoinsAwarded, nextLastDailyGoalCoinDateIso } = resolveDailyGoalCoinBonus(
    prev,
    nextTodayXp,
    todayIso
  );
  const awardedCoins = coinBonus + dailyGoalCoinsAwarded;

  const draft: UserProgress = {
    ...prev,
    xp: prev.xp + awardedXp,
    coins: (prev.coins ?? 60) + awardedCoins,
    streakDays: nextStreak,
    lastActiveDateIso: awardedXp > 0 ? todayIso : prev.lastActiveDateIso,
    lastDailyGoalCoinDateIso: nextLastDailyGoalCoinDateIso,
    todayXp: nextTodayXp,
    solvedPuzzleIds: nextSolved,
    categoryXp: {
      ...prev.categoryXp,
      prepositions: (prev.categoryXp.prepositions ?? 0) + awardedXp,
    },
    activityHistory: nextHistory,
  };

  return {
    nextProgress: {
      ...draft,
      unlockedBadgeIds: evaluateUnlockedBadges(draft),
    },
    awardedXp,
    alreadySolved,
    awardedCoins,
    dailyGoalCoinsAwarded,
  };
}

export function recordKidsAlphabetProgressInProgress(
  prev: UserProgress,
  payload: { letter?: string; wordId?: string; xpReward?: number },
  todayIso = getTodayIso()
): {
  nextProgress: UserProgress;
  awardedXp: number;
  alreadyRecorded: boolean;
  awardedCoins: number;
  dailyGoalCoinsAwarded: number;
} {
  const existingLetters = prev.kidsAlphabetLetters ?? [];
  const existingWords = prev.kidsAlphabetWords ?? [];

  const normalizedLetter = payload.letter ? payload.letter.trim().toUpperCase() : undefined;
  const wordId = payload.wordId ? payload.wordId.trim() : undefined;

  const isNewLetter = Boolean(normalizedLetter && !existingLetters.includes(normalizedLetter));
  const isNewWord = Boolean(wordId && !existingWords.includes(wordId));
  const alreadyRecorded = !isNewLetter && !isNewWord;

  const defaultXp = isNewWord ? 15 : isNewLetter ? 10 : 0;
  const awardedXp = alreadyRecorded ? 0 : (payload.xpReward ?? defaultXp);

  const nextLetters =
    isNewLetter && normalizedLetter ? [...existingLetters, normalizedLetter] : existingLetters;
  const nextWords = isNewWord && wordId ? [...existingWords, wordId] : existingWords;

  const nextStreak =
    awardedXp > 0
      ? updateStreakForDate(prev.streakDays, prev.lastActiveDateIso, todayIso)
      : prev.streakDays;
  const isSameDay = prev.lastActiveDateIso === todayIso;
  const nextTodayXp = (isSameDay || !prev.lastActiveDateIso ? prev.todayXp : 0) + awardedXp;

  const nextHistory = mergeActivityHistory(prev.activityHistory, todayIso, {
    xp: awardedXp,
    lessonsCompleted: 0,
  });

  const coinBonus = awardedXp > 0 ? (isNewWord ? 8 : 5) : 0;
  const { dailyGoalCoinsAwarded, nextLastDailyGoalCoinDateIso } = resolveDailyGoalCoinBonus(
    prev,
    nextTodayXp,
    todayIso
  );
  const awardedCoins = coinBonus + dailyGoalCoinsAwarded;

  const draft: UserProgress = {
    ...prev,
    xp: prev.xp + awardedXp,
    coins: (prev.coins ?? 60) + awardedCoins,
    streakDays: nextStreak,
    lastActiveDateIso: awardedXp > 0 ? todayIso : prev.lastActiveDateIso,
    lastDailyGoalCoinDateIso: nextLastDailyGoalCoinDateIso,
    todayXp: nextTodayXp,
    kidsAlphabetLetters: nextLetters,
    kidsAlphabetWords: nextWords,
    categoryXp: {
      ...prev.categoryXp,
      vocabulary: (prev.categoryXp.vocabulary ?? 0) + awardedXp,
    },
    activityHistory: nextHistory,
  };

  return {
    nextProgress: {
      ...draft,
      unlockedBadgeIds: evaluateUnlockedBadges(draft),
    },
    awardedXp,
    alreadyRecorded,
    awardedCoins,
    dailyGoalCoinsAwarded,
  };
}

export function ensureMeowlandProgress(
  prev: UserProgress
): NonNullable<UserProgress['meowlandProgress']> {
  const cur = prev.meowlandProgress;
  if (!cur) return createDefaultMeowlandProgress();
  return {
    cityQuests: {
      visitedDistrictIds: cur.cityQuests?.visitedDistrictIds ?? ['fountain-plaza'],
      completedStepIds: cur.cityQuests?.completedStepIds ?? [],
      completedQuestIds: cur.cityQuests?.completedQuestIds ?? [],
    },
    scavenger: {
      foundTrinketIds: cur.scavenger?.foundTrinketIds ?? [],
      activeHintTrinketId: cur.scavenger?.activeHintTrinketId ?? 'trinket-plaza-coin',
      completedAllBonusClaimed: Boolean(cur.scavenger?.completedAllBonusClaimed),
    },
    claimedNpcChoiceKeys: cur.claimedNpcChoiceKeys ?? [],
    completedFavorHotspots: cur.completedFavorHotspots ?? [],
    completedVoiceChallengeIds: cur.completedVoiceChallengeIds ?? [],
    completedCityQuestIds: cur.completedCityQuestIds ?? [],
    openedChestIds: cur.openedChestIds ?? [],
    pendingMilestoneChests: cur.pendingMilestoneChests ?? [],
    archipelago: {
      currentIslandId: cur.archipelago?.currentIslandId ?? 'lighthouse-port',
      visitedIslandIds: cur.archipelago?.visitedIslandIds?.length
        ? cur.archipelago.visitedIslandIds
        : ['lighthouse-port'],
      completedChallengeIds: cur.archipelago?.completedChallengeIds ?? [],
      litBeaconIslandIds: cur.archipelago?.litBeaconIslandIds ?? [],
      totalVoyages: Math.max(0, Math.round(cur.archipelago?.totalVoyages ?? 0)),
      isOnIsland:
        typeof cur.archipelago?.isOnIsland === 'boolean'
          ? cur.archipelago.isOnIsland
          : (cur.archipelago?.currentIslandId ?? 'lighthouse-port') !== 'lighthouse-port',
      currentHarborId: cur.archipelago?.currentHarborId ?? 'grand-world',
      voyageStatus:
        cur.archipelago?.voyageStatus ??
        ((cur.archipelago?.currentIslandId ?? 'lighthouse-port') !== 'lighthouse-port'
          ? 'boarded'
          : 'skipped'),
    },
    completedTrialIds: cur.completedTrialIds ?? [],
    trialBestStars: cur.trialBestStars ?? {},
    dailyPatrolDateIso: cur.dailyPatrolDateIso ?? null,
    dailyPatrolCount: Math.max(0, Math.round(cur.dailyPatrolCount ?? 0)),
    openSea: cur.openSea
      ? {
          hull: Math.max(
            0,
            Math.min(
              Math.max(60, Math.round(cur.openSea.maxHull ?? 100)),
              Math.round(cur.openSea.hull ?? 100)
            )
          ),
          maxHull: Math.max(60, Math.round(cur.openSea.maxHull ?? 100)),
          planks: Math.max(0, Math.round(cur.openSea.planks ?? 2)),
          cargoCapacity: Math.max(4, Math.round(cur.openSea.cargoCapacity ?? 6)),
          cardFragments: Math.max(0, Math.round(cur.openSea.cardFragments ?? 0)),
          exploredCells: Array.isArray(cur.openSea.exploredCells)
            ? cur.openSea.exploredCells
            : ['-1:1', '-1:0', '0:2', '-1:2'],
          collectedPickupIds: Array.isArray(cur.openSea.collectedPickupIds)
            ? cur.openSea.collectedPickupIds
            : [],
          clearedEncounterIds: Array.isArray(cur.openSea.clearedEncounterIds)
            ? cur.openSea.clearedEncounterIds
            : [],
          rematchMarkers: Array.isArray(cur.openSea.rematchMarkers)
            ? cur.openSea.rematchMarkers
            : [],
          lastBoatPos: cur.openSea.lastBoatPos ?? { x: -12, z: 62, yaw: Math.PI },
        }
      : {
          hull: 100,
          maxHull: 100,
          planks: 2,
          cargoCapacity: 6,
          cardFragments: 0,
          exploredCells: ['-1:1', '-1:0', '0:2', '-1:2'],
          collectedPickupIds: [],
          clearedEncounterIds: [],
          rematchMarkers: [],
          lastBoatPos: { x: -12, z: 62, yaw: Math.PI },
        },
  };
}

export function updateMeowlandProgressInProgress(
  prev: UserProgress,
  updater: (
    cur: NonNullable<UserProgress['meowlandProgress']>
  ) => NonNullable<UserProgress['meowlandProgress']>
): UserProgress {
  const current = ensureMeowlandProgress(prev);
  const next = updater(current);
  if (next === current) return prev;
  return {
    ...prev,
    meowlandProgress: next,
  };
}

export function awardActivityProgress(
  prev: UserProgress,
  payload: {
    xpReward?: number;
    coinReward?: number;
    category?: LessonCategory;
    incrementTownActivity?: boolean;
    todayIso?: string;
  }
): {
  nextProgress: UserProgress;
  awardedXp: number;
  awardedCoins: number;
  dailyGoalCoinsAwarded: number;
} {
  const todayIso = payload.todayIso ?? getTodayIso();
  const awardedXp = Math.max(0, Math.round(payload.xpReward ?? 0));
  const baseCoins = Math.max(0, Math.round(payload.coinReward ?? 0));
  const category = payload.category ?? 'fluency';

  const isSameDay = prev.lastActiveDateIso === todayIso;
  const baseTodayXp = isSameDay ? prev.todayXp : 0;
  const nextTodayXp = baseTodayXp + awardedXp;

  const hasEngagement = awardedXp > 0 || baseCoins > 0;
  const nextStreak = hasEngagement
    ? updateStreakForDate(prev.streakDays, prev.lastActiveDateIso, todayIso)
    : prev.streakDays;
  const nextLastActiveDateIso = hasEngagement ? todayIso : prev.lastActiveDateIso;

  const nextHistory = mergeActivityHistory(prev.activityHistory, todayIso, {
    xp: awardedXp,
    lessonsCompleted: 0,
  });

  const { dailyGoalCoinsAwarded, nextLastDailyGoalCoinDateIso } = resolveDailyGoalCoinBonus(
    prev,
    nextTodayXp,
    todayIso
  );
  const awardedCoins = baseCoins + dailyGoalCoinsAwarded;

  const draft: UserProgress = {
    ...prev,
    xp: prev.xp + awardedXp,
    coins: (prev.coins ?? 60) + awardedCoins,
    streakDays: nextStreak,
    lastActiveDateIso: nextLastActiveDateIso,
    lastDailyGoalCoinDateIso: nextLastDailyGoalCoinDateIso,
    todayXp: nextTodayXp,
    townActivityCount:
      (prev.townActivityCount ?? 0) + (payload.incrementTownActivity ? 1 : 0),
    categoryXp: {
      ...prev.categoryXp,
      [category]: (prev.categoryXp[category] ?? 0) + awardedXp,
    },
    activityHistory: nextHistory,
  };

  const withMilestones = evaluateMilestonesAndGrantRewards(draft, todayIso);

  return {
    nextProgress: {
      ...withMilestones.nextProgress,
      unlockedBadgeIds: evaluateUnlockedBadges(withMilestones.nextProgress),
    },
    awardedXp,
    awardedCoins,
    dailyGoalCoinsAwarded,
  };
}

export interface OpenChestOutcome {
  nextProgress: UserProgress;
  opened: boolean;
  alreadyOpened: boolean;
  roll: ChestRollResult | null;
  awardedCoins: number;
  awardedXp: number;
  dailyGoalCoinsAwarded: number;
}

export function openWorldChestInProgress(
  prev: UserProgress,
  params: {
    chestId: string;
    chestKind: MeowlandChestKind;
    rng?: () => number;
    todayIso?: string;
  }
): OpenChestOutcome {
  const todayIso = params.todayIso ?? getTodayIso();
  const meowland = ensureMeowlandProgress(prev);
  const openedIds = meowland.openedChestIds ?? [];
  if (openedIds.includes(params.chestId)) {
    return {
      nextProgress: prev,
      opened: false,
      alreadyOpened: true,
      roll: null,
      awardedCoins: 0,
      awardedXp: 0,
      dailyGoalCoinsAwarded: 0,
    };
  }

  const roll = rollChestReward(prev.ownedOutfitIds ?? [], params.chestKind, params.rng);
  const withChestRecorded: UserProgress = {
    ...prev,
    meowlandProgress: {
      ...meowland,
      openedChestIds: [...openedIds, params.chestId],
    },
  };
  const withItem = roll.duplicateConverted
    ? withChestRecorded
    : grantOwnedOutfitInProgress(withChestRecorded, roll.item.id, false).nextProgress;

  const reward = awardActivityProgress(withItem, {
    xpReward: roll.xpAwarded,
    coinReward: roll.totalCoinsAwarded,
    category: 'prepositions',
    incrementTownActivity: true,
    todayIso,
  });

  return {
    nextProgress: reward.nextProgress,
    opened: true,
    alreadyOpened: false,
    roll,
    awardedCoins: reward.awardedCoins,
    awardedXp: reward.awardedXp,
    dailyGoalCoinsAwarded: reward.dailyGoalCoinsAwarded,
  };
}

export function openPendingMilestoneChestInProgress(
  prev: UserProgress,
  pendingChestId: string,
  rng?: () => number,
  todayIso = getTodayIso()
): OpenChestOutcome {
  const meowland = ensureMeowlandProgress(prev);
  const pending = meowland.pendingMilestoneChests ?? [];
  const target = pending.find((c) => c.id === pendingChestId || c.sourceKey === pendingChestId);
  if (!target) {
    return {
      nextProgress: prev,
      opened: false,
      alreadyOpened: true,
      roll: null,
      awardedCoins: 0,
      awardedXp: 0,
      dailyGoalCoinsAwarded: 0,
    };
  }

  const roll = rollChestReward(prev.ownedOutfitIds ?? [], target.kind, rng);
  const openedIds = meowland.openedChestIds ?? [];
  const nextOpened = Array.from(new Set([...openedIds, target.sourceKey]));
  const nextPending = pending.filter((c) => c.id !== target.id && c.sourceKey !== target.sourceKey);

  const withChestRecorded: UserProgress = {
    ...prev,
    meowlandProgress: {
      ...meowland,
      openedChestIds: nextOpened,
      pendingMilestoneChests: nextPending,
    },
  };

  const withItem = roll.duplicateConverted
    ? withChestRecorded
    : grantOwnedOutfitInProgress(withChestRecorded, roll.item.id, false).nextProgress;

  const reward = awardActivityProgress(withItem, {
    xpReward: roll.xpAwarded,
    coinReward: roll.totalCoinsAwarded,
    category: 'fluency',
    todayIso,
  });

  return {
    nextProgress: reward.nextProgress,
    opened: true,
    alreadyOpened: false,
    roll,
    awardedCoins: reward.awardedCoins,
    awardedXp: reward.awardedXp,
    dailyGoalCoinsAwarded: reward.dailyGoalCoinsAwarded,
  };
}

export function recordTownChallengeInProgress(
  prev: UserProgress,
  challengeId: string,
  coinReward = 15,
  xpReward = 15,
  todayIso = getTodayIso()
): {
  nextProgress: UserProgress;
  awardedCoins: number;
  awardedXp: number;
  alreadyCompleted: boolean;
  dailyGoalCoinsAwarded: number;
} {
  // Repeatable spatial / mini-game events must not inflate unique hotspot completion counts
  if (challengeId.startsWith('gw-gather-')) {
    const res = awardActivityProgress(prev, {
      xpReward,
      coinReward,
      category: 'prepositions',
      incrementTownActivity: true,
      todayIso,
    });
    return {
      ...res,
      alreadyCompleted: false,
    };
  }

  const meowland = ensureMeowlandProgress(prev);

  // City quest completions persist in meowlandProgress.completedCityQuestIds
  if (challengeId.startsWith('gw-')) {
    const existingQuests = meowland.completedCityQuestIds;
    const alreadyCompleted = existingQuests.includes(challengeId);
    if (alreadyCompleted) {
      return {
        nextProgress: prev,
        awardedCoins: 0,
        awardedXp: 0,
        alreadyCompleted: true,
        dailyGoalCoinsAwarded: 0,
      };
    }
    const reward = awardActivityProgress(
      {
        ...prev,
        meowlandProgress: {
          ...meowland,
          completedCityQuestIds: [...existingQuests, challengeId],
        },
      },
      {
        xpReward,
        coinReward,
        category: 'prepositions',
        incrementTownActivity: true,
        todayIso,
      }
    );
    return { ...reward, alreadyCompleted: false };
  }

  // Voice challenge completions persist in meowlandProgress.completedVoiceChallengeIds
  if (challengeId.startsWith('vc-')) {
    const existingVoice = meowland.completedVoiceChallengeIds;
    const alreadyCompleted = existingVoice.includes(challengeId);
    if (alreadyCompleted) {
      return {
        nextProgress: prev,
        awardedCoins: 0,
        awardedXp: 0,
        alreadyCompleted: true,
        dailyGoalCoinsAwarded: 0,
      };
    }
    const reward = awardActivityProgress(
      {
        ...prev,
        meowlandProgress: {
          ...meowland,
          completedVoiceChallengeIds: [...existingVoice, challengeId],
        },
      },
      {
        xpReward,
        coinReward,
        category: 'prepositions',
        incrementTownActivity: true,
        todayIso,
      }
    );
    return { ...reward, alreadyCompleted: false };
  }

  const existing = prev.townCompletedChallengeIds ?? [];
  const alreadyCompleted = existing.includes(challengeId);
  if (alreadyCompleted) {
    return {
      nextProgress: prev,
      awardedCoins: 0,
      awardedXp: 0,
      alreadyCompleted: true,
      dailyGoalCoinsAwarded: 0,
    };
  }

  const reward = awardActivityProgress(
    {
      ...prev,
      townCompletedChallengeIds: [...existing, challengeId],
    },
    {
      xpReward,
      coinReward,
      category: 'prepositions',
      incrementTownActivity: true,
      todayIso,
    }
  );
  return {
    ...reward,
    alreadyCompleted: false,
  };
}

export function recordTownLandmarkVisitInProgress(
  prev: UserProgress,
  landmarkId: string
): UserProgress {
  const existing = prev.townVisitedLandmarks ?? [];
  if (existing.includes(landmarkId)) return prev;
  return {
    ...prev,
    townVisitedLandmarks: [...existing, landmarkId],
  };
}

export function recordTalkMicroTaskInProgress(
  prev: UserProgress,
  taskId: string,
  coinReward = 10,
  xpReward = 10,
  todayIso = getTodayIso()
): {
  nextProgress: UserProgress;
  awardedCoins: number;
  awardedXp: number;
  alreadyCompleted: boolean;
  dailyGoalCoinsAwarded: number;
} {
  const existing = prev.talkCompletedTaskIds ?? [];
  const alreadyCompleted = existing.includes(taskId);
  if (alreadyCompleted) {
    return {
      nextProgress: prev,
      awardedCoins: 0,
      awardedXp: 0,
      alreadyCompleted: true,
      dailyGoalCoinsAwarded: 0,
    };
  }
  const reward = awardActivityProgress(
    {
      ...prev,
      talkCompletedTaskIds: [...existing, taskId],
    },
    {
      xpReward,
      coinReward,
      category: 'fluency',
      todayIso,
    }
  );
  return {
    ...reward,
    alreadyCompleted: false,
  };
}

export function awardTalkStudioXpAndCoinsInProgress(
  prev: UserProgress,
  payload: { xpReward: number; coinReward?: number },
  todayIso = getTodayIso()
): {
  nextProgress: UserProgress;
  awardedXp: number;
  awardedCoins: number;
  dailyGoalCoinsAwarded: number;
} {
  return awardActivityProgress(prev, {
    xpReward: payload.xpReward,
    coinReward: payload.coinReward ?? 0,
    category: 'fluency',
    todayIso,
  });
}

export function recordCatGambitRunInProgress(
  prev: UserProgress,
  payload: {
    bankedCoins: number;
    bankedXp: number;
    scoreValue: number;
    won: boolean;
    todayIso?: string;
  }
): {
  nextProgress: UserProgress;
  awardedCoins: number;
  awardedXp: number;
  dailyGoalCoinsAwarded: number;
} {
  const todayIso = payload.todayIso ?? getTodayIso();
  const baseCoins = payload.won ? Math.max(0, Math.round(payload.bankedCoins)) : 0;
  const awardedXp = payload.won ? Math.max(0, Math.round(payload.bankedXp)) : 0;

  const nextStreak =
    awardedXp > 0
      ? updateStreakForDate(prev.streakDays, prev.lastActiveDateIso, todayIso)
      : prev.streakDays;
  const isSameDay = prev.lastActiveDateIso === todayIso;
  const nextTodayXp = (isSameDay || !prev.lastActiveDateIso ? prev.todayXp : 0) + awardedXp;

  const nextHistory = mergeActivityHistory(prev.activityHistory, todayIso, {
    xp: awardedXp,
    lessonsCompleted: 0,
  });

  const { dailyGoalCoinsAwarded, nextLastDailyGoalCoinDateIso } = resolveDailyGoalCoinBonus(
    prev,
    nextTodayXp,
    todayIso
  );
  const awardedCoins = baseCoins + dailyGoalCoinsAwarded;
  const nextBest = Math.max(prev.gambitBestScore ?? 0, Math.max(0, Math.round(payload.scoreValue)));

  const draft: UserProgress = {
    ...prev,
    xp: prev.xp + awardedXp,
    coins: (prev.coins ?? 60) + awardedCoins,
    streakDays: nextStreak,
    lastActiveDateIso: awardedXp > 0 ? todayIso : prev.lastActiveDateIso,
    lastDailyGoalCoinDateIso: nextLastDailyGoalCoinDateIso,
    todayXp: nextTodayXp,
    gambitBestScore: nextBest,
    gambitRunsCompleted: (prev.gambitRunsCompleted ?? 0) + 1,
    gambitRunsWon: (prev.gambitRunsWon ?? 0) + (payload.won ? 1 : 0),
    categoryXp: {
      ...prev.categoryXp,
      fluency: (prev.categoryXp.fluency ?? 0) + Math.round(awardedXp * 0.5),
      vocabulary: (prev.categoryXp.vocabulary ?? 0) + Math.round(awardedXp * 0.5),
    },
    activityHistory: nextHistory,
  };

  return {
    nextProgress: {
      ...draft,
      unlockedBadgeIds: evaluateUnlockedBadges(draft),
    },
    awardedCoins,
    awardedXp,
    dailyGoalCoinsAwarded,
  };
}

export function recordMeowthonBlockInProgress(
  prev: UserProgress,
  payload: {
    xp: number;
    coins: number;
    scoreValue?: number;
    todayIso?: string;
  }
): {
  nextProgress: UserProgress;
  awardedCoins: number;
  awardedXp: number;
  dailyGoalCoinsAwarded: number;
} {
  const awarded = awardActivityProgress(prev, {
    xpReward: Math.max(0, Math.round(payload.xp)),
    coinReward: Math.max(0, Math.round(payload.coins)),
    category: 'fluency',
    todayIso: payload.todayIso,
  });

  const nextBest = Math.max(
    prev.meowthonBestScore ?? 0,
    Math.max(0, Math.round(payload.scoreValue ?? 0))
  );

  return {
    nextProgress: {
      ...awarded.nextProgress,
      meowthonBestScore: nextBest,
      meowthonRunsCompleted: (prev.meowthonRunsCompleted ?? 0) + 1,
    },
    awardedCoins: awarded.awardedCoins,
    awardedXp: awarded.awardedXp,
    dailyGoalCoinsAwarded: awarded.dailyGoalCoinsAwarded,
  };
}

export function completeCinemaEpisodeInProgress(
  prev: UserProgress,
  payload: {
    episodeId: string;
    xpReward?: number;
    coinReward?: number;
    todayIso?: string;
  }
): {
  nextProgress: UserProgress;
  awardedXp: number;
  awardedCoins: number;
  alreadyCompleted: boolean;
  dailyGoalCoinsAwarded: number;
} {
  const todayIso = payload.todayIso ?? getTodayIso();
  const existing = prev.completedCinemaEpisodeIds ?? [];
  const alreadyCompleted = existing.includes(payload.episodeId);
  const awardedXp = alreadyCompleted ? 0 : Math.max(0, payload.xpReward ?? 25);
  const baseCoins = alreadyCompleted ? 0 : Math.max(0, payload.coinReward ?? 10);
  const nextCompleted = alreadyCompleted ? existing : [...existing, payload.episodeId];

  const nextStreak =
    awardedXp > 0
      ? updateStreakForDate(prev.streakDays, prev.lastActiveDateIso, todayIso)
      : prev.streakDays;
  const isSameDay = prev.lastActiveDateIso === todayIso;
  const nextTodayXp = (isSameDay || !prev.lastActiveDateIso ? prev.todayXp : 0) + awardedXp;

  const nextHistory = mergeActivityHistory(prev.activityHistory, todayIso, {
    xp: awardedXp,
    lessonsCompleted: 0,
  });

  const { dailyGoalCoinsAwarded, nextLastDailyGoalCoinDateIso } = resolveDailyGoalCoinBonus(
    prev,
    nextTodayXp,
    todayIso
  );
  const awardedCoins = baseCoins + dailyGoalCoinsAwarded;

  const draft: UserProgress = {
    ...prev,
    xp: prev.xp + awardedXp,
    coins: (prev.coins ?? 60) + awardedCoins,
    streakDays: nextStreak,
    lastActiveDateIso: awardedXp > 0 ? todayIso : prev.lastActiveDateIso,
    lastDailyGoalCoinDateIso: nextLastDailyGoalCoinDateIso,
    todayXp: nextTodayXp,
    completedCinemaEpisodeIds: nextCompleted,
    categoryXp: {
      ...prev.categoryXp,
      fluency: (prev.categoryXp.fluency ?? 0) + Math.round(awardedXp * 0.6),
      vocabulary: (prev.categoryXp.vocabulary ?? 0) + Math.round(awardedXp * 0.4),
    },
    activityHistory: nextHistory,
  };

  return {
    nextProgress: {
      ...draft,
      unlockedBadgeIds: evaluateUnlockedBadges(draft),
    },
    awardedXp,
    awardedCoins,
    alreadyCompleted,
    dailyGoalCoinsAwarded,
  };
}

export function awardDailyGameSpotlightInProgress(
  prev: UserProgress,
  payload: {
    modeId: SpotlightGameModeId;
    todayIso?: string;
  }
): {
  nextProgress: UserProgress;
  awarded: boolean;
  awardedXp: number;
  awardedCoins: number;
  claimId: string;
} {
  const todayIso = payload.todayIso ?? getTodayIso();
  const claimId = getDailySpotlightClaimId(todayIso);
  const existingClaims = prev.claimedRewardIds ?? [];
  const spotlightModeId = resolveDailySpotlightModeId(todayIso, prev.track);

  if (payload.modeId !== spotlightModeId || existingClaims.includes(claimId)) {
    return {
      nextProgress: prev,
      awarded: false,
      awardedXp: 0,
      awardedCoins: 0,
      claimId,
    };
  }

  const awarded = awardActivityProgress(prev, {
    xpReward: DAILY_SPOTLIGHT_XP,
    coinReward: DAILY_SPOTLIGHT_COINS,
    category: 'fluency',
    todayIso,
  });

  return {
    nextProgress: {
      ...awarded.nextProgress,
      claimedRewardIds: [...(awarded.nextProgress.claimedRewardIds ?? existingClaims), claimId],
    },
    awarded: true,
    awardedXp: awarded.awardedXp,
    awardedCoins: awarded.awardedCoins,
    claimId,
  };
}

export function computeMasteryByCategory(
  progress: UserProgress,
  lessons: Lesson[]
): {
  category: LessonCategory;
  label: string;
  completed: number;
  total: number;
  xp: number;
  percent: number;
}[] {
  const categories: { category: LessonCategory; label: string }[] = [
    { category: 'sentence-structure', label: 'Sentence Structure' },
    { category: 'pronouns-verbs', label: 'Pronouns & Be Verbs' },
    { category: 'prepositions', label: 'Space & Time Prepositions' },
    { category: 'verbs-perspective', label: 'Action & Perspective' },
    { category: 'perception', label: 'Perception Verbs' },
    { category: 'grammar', label: 'Grammar, Aspect & Modals' },
    { category: 'phrasal-verbs', label: 'Phrasal Verbs' },
    { category: 'vocabulary', label: 'Word Parts & Detective' },
    { category: 'fluency', label: 'C1–C2 Nuance & Register' },
  ];

  return categories.map(({ category, label }) => {
    const catLessons = lessons.filter((l) => l.category === category);
    const completed = catLessons.filter((l) =>
      Boolean(progress.lessonRecords[l.id])
    ).length;
    const xp = progress.categoryXp[category] ?? 0;
    const lessonRatio = catLessons.length > 0 ? completed / catLessons.length : 0;
    const xpRatio = Math.min(1, xp / 120);
    const percent = Math.min(
      100,
      Math.round((lessonRatio * 0.7 + xpRatio * 0.3) * 100)
    );

    return {
      category,
      label,
      completed,
      total: catLessons.length,
      xp,
      percent,
    };
  });
}

export function computeOverallAccuracy(progress: UserProgress): number {
  if (progress.firstAttemptTotal <= 0) return 0;
  return Math.round(
    (progress.firstAttemptCorrect / progress.firstAttemptTotal) * 100
  );
}
