import { isKidsRestrictedTrack } from './dashboardBannerEngine.ts';
import {
  checkSentenceOrder,
  checkTypedAnswer,
  getTodayIso,
  shuffleDeterministically,
} from './progressEngine.ts';
import { enqueueStumbleItemInProgress } from './retentionEngine.ts';
import { calculateNextSrsState, formatSrsIntervalLabel } from './vocabDeckEngine.ts';
import type { SceneSpec, UserProgress, VocabCardProgress } from '../types/learning.ts';

/**
 * CatEnglish #32 P0 — Standalone 5–8 min A1 Pilot: See -> Say -> Act -> Recall.
 *
 * Pure, zero-DOM, zero-timer, zero-penalty engine reusing the existing
 * `calculateNextSrsState` / `vocabSrs` and `enqueueStumbleItemInProgress` / `reviewQueue`
 * schedulers. Target bounds: 3–5 phrases (4), 10–20 active retrieval attempts (12 base,
 * up to 20 with delayed changed-context retries for missed phrases).
 */

export type RecallPilotStage = 'see' | 'say' | 'act' | 'recall';

export interface RecallPilotPhrase {
  readonly id: string;
  readonly vocabCardId: string;
  readonly sourceLessonId: string;
  readonly reviewTag: string;
  readonly targetWord: string;
  readonly phrase: string;
  readonly acceptedPhrases: readonly string[];
  readonly wordTokens: readonly string[];
  readonly distractorTokens: readonly string[];
  readonly retryPrompt: string;
  readonly ruCue: string;
  readonly esCue: string;
  readonly visualHint: string;
  readonly seeScene: SceneSpec;
  readonly sayScene: SceneSpec;
  readonly actOptions: readonly {
    readonly id: string;
    readonly label: string;
    readonly isCorrect: boolean;
    readonly scene: SceneSpec;
  }[];
  /** Changed living 3D context used when a missed phrase returns later in the session. */
  readonly retryScene: SceneSpec;
  readonly recallScene: SceneSpec;
}

export interface RecallPilotStep {
  readonly key: string;
  readonly phraseId: string;
  readonly vocabCardId: string;
  readonly stage: RecallPilotStage;
  readonly isDelayedRetry: boolean;
  readonly isActiveRetrieval: boolean;
  readonly scene: SceneSpec;
  readonly prompt: string;
  readonly wordBank: readonly string[];
  readonly actOptions?: readonly {
    readonly id: string;
    readonly label: string;
    readonly isCorrect: boolean;
    readonly scene: SceneSpec;
  }[];
}

export interface RecallPilotAttemptRecord {
  readonly stepKey: string;
  readonly phraseId: string;
  readonly vocabCardId: string;
  readonly stage: RecallPilotStage;
  readonly isDelayedRetry: boolean;
  readonly correct: boolean;
  readonly method: 'voice' | 'word-builder' | 'typed' | 'visual-choice';
  readonly usedFallback: boolean;
}

export interface RecallPilotSessionState {
  readonly steps: readonly RecallPilotStep[];
  readonly currentIndex: number;
  readonly attempts: readonly RecallPilotAttemptRecord[];
  readonly missedPhraseIds: readonly string[];
  readonly scheduledRetryPhraseIds: readonly string[];
  readonly kidsSafeMode: boolean;
  readonly maxActiveAttempts: number;
}

export interface RecallPilotPhraseOutcome {
  readonly phraseId: string;
  readonly vocabCardId: string;
  readonly phrase: string;
  readonly missedAny: boolean;
  readonly retriedInNewContext: boolean;
  readonly retrySucceeded: boolean;
  readonly nextSrs: VocabCardProgress;
  readonly nextDueLabel: string;
}

export const RECALL_PILOT_MIN_ACTIVE_ATTEMPTS = 10;
export const RECALL_PILOT_MAX_ACTIVE_ATTEMPTS = 20;
export const RECALL_PILOT_DELAY_GAP = 2;

