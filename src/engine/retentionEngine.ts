import { isAdvancedPreference } from './preferredLevel.ts';
import { VOCAB_CARD_SUMMARIES, type VocabCardSummary } from '../data/vocabCardIndex.ts';
import type {
  CefrLevel,
  PreferredCefrChoice,
  ReviewItem,
  SceneSpec,
  UserProgress,
} from '../types/learning.ts';
import {
  FIRST_60S_CLAIM_ID,
  FIRST_60S_WELCOME_REWARD_COINS,
  FIRST_60S_WELCOME_REWARD_XP,
  QUICK_SESSION_DAILY_COINS,
  QUICK_SESSION_REPEAT_COINS,
  normalizeClaimedRewardIds,
} from './economySecurity.ts';
import {
  awardActivityProgress,
  evaluateUnlockedBadges,
  getTodayIso,
  shiftIsoDate,
  shuffleDeterministically,
} from './progressEngine.ts';

export const HESITATION_THRESHOLD_MS = 15_000;
export type CalibrationTrackLevel = 'A1' | 'B1-B2';
export type StumbleRating = 'again' | 'good' | 'easy';

export interface First60sMicroPrompt {
  id: string;
  level: CalibrationTrackLevel;
  tag: string;
  title: string;
  prompt: string;
  ruPromptHint?: string;
  spokenSentence: string;
  options: string[];
  correctAnswer: string;
  coachingHint: string;
  scene: SceneSpec;
  contrastScenes: Record<string, SceneSpec>;
}