export const RECALL_PILOT_A1_PHRASES: readonly RecallPilotPhrase[] = [
  {
    id: 'rp-beside',
    vocabCardId: 'vc-beside',
    sourceLessonId: 'in-on-at',
    reviewTag: 'prepositions',
    targetWord: 'beside',
    phrase: 'The cat sits beside the chair.',
    acceptedPhrases: [
      'The cat sits beside the chair',
      'The cat sits next to the chair',
      'A cat sits beside the chair',
      'A cat sits next to the chair',
      'Cat sits beside the chair',
      'Cat sits next to the chair',
      'The cat is beside the chair',
      'The cat is next to the chair',
    ],
    wordTokens: ['The', 'cat', 'sits', 'beside', 'the', 'chair'],
    distractorTokens: ['under', 'over'],
    retryPrompt: 'New spot! Say where the cat waits by the sofa:',
    ruCue: 'Кот сидит рядом (сбоку).',
    esCue: 'El gato está al lado.',
    visualHint: 'Beside = right next to the side, not on top or inside.',
    seeScene: {
      sceneId: 'rug-chair',
      action: 'waitBeside',
      mood: 'happy',
      accessibleText: 'A cat sitting calmly beside a chair.',
      caption: 'The cat sits beside the chair.',
    },
    sayScene: {
      sceneId: 'rug-chair',
      action: 'speakTo',
      mood: 'curious',
      accessibleText: 'A cat listening beside a chair.',
      caption: 'Say or build the phrase',
    },
    actOptions: [
      {
        id: 'beside',
        label: 'Beside',
        isCorrect: true,
        scene: {
          sceneId: 'rug-chair',
          action: 'waitBeside',
          mood: 'happy',
          accessibleText: 'Cat resting beside the chair.',
          caption: 'Beside the chair',
        },
      },
      {
        id: 'on',
        label: 'On',
        isCorrect: false,
        scene: {
          sceneId: 'table-counter',
          action: 'sitOn',
          mood: 'curious',
          accessibleText: 'Cat sitting on top of the table.',
          caption: 'On top of the table',
        },
      },
      {
        id: 'in',
        label: 'In',
        isCorrect: false,
        scene: {
          sceneId: 'box-place',
          action: 'sitInside',
          mood: 'curious',
          accessibleText: 'Cat sitting inside a box.',
          caption: 'Inside the box',
        },
      },
    ],
    recallScene: {
      sceneId: 'rug-chair',
      action: 'waitBeside',
      mood: 'curious',
      accessibleText: 'Cat waiting right beside a chair.',
      caption: 'Where is the cat?',
    },
    retryScene: {
      sceneId: 'doorway',
      action: 'waitBeside',
      mood: 'curious',
      stageTheme: 'garden',
      accessibleText: 'Cat waiting beside a doorway in warm sunlight.',
      caption: 'New context: beside the doorway',
    },
  },
  {
    id: 'rp-under',
    vocabCardId: 'vc-beneath-under',
    sourceLessonId: 'position-and-movement',
    reviewTag: 'prepositions',
    targetWord: 'under',
    phrase: 'The cat hides under the sofa.',
    acceptedPhrases: [
      'The cat hides under the sofa',
      'The cat hides underneath the sofa',
      'The cat is under the sofa',
      'The cat is underneath the sofa',
      'A cat hides under the sofa',
      'Cat hides under the sofa',
      'The cat hides below the sofa',
    ],
    wordTokens: ['The', 'cat', 'hides', 'under', 'the', 'sofa'],
    distractorTokens: ['on', 'past'],
    retryPrompt: 'New spot! Where did the cat hide this time?',
    ruCue: 'Кот прячется под диваном.',
    esCue: 'El gato se esconde debajo del sofá.',
    visualHint: 'Under = tucked below a cover or roof.',
    seeScene: {
      sceneId: 'sofa',
      action: 'hideUnder',
      mood: 'happy',
      accessibleText: 'A cat hiding under a sofa.',
      caption: 'The cat hides under the sofa.',
    },
    sayScene: {
      sceneId: 'sofa',
      action: 'peekOut',
      mood: 'curious',
      accessibleText: 'A cat peeking from under a sofa.',
      caption: 'Say or build the phrase',
    },
    actOptions: [
      {
        id: 'under',
        label: 'Under',
        isCorrect: true,
        scene: {
          sceneId: 'sofa',
          action: 'hideUnder',
          mood: 'happy',
          accessibleText: 'Cat hiding underneath the sofa.',
          caption: 'Under the sofa',
        },
      },
      {
        id: 'over',
        label: 'Over',
        isCorrect: false,
        scene: {
          sceneId: 'fence',
          action: 'jumpOver',
          mood: 'curious',
          accessibleText: 'Cat jumping over a fence.',
          caption: 'Over the fence',
        },
      },
      {
        id: 'beside',
        label: 'Beside',
        isCorrect: false,
        scene: {
          sceneId: 'rug-chair',
          action: 'waitBeside',
          mood: 'curious',
          accessibleText: 'Cat waiting beside a chair.',
          caption: 'Beside the chair',
        },
      },
    ],
    recallScene: {
      sceneId: 'sofa',
      action: 'hideUnder',
      mood: 'curious',
      accessibleText: 'Cat tucked underneath the sofa.',
      caption: 'Build the phrase from memory',
    },
    retryScene: {
      sceneId: 'table-counter',
      action: 'hideUnder',
      mood: 'curious',
      stageTheme: 'cafe',
      accessibleText: 'Cat hiding underneath a wooden table.',
      caption: 'New context: under the table',
    },
  },
  {
    id: 'rp-through',
    vocabCardId: 'vc-through',
    sourceLessonId: 'position-and-movement',
    reviewTag: 'movement-prepositions',
    targetWord: 'through',
    phrase: 'The cat walks through the tunnel.',
    acceptedPhrases: [
      'The cat walks through the tunnel',
      'The cat goes through the tunnel',
      'The cat runs through the tunnel',
      'The cat moves through the tunnel',
      'A cat walks through the tunnel',
      'A cat runs through the tunnel',
      'Cat walks through the tunnel',
    ],
    wordTokens: ['The', 'cat', 'walks', 'through', 'the', 'tunnel'],
    distractorTokens: ['past', 'in'],
    retryPrompt: 'New angle! How does the cat cross inside the tunnel?',
    ruCue: 'Кот проходит сквозь туннель.',
    esCue: 'El gato camina por el túnel.',
    visualHint: 'Through = entering one opening and exiting the other side.',
    seeScene: {
      sceneId: 'tunnel-path',
      action: 'moveThrough',
      mood: 'happy',
      accessibleText: 'A cat walking straight through a tunnel.',
      caption: 'The cat walks through the tunnel.',
    },
    sayScene: {
      sceneId: 'tunnel-path',
      action: 'moveThrough',
      mood: 'curious',
      accessibleText: 'A cat moving through an archway tunnel.',
      caption: 'Say or build the phrase',
    },
    actOptions: [
      {
        id: 'through',
        label: 'Through',
        isCorrect: true,
        scene: {
          sceneId: 'tunnel-path',
          action: 'moveThrough',
          mood: 'happy',
          accessibleText: 'Cat passing right through the tunnel.',
          caption: 'Through the tunnel',
        },
      },
      {
        id: 'past',
        label: 'Past',
        isCorrect: false,
        scene: {
          sceneId: 'box-place',
          action: 'movePast',
          mood: 'curious',
          accessibleText: 'Cat walking past a box.',
          caption: 'Past the box',
        },
      },
      {
        id: 'under',
        label: 'Under',
        isCorrect: false,
        scene: {
          sceneId: 'sofa',
          action: 'hideUnder',
          mood: 'curious',
          accessibleText: 'Cat hiding under a sofa.',
          caption: 'Under the sofa',
        },
      },
    ],
    recallScene: {
      sceneId: 'tunnel-path',
      action: 'moveThrough',
      mood: 'curious',
      accessibleText: 'Cat crossing inside the tunnel.',
      caption: 'In one side, out the other',
    },
    retryScene: {
      sceneId: 'doorway',
      action: 'moveThrough',
      mood: 'happy',
      stageTheme: 'garden',
      accessibleText: 'Cat passing through an open sunny doorway.',
      caption: 'New context: through the doorway',
    },
  },
  {
    id: 'rp-past',
    vocabCardId: 'vc-past',
    sourceLessonId: 'position-and-movement',
    reviewTag: 'movement-prepositions',
    targetWord: 'past',
    phrase: 'The cat walks past the box.',
    acceptedPhrases: [
      'The cat walks past the box',
      'The cat goes past the box',
      'The cat runs past the box',
      'The cat moves past the box',
      'A cat walks past the box',
      'Cat walks past the box',
      'The cat passes the box',
    ],
    wordTokens: ['The', 'cat', 'walks', 'past', 'the', 'box'],
    distractorTokens: ['into', 'through'],
    retryPrompt: 'New spot! The cat glides right by without going in:',
    ruCue: 'Кот проходит мимо коробки.',
    esCue: 'El gato pasa junto a la caja.',
    visualHint: 'Past = gliding alongside and continuing beyond without entering.',
    seeScene: {
      sceneId: 'box-place',
      action: 'movePast',
      mood: 'happy',
      accessibleText: 'A cat walking cleanly past a cardboard box.',
      caption: 'The cat walks past the box.',
    },
    sayScene: {
      sceneId: 'box-place',
      action: 'movePast',
      mood: 'curious',
      accessibleText: 'A cat passing alongside a box.',
      caption: 'Say or build the phrase',
    },
    actOptions: [
      {
        id: 'past',
        label: 'Past',
        isCorrect: true,
        scene: {
          sceneId: 'box-place',
          action: 'movePast',
          mood: 'happy',
          accessibleText: 'Cat gliding past the box.',
          caption: 'Past the box',
        },
      },
      {
        id: 'inside',
        label: 'In',
        isCorrect: false,
        scene: {
          sceneId: 'box-place',
          action: 'sitInside',
          mood: 'curious',
          accessibleText: 'Cat sitting inside the box.',
          caption: 'Inside the box',
        },
      },
      {
        id: 'through',
        label: 'Through',
        isCorrect: false,
        scene: {
          sceneId: 'tunnel-path',
          action: 'moveThrough',
          mood: 'curious',
          accessibleText: 'Cat moving through the tunnel.',
          caption: 'Through the tunnel',
        },
      },
    ],
    recallScene: {
      sceneId: 'box-place',
      action: 'movePast',
      mood: 'curious',
      accessibleText: 'Cat walking right past the box.',
      caption: 'Build the phrase from memory',
    },
    retryScene: {
      sceneId: 'fence',
      action: 'movePast',
      mood: 'curious',
      stageTheme: 'garden',
      accessibleText: 'Cat walking along past a white garden fence.',
      caption: 'New context: past the fence',
    },
  },
];