export const FIRST_60S_PROMPTS_BY_LEVEL: Record<CalibrationTrackLevel, First60sMicroPrompt[]> = {
  A1: [
    {
      id: 'f60-a1-in-on',
      level: 'A1',
      tag: 'prepositions',
      title: 'Space: IN vs. ON',
      prompt: 'The cat curls up ___ the cozy cardboard box.',
      ruPromptHint: 'Кот сворачивается калачиком ___ уютной картонной коробке (внутри или сверху?).',
      spokenSentence: 'The cat sits inside the box.',
      options: ['in', 'on'],
      correctAnswer: 'in',
      coachingHint: 'Use "in" when surrounded inside a container; use "on" when resting atop a flat surface.',
      scene: {
        sceneId: 'box-place',
        action: 'sitInside',
        mood: 'happy',
        accessibleText: 'Cat sitting inside a cardboard box',
        caption: 'IN = enclosed inside boundaries',
      },
      contrastScenes: {
        in: {
          sceneId: 'box-place',
          action: 'sitInside',
          mood: 'happy',
          accessibleText: 'Cat sitting inside the box',
          caption: 'The cat is IN the box.',
        },
        on: {
          sceneId: 'table-counter',
          action: 'sitOn',
          mood: 'curious',
          accessibleText: 'Cat sitting on top of the table',
          caption: 'The cat is ON the table.',
        },
      },
    },
    {
      id: 'f60-a1-over-under',
      level: 'A1',
      tag: 'prepositions',
      title: 'Motion: OVER vs. UNDER',
      prompt: 'Watch the cat leap ___ the white garden fence!',
      ruPromptHint: 'Смотри: кот прыгает ___ белым садовым забором (через верх или под?).',
      spokenSentence: 'The cat jumps over the fence.',
      options: ['over', 'under'],
      correctAnswer: 'over',
      coachingHint: '"Over" arcs above an obstacle; "under" stays low beneath cover.',
      scene: {
        sceneId: 'fence',
        action: 'jumpOver',
        mood: 'happy',
        accessibleText: 'Cat leaping over a fence',
        caption: 'OVER = arcing clearance above',
      },
      contrastScenes: {
        over: {
          sceneId: 'fence',
          action: 'jumpOver',
          mood: 'happy',
          accessibleText: 'Cat jumping over a fence',
          caption: 'The cat jumps OVER the fence.',
        },
        under: {
          sceneId: 'sofa',
          action: 'hideUnder',
          mood: 'curious',
          accessibleText: 'Cat hiding under a sofa',
          caption: 'The cat hides UNDER the sofa.',
        },
      },
    },
    {
      id: 'f60-a1-have-has',
      level: 'A1',
      tag: 'pronouns-verbs',
      title: 'Verb Match: HAVE vs. HAS',
      prompt: 'This little cat ___ a warm fish treat!',
      ruPromptHint: 'У этого маленького котика ___ тёплая рыбка!',
      spokenSentence: 'This little cat has a warm fish treat.',
      options: ['has', 'have'],
      correctAnswer: 'has',
      coachingHint: 'Single third-person subjects ("the cat", "she", "he") pair with "has".',
      scene: {
        sceneId: 'fish-meal',
        action: 'eatFish',
        mood: 'happy',
        accessibleText: 'Cat eating a fish treat',
        caption: 'She/he/the cat HAS a fish treat.',
        propItem: 'fish',
      },
      contrastScenes: {
        has: {
          sceneId: 'fish-meal',
          action: 'eatFish',
          mood: 'happy',
          accessibleText: 'Single cat enjoying a fish treat',
          caption: 'One cat HAS a treat.',
          propItem: 'fish',
        },
        have: {
          sceneId: 'two-cats-exchange',
          action: 'giveObject',
          mood: 'happy',
          characterCount: 2,
          accessibleText: 'Two cats sharing treats',
          caption: 'Two cats HAVE treats.',
          propItem: 'fish',
        },
      },
    },
  ],
  'B1-B2': [
    {
      id: 'f60-b1-for-since',
      level: 'B1-B2',
      tag: 'grammar',
      title: 'Duration vs. Anchor: FOR vs. SINCE',
      prompt: 'The professor cat has waited by the clock ___ 9:00 AM.',
      spokenSentence: 'The professor cat has waited by the clock since 9:00 AM.',
      options: ['since', 'for'],
      correctAnswer: 'since',
      coachingHint: '"Since" pins an exact starting timestamp; "for" measures a total span of minutes, days, or years.',
      scene: {
        sceneId: 'calendar-clock',
        action: 'waitBeside',
        mood: 'teaching',
        professorMode: true,
        timeDisplay: { kind: 'clock', label: '09:00' },
        accessibleText: 'Professor cat waiting beside a clock',
        caption: 'SINCE 9:00 AM (starting anchor point)',
      },
      contrastScenes: {
        since: {
          sceneId: 'calendar-clock',
          action: 'waitBeside',
          mood: 'teaching',
          professorMode: true,
          timeDisplay: { kind: 'clock', label: '09:00' },
          accessibleText: 'Professor cat waiting since 9:00',
          caption: 'SINCE + exact start point',
        },
        for: {
          sceneId: 'calendar-clock',
          action: 'sleep',
          mood: 'sleepy',
          timeDisplay: { kind: 'day', label: '2h' },
          accessibleText: 'Cat resting for two hours',
          caption: 'FOR + duration span (two hours)',
        },
      },
    },
    {
      id: 'f60-b1-look-watch',
      level: 'B1-B2',
      tag: 'perception',
      title: 'Focus vs. Motion: LOOK AT vs. WATCH',
      prompt: 'We silently ___ the little bird hopping across the branch.',
      spokenSentence: 'We silently watch the little bird hopping across the branch.',
      options: ['watch', 'see'],
      correctAnswer: 'watch',
      coachingHint: '"Watch" tracks ongoing action over time; "see" registers something entering your vision automatically.',
      scene: {
        sceneId: 'bird-perch',
        action: 'watchBird',
        mood: 'curious',
        showBird: true,
        accessibleText: 'Cat attentively watching a bird move',
        caption: 'WATCH = sustained focus on movement',
      },
      contrastScenes: {
        watch: {
          sceneId: 'bird-perch',
          action: 'watchBird',
          mood: 'curious',
          showBird: true,
          accessibleText: 'Cat tracking a moving bird',
          caption: 'WATCH = active ongoing observation',
        },
        see: {
          sceneId: 'bird-perch',
          action: 'noticeBird',
          mood: 'surprised',
          showBird: true,
          accessibleText: 'Cat suddenly noticing a bird',
          caption: 'SEE = instant visual perception',
        },
      },
    },
    {
      id: 'f60-b1-used-to',
      level: 'B1-B2',
      tag: 'fluency',
      title: 'Habit vs. Comfort: USED TO vs. AM USED TO',
      prompt: 'After three weeks in London, the cat ___ rainy mornings.',
      spokenSentence: 'After three weeks in London, the cat is used to rainy mornings.',
      options: ['is used to', 'used to'],
      correctAnswer: 'is used to',
      coachingHint: '"be used to + noun/-ing" means accustomed and comfortable now; "used to + verb" marks a past habit that stopped.',
      scene: {
        sceneId: 'doorway',
        action: 'calmDown',
        mood: 'happy',
        stageTheme: 'rainy',
        gagEffect: 'rain',
        propItem: 'umbrella',
        accessibleText: 'Calm cat holding an umbrella in light rain',
        caption: 'IS USED TO = comfortable & adapted now',
      },
      contrastScenes: {
        'is used to': {
          sceneId: 'doorway',
          action: 'calmDown',
          mood: 'happy',
          stageTheme: 'rainy',
          gagEffect: 'rain',
          propItem: 'umbrella',
          accessibleText: 'Cat relaxed with an umbrella in the rain',
          caption: 'IS USED TO + noun = accustomed now',
        },
        'used to': {
          sceneId: 'sofa',
          action: 'sleep',
          mood: 'sleepy',
          accessibleText: 'Cat remembering an old past habit on the sofa',
          caption: 'USED TO + verb = past habit now finished',
        },
      },
    },
  ],
};