export function getRecallPilotPhraseById(phraseId: string): RecallPilotPhrase {
  return (
    RECALL_PILOT_A1_PHRASES.find((p) => p.id === phraseId) ??
    RECALL_PILOT_A1_PHRASES[0]
  );
}

/**
 * Builds the deterministic initial session plan:
 * For each phrase: `see` (exposure) -> `say` (retrieval) -> `act` (retrieval) -> `recall` (retrieval).
 * With 4 phrases that gives 4 exposure steps + 12 active retrieval attempts (inside 10–20).
 */
export function createRecallPilotSession(
  progress: Pick<UserProgress, 'track' | 'learnerFor'>,
  phrases: readonly RecallPilotPhrase[] = RECALL_PILOT_A1_PHRASES
): RecallPilotSessionState {
  const kidsSafeMode = isKidsRestrictedTrack({
    track: progress.track,
    learnerFor: progress.learnerFor,
  });

  const steps: RecallPilotStep[] = [];
  for (const phrase of phrases) {
    const bank = shuffleDeterministically(
      [...phrase.wordTokens, ...phrase.distractorTokens],
      `rp-bank-${phrase.id}`
    );
    const actChoices = shuffleDeterministically(
      [...phrase.actOptions],
      `rp-act-${phrase.id}`
    );

    steps.push({
      key: `${phrase.id}:see`,
      phraseId: phrase.id,
      vocabCardId: phrase.vocabCardId,
      stage: 'see',
      isDelayedRetry: false,
      isActiveRetrieval: false,
      scene: phrase.seeScene,
      prompt: phrase.phrase,
      wordBank: bank,
    });
    steps.push({
      key: `${phrase.id}:say`,
      phraseId: phrase.id,
      vocabCardId: phrase.vocabCardId,
      stage: 'say',
      isDelayedRetry: false,
      isActiveRetrieval: true,
      scene: phrase.sayScene,
      prompt: kidsSafeMode
        ? 'Tap the words to say the phrase:'
        : 'Say it aloud, or build it below:',
      wordBank: bank,
    });
    steps.push({
      key: `${phrase.id}:act`,
      phraseId: phrase.id,
      vocabCardId: phrase.vocabCardId,
      stage: 'act',
      isDelayedRetry: false,
      isActiveRetrieval: true,
      scene: phrase.seeScene,
      prompt: `Pick the move for "${phrase.targetWord}":`,
      wordBank: bank,
      actOptions: actChoices,
    });
    steps.push({
      key: `${phrase.id}:recall`,
      phraseId: phrase.id,
      vocabCardId: phrase.vocabCardId,
      stage: 'recall',
      isDelayedRetry: false,
      isActiveRetrieval: true,
      scene: phrase.recallScene,
      prompt: 'Build or type the full phrase:',
      wordBank: bank,
    });
  }

  return {
    steps,
    currentIndex: 0,
    attempts: [],
    missedPhraseIds: [],
    scheduledRetryPhraseIds: [],
    kidsSafeMode,
    maxActiveAttempts: RECALL_PILOT_MAX_ACTIVE_ATTEMPTS,
  };
}