export function mapCalibrationLevelToPreferredCefr(
  calibratedLevel: CalibrationTrackLevel
): PreferredCefrChoice {
  return calibratedLevel === 'B1-B2' ? 'B1+' : 'A1';
}

export function completeFirst60sOnboardingInProgress(
  prev: UserProgress,
  payload: {
    calibratedLevel: CalibrationTrackLevel;
    selectedPromptsCount: number;
    skipped?: boolean;
    todayIso?: string;
  }
): {
  nextProgress: UserProgress;
  coinsAwarded: number;
  xpAwarded: number;
  alreadyClaimed: boolean;
} {
  const todayIso = payload.todayIso ?? getTodayIso();
  const existingClaims = normalizeClaimedRewardIds(prev.claimedRewardIds);
  const alreadyClaimed =
    existingClaims.includes(FIRST_60S_CLAIM_ID) || Boolean(prev.first60sOnboarding?.rewardClaimed);

  const shouldGrantWelcome = !payload.skipped && !alreadyClaimed;
  const nextClaimedIds = shouldGrantWelcome
    ? Array.from(new Set([...existingClaims, FIRST_60S_CLAIM_ID]))
    : existingClaims;

  const updatedBase: UserProgress = {
    ...prev,
    preferredCefrLevel: payload.skipped || (prev.onboardingConfirmed && prev.preferredCefrLevel && (prev.learnerFor !== undefined || !['A1','B1+'].includes(prev.preferredCefrLevel)))
      ? prev.preferredCefrLevel
      : mapCalibrationLevelToPreferredCefr(payload.calibratedLevel),
    onboardingConfirmed: payload.skipped ? prev.onboardingConfirmed : true,
    claimedRewardIds: nextClaimedIds,
    first60sOnboarding: {
      completed: true,
      completedAtIso: todayIso,
      calibratedLevel: payload.calibratedLevel,
      rewardClaimed: alreadyClaimed || shouldGrantWelcome,
      rewardCoinsAwarded: shouldGrantWelcome
        ? FIRST_60S_WELCOME_REWARD_COINS
        : prev.first60sOnboarding?.rewardCoinsAwarded ?? 0,
      selectedPromptsCount: Math.max(0, Math.round(payload.selectedPromptsCount)),
      skipped: Boolean(payload.skipped),
    },
  };

  if (!shouldGrantWelcome) {
    return {
      nextProgress: updatedBase,
      coinsAwarded: 0,
      xpAwarded: 0,
      alreadyClaimed,
    };
  }

  const awarded = awardActivityProgress(updatedBase, {
    xpReward: FIRST_60S_WELCOME_REWARD_XP,
    coinReward: FIRST_60S_WELCOME_REWARD_COINS,
    category: 'prepositions',
    todayIso,
  });

  return {
    nextProgress: awarded.nextProgress,
    coinsAwarded: awarded.awardedCoins,
    xpAwarded: awarded.awardedXp,
    alreadyClaimed: false,
  };
}