/**
 * Checks a typed or spoken phrase against the target plus natural English alternatives.
 * Uses the repository's canonical `checkTypedAnswer` normalizer (case/punctuation tolerant).
 */
export function evaluateRecallPilotText(
  phrase: RecallPilotPhrase,
  input: string
): boolean {
  const cleaned = input.trim();
  if (!cleaned) return false;
  return checkTypedAnswer(cleaned, phrase.phrase, [...phrase.acceptedPhrases]);
}

/**
 * Checks ordered word-builder tokens against either the canonical phrase
 * or any accepted alternative phrase.
 */
export function evaluateRecallPilotTokens(
  phrase: RecallPilotPhrase,
  selectedTokens: readonly string[]
): boolean {
  if (selectedTokens.length === 0) return false;
  if (checkSentenceOrder([...selectedTokens], phrase.phrase)) return true;
  return phrase.acceptedPhrases.some((alt) =>
    checkSentenceOrder([...selectedTokens], alt)
  );
}

/**
 * Inserts a delayed retry step in a CHANGED living 3D context after a miss.
 * Never exceeds `RECALL_PILOT_MAX_ACTIVE_ATTEMPTS` total active retrieval steps.
 * Guarantees at most one delayed retry per missed phrase so the session stays 5–8 min.
 */