export function enqueueStumbleItemInProgress(
  prev: UserProgress,
  payload: {
    id: string;
    lessonId: string;
    exerciseId: string;
    reviewTag: string;
    prompt: string;
    correctAnswer: string;
    missed?: boolean;
    hesitatedMs?: number;
    sourceKind?: ReviewItem['sourceKind'];
    todayIso?: string;
  }
): UserProgress {
  const todayIso = payload.todayIso ?? getTodayIso();
  const isMiss = Boolean(payload.missed);
  const hesitatedMs =
    typeof payload.hesitatedMs === 'number' && Number.isFinite(payload.hesitatedMs)
      ? Math.max(0, Math.round(payload.hesitatedMs))
      : undefined;
  const isHesitation = Boolean(hesitatedMs && hesitatedMs >= HESITATION_THRESHOLD_MS);
  if (!isMiss && !isHesitation) return prev;

  const nextMistakes = { ...prev.mistakeCountsByTag };
  if (isMiss && payload.reviewTag) {
    nextMistakes[payload.reviewTag] = (nextMistakes[payload.reviewTag] ?? 0) + 1;
  }

  const queue = [...(prev.reviewQueue ?? [])];
  const idx = queue.findIndex((item) => item.id === payload.id);
  if (idx >= 0) {
    const existing = queue[idx];
    const prevEase = existing.easeFactor ?? 2.5;
    queue[idx] = {
      ...existing,
      prompt: payload.prompt || existing.prompt,
      correctAnswer: payload.correctAnswer || existing.correctAnswer,
      missedAtIso: todayIso,
      timesMissed: existing.timesMissed + (isMiss ? 1 : 0),
      hesitatedMs: Math.max(existing.hesitatedMs ?? 0, hesitatedMs ?? 0) || undefined,
      easeFactor: isMiss ? Math.max(1.3, Number((prevEase - 0.2).toFixed(2))) : prevEase,
      intervalDays: 0,
      nextReviewDateIso: todayIso,
      sourceKind: payload.sourceKind ?? existing.sourceKind,
    };
  } else {
    queue.push({
      id: payload.id,
      lessonId: payload.lessonId,
      exerciseId: payload.exerciseId,
      reviewTag: payload.reviewTag,
      prompt: payload.prompt,
      correctAnswer: payload.correctAnswer,
      missedAtIso: todayIso,
      timesMissed: isMiss ? 1 : 0,
      timesResolved: 0,
      hesitatedMs,
      easeFactor: isMiss ? 2.3 : 2.5,
      intervalDays: 0,
      nextReviewDateIso: todayIso,
      sourceKind: payload.sourceKind ?? 'lesson',
    });
  }

  return {
    ...prev,
    mistakeCountsByTag: nextMistakes,
    reviewQueue: queue,
  };
}

export function getDueStumbleItems(
  progress: UserProgress,
  todayIso = getTodayIso()
): ReviewItem[] {
  const queue = progress.reviewQueue ?? [];
  return [...queue].sort((a, b) => {
    const aDue = !a.nextReviewDateIso || a.nextReviewDateIso <= todayIso ? 1 : 0;
    const bDue = !b.nextReviewDateIso || b.nextReviewDateIso <= todayIso ? 1 : 0;
    if (aDue !== bDue) return bDue - aDue;
    if (a.timesMissed !== b.timesMissed) return b.timesMissed - a.timesMissed;
    return (b.hesitatedMs ?? 0) - (a.hesitatedMs ?? 0);
  });
}