export function recordRecallPilotAttempt(
  state: RecallPilotSessionState,
  attempt: Omit<RecallPilotAttemptRecord, 'stepKey' | 'phraseId' | 'vocabCardId' | 'stage' | 'isDelayedRetry'>
): RecallPilotSessionState {
  const step = state.steps[state.currentIndex];
  if (!step || !step.isActiveRetrieval) return state;

  const record: RecallPilotAttemptRecord = {
    stepKey: step.key,
    phraseId: step.phraseId,
    vocabCardId: step.vocabCardId,
    stage: step.stage,
    isDelayedRetry: step.isDelayedRetry,
    correct: attempt.correct,
    method: attempt.method,
    usedFallback: attempt.usedFallback,
  };

  const nextAttempts = [...state.attempts, record];
  const missedSet = new Set(state.missedPhraseIds);
  const scheduledSet = new Set(state.scheduledRetryPhraseIds);
  let nextSteps = [...state.steps];

  if (!attempt.correct) {
    missedSet.add(step.phraseId);
    const activePlannedCount = nextSteps.filter((s) => s.isActiveRetrieval).length;
    if (
      !step.isDelayedRetry &&
      !scheduledSet.has(step.phraseId) &&
      activePlannedCount < state.maxActiveAttempts
    ) {
      const phrase = getRecallPilotPhraseById(step.phraseId);
      const retryBank = shuffleDeterministically(
        [...phrase.wordTokens, ...phrase.distractorTokens],
        `rp-retry-${phrase.id}`
      );
      const retryStep: RecallPilotStep = {
        key: `${phrase.id}:recall-retry`,
        phraseId: phrase.id,
        vocabCardId: phrase.vocabCardId,
        stage: 'recall',
        isDelayedRetry: true,
        isActiveRetrieval: true,
        scene: phrase.retryScene,
        prompt: phrase.retryPrompt,
        wordBank: retryBank,
      };
      // Place at least RECALL_PILOT_DELAY_GAP steps later (or at end if near completion)
      const insertAt = Math.min(
        nextSteps.length,
        state.currentIndex + 1 + RECALL_PILOT_DELAY_GAP
      );
      nextSteps.splice(insertAt, 0, retryStep);
      scheduledSet.add(step.phraseId);
    }
  }

  return {
    ...state,
    steps: nextSteps,
    attempts: nextAttempts,
    missedPhraseIds: Array.from(missedSet),
    scheduledRetryPhraseIds: Array.from(scheduledSet),
  };
}

export function advanceRecallPilotStep(
  state: RecallPilotSessionState
): RecallPilotSessionState {
  if (state.currentIndex >= state.steps.length - 1) {
    return {
      ...state,
      currentIndex: state.steps.length,
    };
  }
  return {
    ...state,
    currentIndex: state.currentIndex + 1,
  };
}

export function isRecallPilotComplete(state: RecallPilotSessionState): boolean {
  return state.currentIndex >= state.steps.length;
}

export function summarizeRecallPilotResults(
  state: RecallPilotSessionState,
  prevVocabSrs: Record<string, VocabCardProgress>,
  todayIso = getTodayIso(),
  phrases: readonly RecallPilotPhrase[] = RECALL_PILOT_A1_PHRASES
): {
  totalActiveAttempts: number;
  correctAttempts: number;
  fallbackCount: number;
  voiceCount: number;
  outcomes: RecallPilotPhraseOutcome[];
} {
  const missedSet = new Set(state.missedPhraseIds);
  const outcomes: RecallPilotPhraseOutcome[] = phrases.map((phrase) => {
    const phraseAttempts = state.attempts.filter((a) => a.phraseId === phrase.id);
    const missedAny = missedSet.has(phrase.id);
    const retryAttempt = phraseAttempts.find((a) => a.isDelayedRetry);
    const rating = missedAny ? 'again' : 'good';
    const nextSrs = calculateNextSrsState(
      prevVocabSrs[phrase.vocabCardId],
      phrase.vocabCardId,
      rating,
      todayIso
    );
    return {
      phraseId: phrase.id,
      vocabCardId: phrase.vocabCardId,
      phrase: phrase.phrase,
      missedAny,
      retriedInNewContext: Boolean(retryAttempt),
      retrySucceeded: Boolean(retryAttempt?.correct),
      nextSrs,
      nextDueLabel: formatSrsIntervalLabel(
        nextSrs.intervalDays,
        nextSrs.dueDateIso,
        todayIso
      ),
    };
  });

  return {
    totalActiveAttempts: state.attempts.length,
    correctAttempts: state.attempts.filter((a) => a.correct).length,
    fallbackCount: state.attempts.filter((a) => a.usedFallback).length,
    voiceCount: state.attempts.filter((a) => a.method === 'voice').length,
    outcomes,
  };
}

/**
 * Commits pilot outcomes strictly through existing canonical progress structures:
 * - `vocabSrs[cardId]` via `calculateNextSrsState` ('again' if missed any time, 'good' if clean)
 * - `reviewQueue` via `enqueueStumbleItemInProgress` for any missed phrase
 *
 * Zero new schedulers, zero unverified coins/rewards, zero timers or streak penalties.
 */