export function countDueStumbleItems(
  progress: UserProgress,
  todayIso = getTodayIso()
): number {
  return (progress.reviewQueue ?? []).filter(
    (item) => !item.nextReviewDateIso || item.nextReviewDateIso <= todayIso
  ).length;
}

export function reviewStumbleItemInProgress(
  prev: UserProgress,
  payload: {
    reviewId: string;
    rating: StumbleRating;
    todayIso?: string;
  }
): UserProgress {
  const todayIso = payload.todayIso ?? getTodayIso();
  const target = (prev.reviewQueue ?? []).find((item) => item.id === payload.reviewId);
  if (!target) return prev;

  const prevEase = target.easeFactor ?? 2.5;
  const prevInterval = target.intervalDays ?? 0;
  let nextQueue: ReviewItem[];

  if (payload.rating === 'again') {
    const updatedItem: ReviewItem = {
      ...target,
      timesMissed: target.timesMissed + 1,
      intervalDays: 0,
      easeFactor: Math.max(1.3, Number((prevEase - 0.2).toFixed(2))),
      nextReviewDateIso: todayIso,
      lastReviewedAtIso: todayIso,
    };
    nextQueue = prev.reviewQueue.map((item) => (item.id === target.id ? updatedItem : item));
  } else if (payload.rating === 'good') {
    const nextInterval =
      prevInterval <= 0 ? 1 : prevInterval === 1 ? 3 : Math.round(prevInterval * prevEase);
    const nextResolved = target.timesResolved + 1;
    if (nextResolved >= 3 && nextInterval >= 6) {
      nextQueue = prev.reviewQueue.filter((item) => item.id !== target.id);
    } else {
      const updatedItem: ReviewItem = {
        ...target,
        timesResolved: nextResolved,
        intervalDays: nextInterval,
        easeFactor: prevEase,
        nextReviewDateIso: shiftIsoDate(todayIso, nextInterval),
        lastReviewedAtIso: todayIso,
      };
      nextQueue = prev.reviewQueue.map((item) => (item.id === target.id ? updatedItem : item));
    }
  } else {
    // 'easy' graduates quickly when resolved twice or immediately on 1-interval mastery
    const nextResolved = target.timesResolved + 1;
    if (nextResolved >= 2 || prevInterval >= 1) {
      nextQueue = prev.reviewQueue.filter((item) => item.id !== target.id);
    } else {
      const nextInterval = 4;
      const updatedItem: ReviewItem = {
        ...target,
        timesResolved: nextResolved,
        intervalDays: nextInterval,
        easeFactor: Number((prevEase + 0.1).toFixed(2)),
        nextReviewDateIso: shiftIsoDate(todayIso, nextInterval),
        lastReviewedAtIso: todayIso,
      };
      nextQueue = prev.reviewQueue.map((item) => (item.id === target.id ? updatedItem : item));
    }
  }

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

export interface QuickSessionQuestion {
  id: string;
  kind: 'stumble' | 'vocab' | 'calibration';
  reviewItemId?: string;
  vocabCardId?: string;
  sourceLabel: string;
  reviewTag: string;
  prompt: string;
  options: string[];
  correctAnswer: string;
  hint: string;
  spokenSentence: string;
  scene: SceneSpec;
  timesMissed?: number;
  hesitatedMs?: number;
}

const QUICK_SPRINT_DRILLS: Array<{
  id: string;
  minLevel: CefrLevel;
  reviewTag: string;
  prompt: string;
  options: string[];
  correctAnswer: string;
  hint: string;
  spokenSentence: string;
  scene: SceneSpec;
}> = [
  {
    id: 'qs-in-on-box',
    minLevel: 'A1',
    reviewTag: 'prepositions',
    prompt: 'Choose the right spatial word: "The kitten rests ___ the box."',
    options: ['in', 'on', 'under'],
    correctAnswer: 'in',
    hint: 'Enclosed inside four walls uses "in".',
    spokenSentence: 'The kitten rests in the box.',
    scene: {
      sceneId: 'box-place',
      action: 'sitInside',
      mood: 'happy',
      accessibleText: 'Cat sitting inside a box',
      caption: 'IN = inside an enclosure',
    },
  },
  {
    id: 'qs-beside-sofa',
    minLevel: 'A1',
    reviewTag: 'prepositions',
    prompt: 'Choose the best match: "The cat waits quietly ___ the armchair."',
    options: ['beside', 'into', 'through'],
    correctAnswer: 'beside',
    hint: 'Resting next to something without touching on top or entering inside is "beside".',
    spokenSentence: 'The cat waits quietly beside the armchair.',
    scene: {
      sceneId: 'rug-chair',
      action: 'waitBeside',
      mood: 'curious',
      accessibleText: 'Cat sitting beside an armchair',
      caption: 'BESIDE = next to a frame',
    },
  },
  {
    id: 'qs-for-since-a2',
    minLevel: 'A2',
    reviewTag: 'grammar',
    prompt: 'Complete the sentence: "We have practiced English ___ twenty minutes."',
    options: ['for', 'since', 'at'],
    correctAnswer: 'for',
    hint: 'Use "for" before a measured duration ("twenty minutes").',
    spokenSentence: 'We have practiced English for twenty minutes.',
    scene: {
      sceneId: 'calendar-clock',
      action: 'waitBeside',
      mood: 'teaching',
      professorMode: true,
      timeDisplay: { kind: 'clock', label: '20m' },
      accessibleText: 'Professor cat beside a 20-minute timer',
      caption: 'FOR + duration length',
    },
  },
  {
    id: 'qs-make-do-b1',
    minLevel: 'B1',
    reviewTag: 'verbs-perspective',
    prompt: 'Pick the natural verb: "Let’s ___ a quick plan before our trip."',
    options: ['make', 'do', 'say'],
    correctAnswer: 'make',
    hint: 'Creating something new (a plan, a decision, tea) pairs with "make".',
    spokenSentence: 'Let’s make a quick plan before our trip.',
    scene: {
      sceneId: 'word-blocks',
      action: 'makeBuild',
      mood: 'teaching',
      professorMode: true,
      accessibleText: 'Cat building blocks into a plan',
      caption: 'MAKE = build or create an outcome',
    },
  },
  {
    id: 'qs-inversion-b1',
    minLevel: 'B1',
    reviewTag: 'fluency',
    prompt: 'Select the natural emphasis: "Rarely ___ such a calm afternoon."',
    options: ['have I seen', 'I have seen', 'did I saw'],
    correctAnswer: 'have I seen',
    hint: 'Negative/limiting adverbs at the front ("Rarely", "Never") invert auxiliary + subject.',
    spokenSentence: 'Rarely have I seen such a calm afternoon.',
    scene: {
      sceneId: 'cozy-lounge',
      action: 'invertClauses',
      mood: 'teaching',
      professorMode: true,
      accessibleText: 'Professor cat demonstrating sentence inversion',
      caption: 'Rarely + auxiliary + subject',
    },
  },
];

function buildDistractorsForAnswer(
  answer: string,
  tag: string,
  seed: string
): string[] {
  const clean = answer.trim();
  const pools: Record<string, string[]> = {
    prepositions: ['in', 'on', 'at', 'under', 'over', 'beside', 'through', 'into'],
    'pronouns-verbs': ['have', 'has', 'is', 'are', 'was', 'were', 'do', 'does'],
    grammar: ['for', 'since', 'used to', 'am used to', 'will', 'would'],
    perception: ['watch', 'see', 'look at', 'listen to', 'hear'],
    'verbs-perspective': ['make', 'do', 'say', 'tell', 'bring', 'take'],
    fluency: ['Rarely have I seen', 'I rarely have seen', 'has been', 'is used to'],
  };
  const candidates = (pools[tag] ?? pools.prepositions).filter(
    (item) => item.toLowerCase() !== clean.toLowerCase()
  );
  const picked = shuffleDeterministically(candidates, seed).slice(0, 2);
  return shuffleDeterministically([clean, ...picked], `${seed}:opts`);
}

function inferSceneForReviewTag(tag: string, answer: string): SceneSpec {
  const lower = answer.toLowerCase();
  if (lower.includes('under')) {
    return {
      sceneId: 'sofa',
      action: 'hideUnder',
      mood: 'curious',
      accessibleText: 'Cat under the sofa',
      caption: 'Spatial memory review',
    };
  }
  if (lower.includes('over')) {
    return {
      sceneId: 'fence',
      action: 'jumpOver',
      mood: 'happy',
      accessibleText: 'Cat jumping over the fence',
      caption: 'Spatial arc review',
    };
  }
  if (tag === 'prepositions') {
    return {
      sceneId: 'box-place',
      action: lower === 'on' ? 'sitOn' : 'sitInside',
      mood: 'curious',
      accessibleText: 'Cat spatial preposition review',
      caption: 'Spatial frame review',
    };
  }
  if (tag === 'perception') {
    return {
      sceneId: 'bird-perch',
      action: 'watchBird',
      mood: 'curious',
      showBird: true,
      accessibleText: 'Cat perception review',
      caption: 'Perception focus review',
    };
  }
  return {
    sceneId: 'studio-neutral',
    action: 'idle',
    mood: 'teaching',
    professorMode: true,
    accessibleText: 'Professor cat quick review',
    caption: 'Smart Stumble Review',
  };
}

export function buildQuickSessionItems(
  progress: UserProgress,
  todayIso = getTodayIso(),
  limit = 5
): QuickSessionQuestion[] {
  const items: QuickSessionQuestion[] = [];
  const usedIds = new Set<string>();

  // 1. Prioritize due Stumble Deck items
  const stumbleItems = getDueStumbleItems(progress, todayIso);
  for (const item of stumbleItems) {
    if (items.length >= limit) break;
    const isDue = !item.nextReviewDateIso || item.nextReviewDateIso <= todayIso;
    if (!isDue && stumbleItems.length > 2) continue;

    items.push({
      id: `stumble:${item.id}`,
      kind: 'stumble',
      reviewItemId: item.id,
      sourceLabel: item.hesitatedMs ? 'Hesitated Item' : 'Stumble Deck',
      reviewTag: item.reviewTag,
      prompt: item.prompt,
      options: buildDistractorsForAnswer(item.correctAnswer, item.reviewTag, item.id),
      correctAnswer: item.correctAnswer,
      hint: `Review focus: ${item.reviewTag.replace(/-/g, ' ')}.`,
      spokenSentence: item.correctAnswer.includes(' ')
        ? item.correctAnswer
        : item.prompt.replace(/___/g, item.correctAnswer),
      scene: inferSceneForReviewTag(item.reviewTag, item.correctAnswer),
      timesMissed: item.timesMissed,
      hesitatedMs: item.hesitatedMs,
    });
    usedIds.add(item.id);
  }

  // 2. Add due / challenging Vocab SRS items
  const summaryMap = new Map<string, VocabCardSummary>(
    VOCAB_CARD_SUMMARIES.map((entry) => [entry.id, entry])
  );
  const dueVocab = Object.values(progress.vocabSrs ?? {})
    .filter(
      (srs) =>
        Boolean(srs.flaggedChallenging) || (Boolean(srs.dueDateIso) && srs.dueDateIso <= todayIso)
    )
    .sort((a, b) => Number(Boolean(b.flaggedChallenging)) - Number(Boolean(a.flaggedChallenging)));

  for (const srs of dueVocab) {
    if (items.length >= limit) break;
    const summary = summaryMap.get(srs.cardId);
    if (!summary) continue;

    const otherMeanings = shuffleDeterministically(
      VOCAB_CARD_SUMMARIES.filter((v) => v.id !== summary.id).map((v) => v.meaning),
      `vocab:${summary.id}`
    ).slice(0, 2);

    items.push({
      id: `vocab:${summary.id}`,
      kind: 'vocab',
      vocabCardId: summary.id,
      sourceLabel: 'Vocab Recall',
      reviewTag: summary.reviewTags[0] ?? 'vocabulary',
      prompt: `What does "${summary.word}" mean in English?`,
      options: shuffleDeterministically([summary.meaning, ...otherMeanings], `vopts:${summary.id}`),
      correctAnswer: summary.meaning,
      hint: `From lesson: ${summary.sourceLessonTitle}`,
      spokenSentence: summary.word,
      scene: {
        sceneId: 'word-blocks',
        action: 'inspectClues',
        mood: 'curious',
        accessibleText: `Word study card for ${summary.word}`,
        caption: summary.word,
      },
    });
  }

  // 3. Fill remaining slots with calibrated quick drills
  const preferred = progress.preferredCefrLevel ?? 'A1';
  const sortedDrills = [...QUICK_SPRINT_DRILLS].sort((a, b) => {
    const aFit =
      isAdvancedPreference(preferred)
        ? a.minLevel === 'B1' || a.minLevel === 'A2'
          ? 0
          : 1
        : a.minLevel === 'A1'
          ? 0
          : 1;
    const bFit =
      isAdvancedPreference(preferred)
        ? b.minLevel === 'B1' || b.minLevel === 'A2'
          ? 0
          : 1
        : b.minLevel === 'A1'
          ? 0
          : 1;
    return aFit - bFit;
  });

  for (const drill of sortedDrills) {
    if (items.length >= limit) break;
    if (usedIds.has(drill.id)) continue;
    items.push({
      id: drill.id,
      kind: 'calibration',
      sourceLabel: `Quick Drill · ${drill.minLevel}`,
      reviewTag: drill.reviewTag,
      prompt: drill.prompt,
      options: drill.options,
      correctAnswer: drill.correctAnswer,
      hint: drill.hint,
      spokenSentence: drill.spokenSentence,
      scene: drill.scene,
    });
  }

  return items;
}

export function completeQuickSessionInProgress(
  prev: UserProgress,
  payload: {
    outcomes: Array<{ reviewItemId?: string; rating: StumbleRating }>;
    correctCount: number;
    totalCount: number;
    todayIso?: string;
  }
): {
  nextProgress: UserProgress;
  awardedXp: number;
  awardedCoins: number;
  dailyGoalCoinsAwarded: number;
  dailyBonusClaimed: boolean;
} {
  const todayIso = payload.todayIso ?? getTodayIso();
  let draft = prev;

  for (const outcome of payload.outcomes) {
    if (outcome.reviewItemId) {
      draft = reviewStumbleItemInProgress(draft, {
        reviewId: outcome.reviewItemId,
        rating: outcome.rating,
        todayIso,
      });
    }
  }

  const dailyClaimId = `quick-session:${todayIso}`;
  const claimedIds = normalizeClaimedRewardIds(draft.claimedRewardIds);
  const alreadyClaimedToday = claimedIds.includes(dailyClaimId);
  const coinReward = alreadyClaimedToday ? QUICK_SESSION_REPEAT_COINS : QUICK_SESSION_DAILY_COINS;
  const xpReward = Math.max(15, payload.correctCount * 6 + 5);

  const nextClaimedIds = alreadyClaimedToday ? claimedIds : [...claimedIds, dailyClaimId];
  const withSessionStats: UserProgress = {
    ...draft,
    claimedRewardIds: nextClaimedIds,
    quickSessionsCompleted: (draft.quickSessionsCompleted ?? 0) + 1,
    lastQuickSessionDateIso: todayIso,
    totalCorrectAnswers: draft.totalCorrectAnswers + Math.max(0, payload.correctCount),
    totalAnswers: draft.totalAnswers + Math.max(0, payload.totalCount),
  };

  const awarded = awardActivityProgress(withSessionStats, {
    xpReward,
    coinReward,
    category: 'fluency',
    todayIso,
  });

  return {
    nextProgress: {
      ...awarded.nextProgress,
      unlockedBadgeIds: evaluateUnlockedBadges(awarded.nextProgress),
    },
    awardedXp: awarded.awardedXp,
    awardedCoins: awarded.awardedCoins,
    dailyGoalCoinsAwarded: awarded.dailyGoalCoinsAwarded,
    dailyBonusClaimed: !alreadyClaimedToday,
  };
}