export function applyRecallPilotToProgress(
  prev: UserProgress,
  state: RecallPilotSessionState,
  todayIso = getTodayIso(),
  phrases: readonly RecallPilotPhrase[] = RECALL_PILOT_A1_PHRASES
): {
  nextProgress: UserProgress;
  outcomes: RecallPilotPhraseOutcome[];
  totalActiveAttempts: number;
  correctAttempts: number;
} {
  const summary = summarizeRecallPilotResults(state, prev.vocabSrs, todayIso, phrases);
  const nextVocabSrs = { ...prev.vocabSrs };
  let draft: UserProgress = prev;

  for (const outcome of summary.outcomes) {
    nextVocabSrs[outcome.vocabCardId] = outcome.nextSrs;
    if (outcome.missedAny) {
      const phrase = getRecallPilotPhraseById(outcome.phraseId);
      draft = enqueueStumbleItemInProgress(draft, {
        id: `recall-pilot:${phrase.id}`,
        lessonId: phrase.sourceLessonId,
        exerciseId: phrase.id,
        reviewTag: phrase.reviewTag,
        prompt: phrase.retryPrompt,
        correctAnswer: phrase.targetWord,
        missed: true,
        sourceKind: 'quick-session',
        todayIso,
      });
    }
  }

  return {
    nextProgress: {
      ...draft,
      vocabSrs: nextVocabSrs,
      totalCorrectAnswers: draft.totalCorrectAnswers + summary.correctAttempts,
      totalAnswers: draft.totalAnswers + summary.totalActiveAttempts,
    },
    outcomes: summary.outcomes,
    totalActiveAttempts: summary.totalActiveAttempts,
    correctAttempts: summary.correctAttempts,
  };
}

export const RECALL_PILOT_SPEECH_LANG = 'en-US';

export interface OnDeviceSpeechRecognitionAlternative {
  transcript?: string;
}

export interface OnDeviceSpeechRecognitionResult {
  0?: OnDeviceSpeechRecognitionAlternative;
}

export interface OnDeviceSpeechRecognitionEvent {
  results?: ArrayLike<OnDeviceSpeechRecognitionResult>;
}

export interface OnDeviceSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  processLocally?: boolean;
  onresult: ((event: OnDeviceSpeechRecognitionEvent) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

export interface OnDeviceSpeechRecognitionCtor {
  new (): OnDeviceSpeechRecognition;
  available?: (options: { langs: string[]; processLocally: boolean }) => Promise<string> | string;
}

export type OnDeviceSpeechFailureReason =
  | 'kids-safe'
  | 'unsupported'
  | 'no-process-locally'
  | 'pack-unavailable'
  | 'check-failed'
  | 'cancelled'
  | 'permission-or-start-failed';

export type OnDeviceSpeechCheckResult =
  | { ok: true; lang: string }
  | { ok: false; reason: OnDeviceSpeechFailureReason };

export type OnDeviceSpeechStartResult =
  | { ok: true; recognition: OnDeviceSpeechRecognition; lang: string }
  | { ok: false; reason: OnDeviceSpeechFailureReason };

function hasPrototypeProcessLocally(ctor: OnDeviceSpeechRecognitionCtor): boolean {
  const proto = (ctor as unknown as { prototype?: object }).prototype;
  return Boolean(proto && 'processLocally' in proto);
}

/**
 * Pure synchronous feature detection (never calls `available()`, never constructs
 * `SpeechRecognition`, and never triggers language-pack downloads).
 */
export function hasOnDeviceSpeechApi(
  ctor: OnDeviceSpeechRecognitionCtor | null
): ctor is OnDeviceSpeechRecognitionCtor {
  if (!ctor || typeof ctor !== 'function') return false;
  if (typeof ctor.available !== 'function') return false;
  return hasPrototypeProcessLocally(ctor);
}

/**
 * Strictly verifies whether on-device (offline, browser-local) SpeechRecognition
 * is supported and its language pack is ALREADY installed (`available`).
 * Never calls `install()`, never instantiates `SpeechRecognition`, and never
 * permits server-backed Web Speech recognition.
 */
export async function checkOnDeviceSpeechSupport(params: {
  kidsSafeMode: boolean;
  ctor: OnDeviceSpeechRecognitionCtor | null;
  lang?: string;
  isCancelled?: () => boolean;
}): Promise<OnDeviceSpeechCheckResult> {
  const lang = params.lang ?? RECALL_PILOT_SPEECH_LANG;
  if (params.kidsSafeMode) return { ok: false, reason: 'kids-safe' };
  if (params.isCancelled?.()) return { ok: false, reason: 'cancelled' };
  if (!params.ctor || typeof params.ctor !== 'function') {
    return { ok: false, reason: 'unsupported' };
  }
  if (typeof params.ctor.available !== 'function') {
    return { ok: false, reason: 'unsupported' };
  }
  if (!hasPrototypeProcessLocally(params.ctor)) {
    return { ok: false, reason: 'no-process-locally' };
  }

  let status: unknown;
  try {
    status = await params.ctor.available({ langs: [lang], processLocally: true });
  } catch {
    if (params.isCancelled?.()) return { ok: false, reason: 'cancelled' };
    return { ok: false, reason: 'check-failed' };
  }

  if (params.isCancelled?.()) return { ok: false, reason: 'cancelled' };
  if (status !== 'available') {
    return { ok: false, reason: 'pack-unavailable' };
  }

  return { ok: true, lang };
}

/**
 * Re-verifies on-device availability, checks cancellation after every async step,
 * sets `processLocally = true` BEFORE calling `start()`, and fails closed to
 * Blocks/Type without ever starting network speech recognition.
 */
export async function startOnDeviceSpeechRecognition(params: {
  kidsSafeMode: boolean;
  ctor: OnDeviceSpeechRecognitionCtor | null;
  lang?: string;
  isCancelled?: () => boolean;
  onResult: (transcript: string) => void;
  onError: (errorCode?: string) => void;
  onEnd: () => void;
}): Promise<OnDeviceSpeechStartResult> {
  const check = await checkOnDeviceSpeechSupport({
    kidsSafeMode: params.kidsSafeMode,
    ctor: params.ctor,
    lang: params.lang,
    isCancelled: params.isCancelled,
  });
  if (!check.ok || !params.ctor) {
    return check.ok ? { ok: false, reason: 'unsupported' } : check;
  }

  let rec: OnDeviceSpeechRecognition;
  try {
    rec = new params.ctor();
  } catch {
    return { ok: false, reason: 'unsupported' };
  }

  if (params.isCancelled?.()) {
    try {
      rec.abort();
    } catch {
      // Ignore abort failures on never-started instance
    }
    return { ok: false, reason: 'cancelled' };
  }

  if (!('processLocally' in rec)) {
    return { ok: false, reason: 'no-process-locally' };
  }

  try {
    rec.processLocally = true;
  } catch {
    return { ok: false, reason: 'no-process-locally' };
  }

  if (rec.processLocally !== true) {
    return { ok: false, reason: 'no-process-locally' };
  }

  rec.lang = check.lang;
  rec.continuous = false;
  rec.interimResults = false;
  rec.maxAlternatives = 3;
  rec.onresult = (event) => {
    const transcript = event.results?.[0]?.[0]?.transcript?.trim() ?? '';
    params.onResult(transcript);
  };
  rec.onerror = (event) => {
    params.onError(event?.error);
  };
  rec.onend = () => {
    params.onEnd();
  };

  if (params.isCancelled?.()) {
    rec.onresult = null;
    rec.onerror = null;
    rec.onend = null;
    try {
      rec.abort();
    } catch {
      // Ignore abort failures on never-started instance
    }
    return { ok: false, reason: 'cancelled' };
  }

  try {
    rec.start();
  } catch {
    rec.onresult = null;
    rec.onerror = null;
    rec.onend = null;
    try {
      rec.abort();
    } catch {
      // Ignore cleanup abort errors
    }
    return { ok: false, reason: 'permission-or-start-failed' };
  }

  return { ok: true, recognition: rec, lang: check.lang };
}

