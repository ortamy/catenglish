import { preferredLevelIndex, sanitizePreferredLevel } from './preferredLevel.ts';
import { VOCAB_CARD_SUMMARIES } from '../data/vocabCardIndex';
import {
  AiProviderConfig,
  CatOutfitId,
  CatPersonaId,
  CefrLevel,
  SceneSpec,
  TalkFocusMode,
  UserProgress,
} from '../types/learning';
import { summarizeOutfitsForPrompt } from './talkWithCatPromptHelper';
import {
  buildSceneForTalkAction,
  getDifficultyDefaultFromTrack,
  TalkDifficulty,
  TalkSceneActionId,
} from './talkWithCatEngine';

export interface WritingUpgradeNote {
  grammarStatus: 'clean' | 'improved';
  correctedText: string;
  naturalPhrasing: string;
  tip: string;
  saveablePhrase: string;
  saveableMeaning: string;
  saveableLevel: CefrLevel;
}

export interface TalkTargetWord {
  id: string;
  word: string;
  meaning: string;
  level: CefrLevel;
  sourceLabel: string;
  xpBonus: number;
}

export interface TalkQuickCheck {
  id: string;
  kind: 'mcq' | 'fill-blank' | 'mini-write';
  prompt: string;
  options?: string[];
  correctAnswer?: string;
  acceptedAnswers?: string[];
  hint?: string;
  explanation: string;
  xpReward: number;
  coinReward: number;
}

export interface TalkStudioHistoryItem {
  role: 'cat' | 'user';
  text: string;
}

export interface TalkStudioTurnResult {
  reply: string;
  writingUpgrade: WritingUpgradeNote;
  matchedTargets: TalkTargetWord[];
  targetBonusXp: number;
  quickCheck?: TalkQuickCheck;
  scene: SceneSpec;
  reactionType: 'happy' | 'pet';
  meowMood: 'friendly' | 'happy' | 'curious' | 'sleepy';
  providerLabel: string;
  usedFallback: boolean;
  fallbackNotice?: string;
}

export interface AiConnectionTestResult {
  ok: boolean;
  statusLabel: string;
  detail: string;
}

export interface TalkIntentChip {
  id: 'ask-back' | 'share-example' | 'use-target' | 'mini-story' | 'ask-quiz';
  label: string;
  description: string;
}

export const TALK_INTENT_CHIPS: TalkIntentChip[] = [
  {
    id: 'ask-back',
    label: 'Reply & ask back',
    description: 'Answer warmly and ask your cat companion a question',
  },
  {
    id: 'share-example',
    label: 'Share a quick example',
    description: 'Give one short real-life detail from your day',
  },
  {
    id: 'use-target',
    label: 'Use a target word',
    description: 'Build a sentence with an active bonus word',
  },
  {
    id: 'mini-story',
    label: '2-sentence update',
    description: 'Practice connecting two ideas smoothly',
  },
  {
    id: 'ask-quiz',
    label: 'Drop a quick quiz',
    description: 'Ask your cat for a fast check question',
  },
];

const FALLBACK_TARGET_POOL: TalkTargetWord[] = [
  {
    id: 'tgt-favorite',
    word: 'favorite',
    meaning: 'liked more than all others',
    level: 'A1',
    sourceLabel: 'Starter conversation',
    xpBonus: 8,
  },
  {
    id: 'tgt-because',
    word: 'because',
    meaning: 'gives a clear reason for an idea',
    level: 'A1',
    sourceLabel: 'Starter conversation',
    xpBonus: 8,
  },
  {
    id: 'tgt-calm-down',
    word: 'calm down',
    meaning: 'to relax and let busy energy settle',
    level: 'A2',
    sourceLabel: 'Cozy Lounge',
    xpBonus: 8,
  },
  {
    id: 'tgt-listen-to',
    word: 'listen to',
    meaning: 'pay focused attention to a sound or speaker',
    level: 'A2',
    sourceLabel: 'Perception Verbs',
    xpBonus: 8,
  },
  {
    id: 'tgt-look-for',
    word: 'look for',
    meaning: 'try to find something you need',
    level: 'A2',
    sourceLabel: 'Look For / Find',
    xpBonus: 8,
  },
  {
    id: 'tgt-beside',
    word: 'beside',
    meaning: 'right next to someone or something',
    level: 'A1',
    sourceLabel: 'In / On / At',
    xpBonus: 8,
  },
  {
    id: 'tgt-usually',
    word: 'usually',
    meaning: 'most of the time as a normal habit',
    level: 'A2',
    sourceLabel: 'Daily Routine',
    xpBonus: 8,
  },
  {
    id: 'tgt-prefer',
    word: 'prefer',
    meaning: 'like one option better than another',
    level: 'B1',
    sourceLabel: 'Fluency Studio',
    xpBonus: 8,
  },
];

export function resolveTalkDifficultyFromSettings(progress: UserProgress): TalkDifficulty {
  const pref = progress.talkDifficultyPreference ?? 'auto';
  if (
    pref === 'kids' ||
    pref === 'easy-a2' ||
    pref === 'natural-b1' ||
    pref === 'fluent-c1'
  ) {
    return pref;
  }
  // Explicit language level, not age, guides the default speaking difficulty.
  if (progress.track !== 'kids' && sanitizePreferredLevel(progress.preferredCefrLevel)) {
    const level = preferredLevelIndex(progress.preferredCefrLevel);
    return level >= 3 ? 'fluent-c1' : level >= 2 ? 'natural-b1' : 'easy-a2';
  }
  return getDifficultyDefaultFromTrack(progress.track);
}

export function difficultyToCefrLevel(difficulty: TalkDifficulty): CefrLevel {
  if (difficulty === 'kids') return 'A1';
  if (difficulty === 'easy-a2') return 'A2';
  if (difficulty === 'fluent-c1') return 'C1';
  return 'B1';
}

export function formatTalkDifficultyLabel(difficulty: TalkDifficulty): string {
  if (difficulty === 'kids') return 'Kids (A1)';
  if (difficulty === 'easy-a2') return 'Easy (A2)';
  if (difficulty === 'fluent-c1') return 'Fluent (B2–C2)';
  return 'Natural (B1)';
}

function cleanTargetWordTerm(raw: string): string | null {
  const base = raw.split(/\s+vs\.|\s*\//i)[0]?.trim() ?? '';
  if (!base || base.includes(':') || base.split(/\s+/).length > 3) return null;
  if (base.length < 3 || base.length > 22) return null;
  return base.toLowerCase();
}

export function extractActiveTargetWords(
  progress: UserProgress,
  excludeWords: string[] = [],
  count = 2
): TalkTargetWord[] {
  const excluded = new Set(excludeWords.map((w) => w.toLowerCase().trim()));
  const difficulty = resolveTalkDifficultyFromSettings(progress);
  const completedLessons = new Set(Object.keys(progress.lessonRecords ?? {}));

  const lessonDerived: TalkTargetWord[] = [];
  for (const entry of VOCAB_CARD_SUMMARIES) {
    if (!completedLessons.has(entry.sourceLessonId)) continue;
    const term = cleanTargetWordTerm(entry.word);
    if (!term || excluded.has(term)) continue;
    if (lessonDerived.some((t) => t.word === term)) continue;
    lessonDerived.push({
      id: `lesson-${entry.id}`,
      word: term,
      meaning: entry.meaning.split('.')[0]?.trim() || entry.meaning,
      level: entry.level,
      sourceLabel: entry.sourceLessonTitle,
      xpBonus: 8,
    });
  }

  const levelSortedFallback = [...FALLBACK_TARGET_POOL]
    .filter((item) => !excluded.has(item.word.toLowerCase()))
    .sort((a, b) => {
      const score = (lvl: CefrLevel) => {
        if (difficulty === 'kids') return lvl === 'A1' ? 0 : 1;
        if (difficulty === 'easy-a2') return lvl === 'A2' ? 0 : 1;
        if (difficulty === 'fluent-c1') {
          return lvl === 'C1' || lvl === 'C2' || lvl === 'B2' ? 0 : 1;
        }
        return lvl === 'B1' || lvl === 'A2' ? 0 : 1;
      };
      return score(a.level) - score(b.level);
    });

  const combined: TalkTargetWord[] = [...lessonDerived];
  for (const fallback of levelSortedFallback) {
    if (!combined.some((c) => c.word === fallback.word)) {
      combined.push(fallback);
    }
  }

  return combined.slice(0, count);
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function detectTargetWordMatches(
  userText: string,
  targets: TalkTargetWord[]
): TalkTargetWord[] {
  const lower = userText.toLowerCase();
  return targets.filter((target) => {
    const clean = target.word.trim().toLowerCase();
    if (!clean) return false;
    const pattern = new RegExp(`\\b${escapeRegex(clean)}(?:s|es|ed|ing)?\\b`, 'i');
    return pattern.test(lower);
  });
}

function ensureSentenceEnding(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  const capped = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  return /[.!?]$/.test(capped) ? capped : `${capped}.`;
}

export function analyzeWritingTurn(
  userText: string,
  difficulty: TalkDifficulty
): WritingUpgradeNote {
  const raw = userText.trim();
  const level = difficultyToCefrLevel(difficulty);

  let corrected = raw;
  let hadFix = false;
  let tip = '';

  // Fix standalone lowercase 'i'
  if (/\bi\b/.test(corrected) && !/\bI\b/.test(corrected)) {
    corrected = corrected.replace(/\bi\b/g, 'I');
    hadFix = true;
    tip = 'Always capitalize "I" when talking about yourself.';
  }

  // Fix "I/me tired" -> "I feel tired"
  const missingVerbMatch = corrected.match(/\b(?:I|me)\s+(tired|sleepy|happy|hungry|sad|ready|busy|relaxed|excited)\b/i);
  if (missingVerbMatch && !/\b(?:am|feel|felt|was|'m)\b/i.test(corrected)) {
    const adj = missingVerbMatch[1].toLowerCase();
    corrected = corrected.replace(
      /\b(?:I|me)\s+(?:tired|sleepy|happy|hungry|sad|ready|busy|relaxed|excited)\b/i,
      `I feel ${adj}`
    );
    hadFix = true;
    tip = `Include "feel" or "am" before adjectives like "${adj}".`;
  }

  // Fix "me like/want/have/go/love"
  if (/^me\s+(like|want|have|go|love|need|enjoy)\b/i.test(corrected)) {
    corrected = corrected.replace(/^me\s+/i, 'I ');
    hadFix = true;
    tip = 'Use "I" as the subject at the start of your sentence.';
  }

  // Fix "he/she have" -> "he/she has"
  if (/\b(he|she|it|my cat)\s+have\b/i.test(corrected)) {
    corrected = corrected.replace(/\b(he|she|it|my cat)\s+have\b/gi, '$1 has');
    hadFix = true;
    tip = 'Use "has" with singular third-person subjects (he / she / it).';
  }

  // Fix "he/she/it don't" -> "doesn't"
  if (/\b(he|she|it)\s+don't\b/i.test(corrected)) {
    corrected = corrected.replace(/\b(he|she|it)\s+don't\b/gi, "$1 doesn't");
    hadFix = true;
    tip = 'Use "doesn\'t" (not "don\'t") with he, she, or it.';
  }

  // Fix "listen music" -> "listen to music"
  if (/\blisten\s+(the\s+)?(music|song|songs|radio|podcast)\b/i.test(corrected)) {
    corrected = corrected.replace(
      /\blisten\s+(the\s+)?(music|song|songs|radio|podcast)\b/gi,
      'listen to $1$2'
    );
    hadFix = true;
    tip = 'Aim "listen" with "to" before the sound source: "listen to music".';
  }

  // Fix "a apple/orange/umbrella/egg/hour"
  if (/\ba\s+(apple|orange|umbrella|egg|hour|idea)\b/i.test(corrected)) {
    corrected = corrected.replace(/\ba\s+(apple|orange|umbrella|egg|hour|idea)\b/gi, 'an $1');
    hadFix = true;
    tip = 'Use "an" before vowel sounds like apple, egg, or idea.';
  }

  // Fix "very like/enjoy" -> "really like/enjoy"
  if (/\bvery\s+(like|enjoy|love|want)\b/i.test(corrected)) {
    corrected = corrected.replace(/\bvery\s+(like|enjoy|love|want)\b/gi, 'really $1');
    hadFix = true;
    tip = 'Use "really" instead of "very" directly before verbs like "like" or "enjoy".';
  }

  // Fix "yesterday I go/eat/drink"
  if (/\byesterday\b/i.test(corrected) && /\bI\s+(go|eat|drink|read|sleep)\b/i.test(corrected)) {
    corrected = corrected
      .replace(/\bI\s+go\b/gi, 'I went')
      .replace(/\bI\s+eat\b/gi, 'I ate')
      .replace(/\bI\s+drink\b/gi, 'I drank')
      .replace(/\bI\s+sleep\b/gi, 'I slept');
    hadFix = true;
    tip = 'Use past-tense verbs (went, ate, drank) with past time words like "yesterday".';
  }

  const normalizedOriginal = raw.replace(/\s+/g, ' ');
  const finalCorrected = ensureSentenceEnding(corrected);
  if (!hadFix && raw !== ensureSentenceEnding(raw) && raw.split(/\s+/).length >= 2) {
    // Minor capitalization / punctuation polish counts as subtle cleanup only if lowercase start
    if (/^[a-z]/.test(raw)) {
      hadFix = true;
      tip = 'Start sentences with a capital letter and finish with end punctuation.';
    }
  }

  const lower = finalCorrected.toLowerCase();
  let naturalPhrasing = finalCorrected;
  let saveablePhrase = 'take it easy';
  let saveableMeaning = 'to relax and rest without rushing';

  if (/\b(tired|sleepy|exhausted|low battery|rest|calm)\b/.test(lower)) {
    naturalPhrasing =
      difficulty === 'kids'
        ? 'I feel a bit sleepy, so let us take a cozy rest!'
        : difficulty === 'easy-a2'
          ? 'I am feeling a bit tired today, so I want to take it easy on the sofa.'
          : difficulty === 'fluent-c1'
            ? 'My focus has started flagging after an intense stretch, so I am carving out a quiet breather to recharge.'
            : 'My energy is running a little low today, so I could really use a quiet moment to unwind.';
    saveablePhrase =
      difficulty === 'fluent-c1'
        ? 'carve out a breather'
        : difficulty === 'natural-b1'
          ? 'unwind after a busy day'
          : 'take it easy';
    saveableMeaning =
      difficulty === 'fluent-c1'
        ? 'deliberately protect time for a short rest'
        : difficulty === 'natural-b1'
          ? 'slowly relax after work or study'
          : 'rest calmly without pressure';
    if (!tip) {
      tip = 'Using phrases like "running low" or "carve out a breather" sounds warm and natural.';
    }
  } else if (/\b(tea|coffee|drink|water|breakfast|lunch|dinner|eat|snack)\b/.test(lower)) {
    naturalPhrasing =
      difficulty === 'kids'
        ? 'I had a yummy snack and a warm drink this morning!'
        : difficulty === 'easy-a2'
          ? 'Earlier today I enjoyed a warm cup of tea to start my morning.'
          : difficulty === 'fluent-c1'
            ? 'I kicked off the morning with a soothing brew, which reliably sets an unhurried tone for the day.'
            : 'I kicked off my day with a warm cup of tea, which always puts me in a good mood.';
    saveablePhrase =
      difficulty === 'fluent-c1'
        ? 'set an unhurried tone'
        : difficulty === 'natural-b1'
          ? 'kick off the day'
          : 'a warm cup of tea';
    saveableMeaning =
      difficulty === 'fluent-c1'
        ? 'begin peacefully without rushing'
        : difficulty === 'natural-b1'
          ? 'start your morning nicely'
          : 'a comforting hot drink';
    if (!tip) {
      tip = 'Adding "earlier today" or "which reliably..." links your idea smoothly.';
    }
  } else if (/\b(happy|good|great|nice|fun|excited|love)\b/.test(lower)) {
    naturalPhrasing =
      difficulty === 'kids'
        ? 'I feel super happy today, and I am glad to chat with you!'
        : difficulty === 'easy-a2'
          ? 'I am in a really good mood today, and I am glad we can practice together.'
          : difficulty === 'fluent-c1'
            ? 'I am in remarkably high spirits today — engaging in thoughtful conversation always sharpens my mood.'
            : 'I am in great spirits today — talking through everyday English like this really brightens my mood.';
    saveablePhrase =
      difficulty === 'fluent-c1'
        ? 'in remarkably high spirits'
        : difficulty === 'natural-b1'
          ? 'in great spirits'
          : 'in a good mood';
    saveableMeaning = 'feeling cheerful, positive, and relaxed';
    if (!tip) {
      tip = '"In high spirits" is a high-frequency natural way to express feeling upbeat.';
    }
  } else if (/\b(read|book|study|learn|work|school|homework|practice)\b/.test(lower)) {
    naturalPhrasing =
      difficulty === 'kids'
        ? 'I practiced reading a short story today, and it was fun!'
        : difficulty === 'easy-a2'
          ? 'I spent a little time practicing English today so I feel more confident.'
          : difficulty === 'fluent-c1'
            ? 'I set aside an uninterrupted block to refine my phrasing today, albeit briefly, and the fluency payoff is clear.'
            : 'I carved out a few quiet minutes to practice today, and it already feels smoother.';
    saveablePhrase =
      difficulty === 'fluent-c1'
        ? 'set aside an uninterrupted block'
        : difficulty === 'natural-b1'
          ? 'carve out a few minutes'
          : 'feel more confident';
    saveableMeaning =
      difficulty === 'fluent-c1'
        ? 'reserve focused, distraction-free time'
        : difficulty === 'natural-b1'
          ? 'make time in a busy schedule'
          : 'become more sure and comfortable';
    if (!tip) {
      tip = 'Notice how "spent time + -ing" pairs cleanly with study activities.';
    }
  } else if (finalCorrected.includes('?')) {
    naturalPhrasing =
      difficulty === 'kids'
        ? `${finalCorrected} Tell me what you think!`
        : difficulty === 'easy-a2'
          ? `By the way, ${finalCorrected.charAt(0).toLowerCase()}${finalCorrected.slice(1)}`
          : difficulty === 'fluent-c1'
            ? `Out of genuine curiosity, ${finalCorrected.charAt(0).toLowerCase()}${finalCorrected.slice(1)}`
            : `I was wondering — ${finalCorrected.charAt(0).toLowerCase()}${finalCorrected.slice(1)}`;
    saveablePhrase =
      difficulty === 'fluent-c1'
        ? 'out of genuine curiosity'
        : difficulty === 'natural-b1'
          ? 'I was wondering'
          : 'by the way';
    saveableMeaning =
      difficulty === 'fluent-c1'
        ? 'thoughtful opener for an inquisitive question'
        : difficulty === 'natural-b1'
          ? 'polite starter for asking a thoughtful question'
          : 'friendly way to introduce a related question';
    if (!tip) {
      tip = 'Openers like "Out of genuine curiosity" or "I was wondering" elevate questions naturally.';
    }
  } else {
    naturalPhrasing =
      difficulty === 'kids'
        ? `${finalCorrected} That sounds really nice!`
        : difficulty === 'easy-a2'
          ? `${finalCorrected.replace(/[.!?]+$/, '')}, and it feels nice to share that here.`
          : difficulty === 'fluent-c1'
            ? `On a related note, ${finalCorrected.charAt(0).toLowerCase()}${finalCorrected.slice(1)}`
            : `Speaking of my day, ${finalCorrected.charAt(0).toLowerCase()}${finalCorrected.slice(1)}`;
    saveablePhrase =
      difficulty === 'fluent-c1'
        ? 'on a related note'
        : difficulty === 'natural-b1'
          ? 'speaking of that'
          : 'sounds really nice';
    saveableMeaning =
      difficulty === 'fluent-c1' || difficulty === 'natural-b1'
        ? 'connect smoothly to the current topic'
        : 'friendly reaction showing interest';
    if (!tip) {
      tip = 'Connecting two short thoughts with discourse markers adds natural rhythm.';
    }
  }

  return {
    grammarStatus: hadFix ? 'improved' : 'clean',
    correctedText: hadFix ? finalCorrected : normalizedOriginal,
    naturalPhrasing,
    tip,
    saveablePhrase,
    saveableMeaning,
    saveableLevel: level,
  };
}

export function buildQuickCheckForTurn(params: {
  difficulty: TalkDifficulty;
  focusMode: TalkFocusMode;
  turnIndex: number;
  userText: string;
  activeTargets: TalkTargetWord[];
}): TalkQuickCheck | undefined {
  const lower = params.userText.toLowerCase();
  const wantsExplicitQuiz = /\b(quiz|test|check me|question for me)\b/.test(lower);

  if (!wantsExplicitQuiz) {
    if (params.focusMode === 'friendly' && params.turnIndex % 3 !== 2) {
      return undefined;
    }
    if (params.focusMode === 'coach' && params.turnIndex % 2 !== 1) {
      return undefined;
    }
  }

  const targetWord = params.activeTargets[0]?.word ?? 'calm down';
  const poolIndex = params.turnIndex % 4;

  if (params.difficulty === 'kids') {
    const kidsChecks: TalkQuickCheck[] = [
      {
        id: `qc-kids-${params.turnIndex}`,
        kind: 'mcq',
        prompt: 'Quick Check: Pick the smoother sentence!',
        options: ['I feel happy today.', 'I happy today.'],
        correctAnswer: 'I feel happy today.',
        explanation: 'Add "feel" or "am" so your sentence has a clear action word.',
        xpReward: 10,
        coinReward: 5,
      },
      {
        id: `qc-kids-${params.turnIndex}`,
        kind: 'fill-blank',
        prompt: 'Fill the missing word: "The two cats sit ___ the cozy sofa."',
        correctAnswer: 'on',
        acceptedAnswers: ['on', 'beside'],
        hint: 'Use a short place word (on / beside).',
        explanation: 'Resting on top of a cushion takes "on" ("on the cozy sofa").',
        xpReward: 12,
        coinReward: 6,
      },
      {
        id: `qc-kids-${params.turnIndex}`,
        kind: 'mcq',
        prompt: 'Quick Check: Which one is a friendly cat question?',
        options: ['What do you like to drink?', 'What you drink like?'],
        correctAnswer: 'What do you like to drink?',
        explanation: 'Questions with "like" use "do you" after "What".',
        xpReward: 10,
        coinReward: 5,
      },
      {
        id: `qc-kids-${params.turnIndex}`,
        kind: 'mini-write',
        prompt: `Mini Writing Prompt: Write one short sentence using "${targetWord}".`,
        hint: `Example: I like my ${targetWord === 'favorite' ? 'favorite warm tea' : targetWord} spot!`,
        explanation: 'Nice writing! Using target words in your own sentence locks them in memory.',
        xpReward: 15,
        coinReward: 8,
      },
    ];
    return kidsChecks[poolIndex];
  }

  if (params.difficulty === 'easy-a2') {
    const a2Checks: TalkQuickCheck[] = [
      {
        id: `qc-a2-${params.turnIndex}`,
        kind: 'mcq',
        prompt: 'Quick Check: Choose the natural Cozy Lounge phrasing:',
        options: [
          'I feel a bit tired, so I want to take it easy.',
          'I tired, so I very want easy.',
        ],
        correctAnswer: 'I feel a bit tired, so I want to take it easy.',
        explanation: '"I feel a bit tired" + "take it easy" flows smoothly for everyday conversation.',
        xpReward: 12,
        coinReward: 6,
      },
      {
        id: `qc-a2-${params.turnIndex}`,
        kind: 'fill-blank',
        prompt: 'Fill the missing word: "We like to listen ___ quiet music in the lounge."',
        correctAnswer: 'to',
        acceptedAnswers: ['to'],
        hint: '1 short aiming preposition after "listen"',
        explanation: '"Listen" aims attention onto a sound using "to": "listen to music".',
        xpReward: 12,
        coinReward: 6,
      },
      {
        id: `qc-a2-${params.turnIndex}`,
        kind: 'mcq',
        prompt: 'Quick Check: Pick the right verb form:',
        options: [
          'My friend cat has a warm cup of tea.',
          'My friend cat have a warm cup of tea.',
        ],
        correctAnswer: 'My friend cat has a warm cup of tea.',
        explanation: 'One third-person character ("my friend cat" / "she") takes "has".',
        xpReward: 12,
        coinReward: 6,
      },
      {
        id: `qc-a2-${params.turnIndex}`,
        kind: 'mini-write',
        prompt: `Mini Writing Prompt: Reply in 1–2 sentences using "${targetWord}" about your evening.`,
        hint: `Try starting with "Usually..." or "After dinner I..." and include "${targetWord}".`,
        explanation: 'Great fluency effort! Writing personal examples builds natural recall.',
        xpReward: 15,
        coinReward: 8,
      },
    ];
    return a2Checks[poolIndex];
  }

  if (params.difficulty === 'fluent-c1') {
    const c1Checks: TalkQuickCheck[] = [
      {
        id: `qc-c1-${params.turnIndex}`,
        kind: 'mcq',
        prompt: 'Quick Check (C1): Pick the accurately inverted negative opening:',
        options: [
          'Scarcely had I brewed the tea when the rain began.',
          'Scarcely I had brewed the tea than the rain began.',
          'Scarcely had I brewed the tea than the rain began.',
        ],
        correctAnswer: 'Scarcely had I brewed the tea when the rain began.',
        explanation: '"Scarcely had + subject + past participle" pairs strictly with "when".',
        xpReward: 18,
        coinReward: 10,
      },
      {
        id: `qc-c1-${params.turnIndex}`,
        kind: 'fill-blank',
        prompt: 'Complete the formal concession: "The evening walk was brief, ___ thoroughly restorative."',
        correctAnswer: 'albeit',
        acceptedAnswers: ['albeit'],
        hint: 'One-word formal linker meaning "even though" before an adjective',
        explanation: '"Albeit" introduces a concise qualifying concession directly before adjectives or phrases.',
        xpReward: 18,
        coinReward: 10,
      },
      {
        id: `qc-c1-${params.turnIndex}`,
        kind: 'mcq',
        prompt: 'Quick Check (C2): Which formal subjunctive sounds most idiomatic?',
        options: [
          'She insisted that the harbor lantern remain lit overnight.',
          'She insisted that the harbor lantern remains lit overnight.',
          'She insisted the harbor lantern to remain lit overnight.',
        ],
        correctAnswer: 'She insisted that the harbor lantern remain lit overnight.',
        explanation: 'Mandative "insist that + subject + bare infinitive" uses the uninflected subjunctive ("remain").',
        xpReward: 18,
        coinReward: 10,
      },
      {
        id: `qc-c1-${params.turnIndex}`,
        kind: 'mini-write',
        prompt: `Mini Writing Prompt (B2–C2): Craft a nuanced 1–2 sentence reflection weaving in "${targetWord}" and a contrast ("albeit" / "whereas").`,
        hint: `Pair "${targetWord}" with a subtle qualification to sharpen precision.`,
        explanation: 'Excellent C1/C2 control — combining nuanced contrast with natural vocabulary elevates register.',
        xpReward: 20,
        coinReward: 12,
      },
    ];
    return c1Checks[poolIndex];
  }

  const b1Checks: TalkQuickCheck[] = [
    {
      id: `qc-b1-${params.turnIndex}`,
      kind: 'mcq',
      prompt: 'Quick Check: Which opener softens a question most naturally?',
      options: [
        'I was wondering what helps you unwind after work.',
        'Tell me immediately what helps you unwind.',
        'I wondering you what helps unwind.',
      ],
      correctAnswer: 'I was wondering what helps you unwind after work.',
      explanation: '"I was wondering + question clause" sounds warm, polite, and conversational.',
      xpReward: 14,
      coinReward: 8,
    },
    {
      id: `qc-b1-${params.turnIndex}`,
      kind: 'fill-blank',
      prompt: 'Complete the idiom: "After a busy morning, let us sit down and take it ___."',
      correctAnswer: 'easy',
      acceptedAnswers: ['easy'],
      hint: 'Means relax without rushing',
      explanation: '"Take it easy" is a classic conversational phrase for relaxing.',
      xpReward: 14,
      coinReward: 8,
    },
    {
      id: `qc-b1-${params.turnIndex}`,
      kind: 'mcq',
      prompt: 'Quick Check: Choose the smoothest contrast connector:',
      options: [
        'I felt drained earlier; however, chatting here helped me recharge.',
        'I felt drained earlier, because chatting here helped me recharge.',
        'Despite I felt drained earlier, chatting helped me recharge.',
      ],
      correctAnswer: 'I felt drained earlier; however, chatting here helped me recharge.',
      explanation: '"However" cleanly contrasts feeling tired with feeling recharged afterward.',
      xpReward: 14,
      coinReward: 8,
    },
    {
      id: `qc-b1-${params.turnIndex}`,
      kind: 'mini-write',
      prompt: `Mini Writing Prompt: Write 1–2 natural sentences using "${targetWord}" and a reason ("because" / "since").`,
      hint: `Connect an experience with a reason and weave in "${targetWord}".`,
      explanation: 'Strong B1 expression — combining target vocabulary with reasons adds depth.',
      xpReward: 16,
      coinReward: 10,
    },
  ];
  return b1Checks[poolIndex];
}

export function evaluateQuickCheckAnswer(
  check: TalkQuickCheck,
  rawAnswer: string
): { passed: boolean; feedback: string } {
  const trimmed = rawAnswer.trim();
  if (!trimmed) {
    return { passed: false, feedback: 'Type or choose an answer first!' };
  }

  if (check.kind === 'mini-write') {
    const words = trimmed.split(/\s+/).filter(Boolean);
    if (words.length < 4) {
      return {
        passed: false,
        feedback: 'Try writing at least 4 words for a complete mini sentence.',
      };
    }
    return { passed: true, feedback: check.explanation };
  }

  const normalized = trimmed.toLowerCase().replace(/[.!?]+$/g, '').replace(/\s+/g, ' ');
  const validList = [
    check.correctAnswer ?? '',
    ...(check.acceptedAnswers ?? []),
  ]
    .map((item) => item.toLowerCase().trim().replace(/[.!?]+$/g, '').replace(/\s+/g, ' '))
    .filter(Boolean);

  if (validList.includes(normalized)) {
    return { passed: true, feedback: check.explanation };
  }

  return {
    passed: false,
    feedback: `Not quite — best match: "${check.correctAnswer}". ${check.explanation}`,
  };
}

export function buildCozyLoungeIntentSeed(
  chipId: TalkIntentChip['id'],
  difficulty: TalkDifficulty,
  activeTargets: TalkTargetWord[]
): string {
  const firstTarget = activeTargets[0]?.word ?? 'calm down';
  if (chipId === 'ask-back') {
    return difficulty === 'kids'
      ? 'I feel happy today! How do you feel in the cozy lounge?'
      : difficulty === 'easy-a2'
        ? 'My day has been pretty nice so far. What do you enjoy doing in the lounge?'
        : difficulty === 'fluent-c1'
          ? 'It has been a fairly demanding afternoon, albeit rewarding. How do you usually shift gears into quiet focus?'
          : 'My day has been busy, so sitting here helps a lot. How do you usually unwind?';
  }
  if (chipId === 'share-example') {
    return difficulty === 'kids'
      ? 'This morning I had a yummy snack and played with my cat.'
      : difficulty === 'easy-a2'
        ? 'Earlier today I drank warm tea and read for fifteen minutes.'
        : difficulty === 'fluent-c1'
          ? 'Earlier this afternoon I set screens aside for twenty minutes to steep tea and read undisturbed.'
          : 'Earlier this afternoon I stepped away from screens and enjoyed a quiet cup of tea.';
  }
  if (chipId === 'use-target') {
    return difficulty === 'kids'
      ? `I like ${firstTarget === 'favorite' ? 'my favorite cozy spot' : firstTarget} here!`
      : `I try to ${firstTarget === 'favorite' ? 'pick my favorite calm habit' : firstTarget} when I get busy.`;
  }
  if (chipId === 'mini-story') {
    return difficulty === 'kids'
      ? 'I went outside today. Then I came home to rest!'
      : difficulty === 'easy-a2'
        ? 'I finished my tasks early today. Now I am relaxing with warm tea.'
        : difficulty === 'fluent-c1'
          ? 'Having wrapped up a dense stretch of work ahead of schedule, I am now savoring an unhurried cup of tea.'
          : 'I wrapped up a tough project earlier. Now I am taking it easy by the bookshelves.';
  }
  return 'Could you give me a quick English check question?';
}

export function resolveCozyLoungeTurnScene(params: {
  userText: string;
  currentScene: SceneSpec;
  persona: CatPersonaId;
  equippedOutfits: CatOutfitId[];
  moodHint?: 'friendly' | 'happy' | 'curious' | 'sleepy';
}): {
  scene: SceneSpec;
  reactionType: 'happy' | 'pet';
  meowMood: 'friendly' | 'happy' | 'curious' | 'sleepy';
} {
  const lower = params.userText.toLowerCase();
  let actionId: TalkSceneActionId =
    params.currentScene.sceneId === 'cozy-lounge' && params.currentScene.action === 'listenTo'
      ? 'lounge-chat'
      : 'lounge-listen';

  if (
    params.moodHint === 'sleepy' ||
    /\b(tired|sleepy|exhausted|calm down|calm|rest|nap|low battery|relax)\b/.test(lower)
  ) {
    actionId = /\b(nap|sleep|sleepy)\b/.test(lower) ? 'sleep-nap' : 'calm-down';
  } else if (
    params.moodHint === 'happy' &&
    /\b(yay|happy|awesome|great|amazing|love|thank you|thanks)\b/.test(lower)
  ) {
    actionId = 'happy-smile';
  } else {
    // Companion cat responds warmly from the opposite sofa
    actionId = 'lounge-listen';
  }

  const built = buildSceneForTalkAction(actionId, params.persona, params.equippedOutfits);
  return {
    scene: built.scene,
    reactionType: built.reactionType,
    meowMood: built.meowMood,
  };
}

function buildDeterministicStudioTurn(params: {
  userText: string;
  difficulty: TalkDifficulty;
  focusMode: TalkFocusMode;
  persona: CatPersonaId;
  equippedOutfits: CatOutfitId[];
  currentScene: SceneSpec;
  activeTargets: TalkTargetWord[];
  turnIndex: number;
}): TalkStudioTurnResult {
  const writingUpgrade = analyzeWritingTurn(params.userText, params.difficulty);
  const matchedTargets = detectTargetWordMatches(params.userText, params.activeTargets);
  const targetBonusXp = matchedTargets.reduce((sum, t) => sum + t.xpBonus, 0);
  const quickCheck = buildQuickCheckForTurn({
    difficulty: params.difficulty,
    focusMode: params.focusMode,
    turnIndex: params.turnIndex,
    userText: params.userText,
    activeTargets: params.activeTargets,
  });

  const lower = params.userText.toLowerCase();
  const personaName = params.persona === 'pink-teacher' ? 'Pink Teacher Cat' : 'Milo';
  const outfitSummary = summarizeOutfitsForPrompt(params.equippedOutfits);

  let reply = '';
  if (/\b(tired|sleepy|exhausted|calm|rest|nap|low battery|busy)\b/.test(lower)) {
    reply =
      params.difficulty === 'kids'
        ? 'Purr... let us slow down together on our cozy sofas! Take a deep breath — what helps you feel cozy?'
        : params.difficulty === 'easy-a2'
          ? 'I hear you — busy days drain our battery fast. Let us rest right here with warm tea. What helps you recharge?'
          : 'Totally fair — even attentive cats run low on energy after a full day. Settling into the sofa helps a lot. How do you usually unwind at night?';
  } else if (/\b(tea|coffee|drink|breakfast|lunch|dinner|eat|snack|food)\b/.test(lower)) {
    reply =
      params.difficulty === 'kids'
        ? 'Yum! Warm tea and snacks make our cozy lounge feel extra happy! What is your favorite snack?'
        : params.difficulty === 'easy-a2'
          ? 'That sounds comforting! Our teapot on the lounge table is warm too. What do you usually like having with tea?'
          : 'Nothing beats a good warm drink when you are settling in to chat. Do you lean toward sweet snacks or savory comfort food?';
  } else if (/\b(outfit|hat|bow|pink|look|cute|glasses|crown|wear)\b/.test(lower)) {
    const styleNote =
      outfitSummary !== 'none'
        ? `I see you have ${outfitSummary} ready today`
        : `sitting across from ${personaName} looks super sharp`;
    reply =
      params.difficulty === 'kids'
        ? `Meow, thank you! ${styleNote}! Which cat color or hat is your favorite?`
        : `That is so kind — ${styleNote}! Ready to keep our cozy conversation flowing?`;
  } else if (matchedTargets.length > 0) {
    const usedWord = matchedTargets[0].word;
    reply =
      params.difficulty === 'kids'
        ? `Purr-fect! You used "${usedWord}" so nicely! Tell me one more thing about your day!`
        : params.difficulty === 'easy-a2'
          ? `Nice work weaving "${usedWord}" into your reply! What else happened in your day so far?`
          : `Smooth phrasing — using "${usedWord}" right there sounded completely natural. Want to build on that idea?`;
  } else if (params.userText.includes('?')) {
    reply =
      params.difficulty === 'kids'
        ? 'Great question! We love sitting by the bookshelves and practicing easy English with you. What do you want to ask next?'
        : params.difficulty === 'easy-a2'
          ? 'Good question! My friend and I love relaxing in this bookshelf lounge and helping with real sentences. What topic sounds fun next?'
          : 'Thoughtful question — right here in the cozy lounge we focus on relaxed, clear expression at your pace. What is on your mind next?';
  } else if (params.focusMode === 'coach') {
    reply =
      params.difficulty === 'kids'
        ? 'Nice sentence! Open Writing Upgrade below your message to see a shiny new way to say it. Can you add one more detail?'
        : params.difficulty === 'easy-a2'
          ? 'Great message! I tucked a quick phrasing note under your bubble. Could you add a reason using "because" or "so"?'
          : 'Solid point! Check the Writing Upgrade note under your message whenever you want a smoother phrasing option. Want to expand on why?';
  } else if (params.focusMode === 'quiz') {
    reply =
      params.difficulty === 'kids'
        ? 'Awesome! Here is a quick sofa challenge for you — try tapping the best answer below!'
        : 'Nice! While we chat on the sofas, try this quick English check right below!';
  } else {
    reply =
      params.difficulty === 'kids'
        ? 'Meow! I love hearing about your day from across the sofa! Tell me what you want to do tonight!'
        : params.difficulty === 'easy-a2'
          ? 'Thanks for sharing that! It is so peaceful chatting across the lounge table. What are you looking forward to next?'
          : 'That makes a lot of sense — thank you for sharing that with me here in the lounge. What part of your week feels best so far?';
  }

  const sceneRes = resolveCozyLoungeTurnScene({
    userText: params.userText,
    currentScene: params.currentScene,
    persona: params.persona,
    equippedOutfits: params.equippedOutfits,
  });

  return {
    reply,
    writingUpgrade,
    matchedTargets,
    targetBonusXp,
    quickCheck,
    scene: sceneRes.scene,
    reactionType: sceneRes.reactionType,
    meowMood: sceneRes.meowMood,
    providerLabel: 'Built-in Cat Studio',
    usedFallback: false,
  };
}

function isSafeHttpUrl(urlText: string): boolean {
  try {
    const parsed = new URL(urlText.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function extractJsonObject(text: string): Record<string, unknown> | null {
  const cleaned = text.trim();
  try {
    return JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
      } catch {
        return null;
      }
    }
    return null;
  }
}

function buildStudioSystemPrompt(params: {
  difficulty: TalkDifficulty;
  focusMode: TalkFocusMode;
  persona: CatPersonaId;
  activeTargets: TalkTargetWord[];
}): string {
  const personaName = params.persona === 'pink-teacher' ? 'Pink Teacher Cat' : 'Classic Studio Cat';
  const levelGuide =
    params.difficulty === 'kids'
      ? 'Kids (A1): very simple, playful 1-2 short sentences.'
      : params.difficulty === 'easy-a2'
        ? 'Easy (A2): clear everyday English in 1-2 warm sentences.'
        : params.difficulty === 'fluent-c1'
          ? 'Fluent (B2–C2): nuanced, idiomatic English with varied clause structure in 2 concise sentences.'
          : 'Natural (B1): warm, conversational English in 2 concise sentences.';
  const focusGuide =
    params.focusMode === 'coach'
      ? 'Prioritize gentle writing polish and phrasing upgrade.'
      : params.focusMode === 'quiz'
        ? 'Include a brief follow-up conversational nudge.'
        : 'Keep it warm, natural, and conversational.';
  const targetsList = params.activeTargets.map((t) => t.word).join(', ');

  return [
    `You are a friendly cat companion sitting across from the learner (${personaName}) inside the Catenglish Cozy Lounge.`,
    levelGuide,
    focusGuide,
    targetsList ? `Active target bonus words: ${targetsList}.` : '',
    'Respond ONLY with a valid JSON object matching:',
    '{"reply":"string under 45 words","mood":"friendly|happy|curious|sleepy","writingUpgrade":{"grammarStatus":"clean|improved","correctedText":"string","naturalPhrasing":"string","tip":"1 short line","saveablePhrase":"2-5 word useful phrase","saveableMeaning":"short plain meaning"}}',
  ]
    .filter(Boolean)
    .join(' ');
}

function mergeExternalAiJson(
  baseline: TalkStudioTurnResult,
  rawJson: Record<string, unknown> | null,
  providerLabel: string,
  userText: string,
  currentScene: SceneSpec,
  persona: CatPersonaId,
  equippedOutfits: CatOutfitId[]
): TalkStudioTurnResult {
  if (!rawJson) {
    return { ...baseline, usedFallback: true, providerLabel };
  }

  const reply =
    typeof rawJson.reply === 'string' && rawJson.reply.trim()
      ? rawJson.reply.trim().slice(0, 280)
      : baseline.reply;

  const moodHint =
    rawJson.mood === 'happy' ||
    rawJson.mood === 'curious' ||
    rawJson.mood === 'sleepy' ||
    rawJson.mood === 'friendly'
      ? rawJson.mood
      : baseline.meowMood;

  const wuRaw =
    rawJson.writingUpgrade && typeof rawJson.writingUpgrade === 'object'
      ? (rawJson.writingUpgrade as Record<string, unknown>)
      : null;

  const writingUpgrade: WritingUpgradeNote = wuRaw
    ? {
        grammarStatus:
          wuRaw.grammarStatus === 'improved' || wuRaw.grammarStatus === 'clean'
            ? wuRaw.grammarStatus
            : baseline.writingUpgrade.grammarStatus,
        correctedText:
          typeof wuRaw.correctedText === 'string' && wuRaw.correctedText.trim()
            ? wuRaw.correctedText.trim().slice(0, 240)
            : baseline.writingUpgrade.correctedText,
        naturalPhrasing:
          typeof wuRaw.naturalPhrasing === 'string' && wuRaw.naturalPhrasing.trim()
            ? wuRaw.naturalPhrasing.trim().slice(0, 240)
            : baseline.writingUpgrade.naturalPhrasing,
        tip:
          typeof wuRaw.tip === 'string' && wuRaw.tip.trim()
            ? wuRaw.tip.trim().slice(0, 160)
            : baseline.writingUpgrade.tip,
        saveablePhrase:
          typeof wuRaw.saveablePhrase === 'string' && wuRaw.saveablePhrase.trim()
            ? wuRaw.saveablePhrase.trim().slice(0, 64)
            : baseline.writingUpgrade.saveablePhrase,
        saveableMeaning:
          typeof wuRaw.saveableMeaning === 'string' && wuRaw.saveableMeaning.trim()
            ? wuRaw.saveableMeaning.trim().slice(0, 120)
            : baseline.writingUpgrade.saveableMeaning,
        saveableLevel: baseline.writingUpgrade.saveableLevel,
      }
    : baseline.writingUpgrade;

  const sceneRes = resolveCozyLoungeTurnScene({
    userText,
    currentScene,
    persona,
    equippedOutfits,
    moodHint,
  });

  return {
    ...baseline,
    reply,
    writingUpgrade,
    scene: sceneRes.scene,
    reactionType: sceneRes.reactionType,
    meowMood: sceneRes.meowMood,
    providerLabel,
    usedFallback: false,
  };
}

export async function requestTalkStudioTurn(params: {
  userText: string;
  difficulty: TalkDifficulty;
  focusMode: TalkFocusMode;
  persona: CatPersonaId;
  equippedOutfits: CatOutfitId[];
  currentScene: SceneSpec;
  activeTargets: TalkTargetWord[];
  history: TalkStudioHistoryItem[];
  turnIndex: number;
  aiConfig: AiProviderConfig;
  serverGeminiEnabled: boolean;
}): Promise<TalkStudioTurnResult> {
  const baseline = buildDeterministicStudioTurn({
    userText: params.userText,
    difficulty: params.difficulty,
    focusMode: params.focusMode,
    persona: params.persona,
    equippedOutfits: params.equippedOutfits,
    currentScene: params.currentScene,
    activeTargets: params.activeTargets,
    turnIndex: params.turnIndex,
  });

  const { aiConfig } = params;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeout = setTimeout(() => controller?.abort(), 12000);

  try {
    if (aiConfig.mode === 'free') {
      if (!params.serverGeminiEnabled) {
        return baseline;
      }
      const res = await fetch('/api/talk-with-cat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller?.signal,
        body: JSON.stringify({
          message: params.userText,
          difficulty: params.difficulty,
          focusMode: params.focusMode,
          topicTitle: 'Cozy Lounge Studio',
          persona: params.persona,
          outfits: params.equippedOutfits,
          sceneCaption: params.currentScene.caption,
        }),
      });
      if (!res.ok) {
        return { ...baseline, usedFallback: true, fallbackNotice: 'Using offline Cozy Lounge studio.' };
      }
      const data = (await res.json()) as {
        reply?: string;
        gentleCoach?: string;
        writingUpgrade?: Partial<WritingUpgradeNote>;
        fallback?: boolean;
      };
      if (data.fallback || !data.reply) {
        return { ...baseline, usedFallback: true };
      }
      return {
        ...baseline,
        reply: data.reply,
        writingUpgrade: data.writingUpgrade
          ? {
              ...baseline.writingUpgrade,
              correctedText:
                data.writingUpgrade.correctedText || baseline.writingUpgrade.correctedText,
              naturalPhrasing:
                data.writingUpgrade.naturalPhrasing || baseline.writingUpgrade.naturalPhrasing,
              tip: data.writingUpgrade.tip || data.gentleCoach || baseline.writingUpgrade.tip,
              saveablePhrase:
                data.writingUpgrade.saveablePhrase || baseline.writingUpgrade.saveablePhrase,
              saveableMeaning:
                data.writingUpgrade.saveableMeaning || baseline.writingUpgrade.saveableMeaning,
              grammarStatus:
                data.writingUpgrade.grammarStatus === 'improved' ||
                data.writingUpgrade.grammarStatus === 'clean'
                  ? data.writingUpgrade.grammarStatus
                  : baseline.writingUpgrade.grammarStatus,
            }
          : data.gentleCoach
            ? { ...baseline.writingUpgrade, tip: data.gentleCoach }
            : baseline.writingUpgrade,
        providerLabel: 'Free Cloud AI (Gemini)',
        usedFallback: false,
      };
    }

    if (aiConfig.mode === 'paid') {
      if (!aiConfig.paidApiKey.trim() || !isSafeHttpUrl(aiConfig.paidEndpoint)) {
        return {
          ...baseline,
          usedFallback: true,
          fallbackNotice: 'Paid API key or endpoint missing — replied with Cozy Lounge offline studio.',
        };
      }
      const sysPrompt = buildStudioSystemPrompt(params);
      const msgs = [
        { role: 'system', content: sysPrompt },
        ...params.history.slice(-4).map((m) => ({
          role: m.role === 'user' ? 'user' : 'assistant',
          content: m.text,
        })),
        { role: 'user', content: params.userText },
      ];
      const res = await fetch(aiConfig.paidEndpoint.trim(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${aiConfig.paidApiKey.trim()}`,
        },
        signal: controller?.signal,
        body: JSON.stringify({
          model: aiConfig.paidModel.trim() || 'gpt-4o-mini',
          temperature: 0.65,
          max_tokens: 320,
          messages: msgs,
        }),
      });
      if (!res.ok) {
        return {
          ...baseline,
          usedFallback: true,
          fallbackNotice: `Paid API returned ${res.status} — switched smoothly to Cozy Lounge studio.`,
        };
      }
      const payload = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const rawContent = payload.choices?.[0]?.message?.content ?? '';
      const parsed = extractJsonObject(rawContent);
      if (!parsed && rawContent.trim()) {
        return {
          ...baseline,
          reply: rawContent.trim().slice(0, 260),
          providerLabel: `Paid API (${aiConfig.paidModel})`,
          usedFallback: false,
        };
      }
      return mergeExternalAiJson(
        baseline,
        parsed,
        `Paid API (${aiConfig.paidModel})`,
        params.userText,
        params.currentScene,
        params.persona,
        params.equippedOutfits
      );
    }

    // Local model mode (Ollama / OpenAI-compatible local server)
    if (!isSafeHttpUrl(aiConfig.localBaseUrl)) {
      return {
        ...baseline,
        usedFallback: true,
        fallbackNotice: 'Local model URL invalid — replied with Cozy Lounge offline studio.',
      };
    }

    const base = aiConfig.localBaseUrl.trim().replace(/\/+$/, '');
    const sysPrompt = buildStudioSystemPrompt(params);
    const msgs = [
      { role: 'system', content: sysPrompt },
      ...params.history.slice(-4).map((m) => ({
        role: m.role === 'user' ? 'user' : 'assistant',
        content: m.text,
      })),
      { role: 'user', content: params.userText },
    ];

    const isOpenAiLocal = base.endsWith('/v1/chat/completions');
    const url = isOpenAiLocal ? base : `${base}/api/chat`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller?.signal,
      body: JSON.stringify(
        isOpenAiLocal
          ? {
              model: aiConfig.localModel.trim() || 'llama3.2',
              messages: msgs,
              temperature: 0.65,
            }
          : {
              model: aiConfig.localModel.trim() || 'llama3.2',
              messages: msgs,
              stream: false,
              format: 'json',
            }
      ),
    });
    if (!res.ok) {
      return {
        ...baseline,
        usedFallback: true,
        fallbackNotice: `Local model unreachable (${res.status}) — replied with Cozy Lounge offline studio.`,
      };
    }
    const localPayload = (await res.json()) as {
      message?: { content?: string };
      choices?: { message?: { content?: string } }[];
    };
    const rawContent =
      localPayload.message?.content ?? localPayload.choices?.[0]?.message?.content ?? '';
    const parsed = extractJsonObject(rawContent);
    if (!parsed && rawContent.trim()) {
      return {
        ...baseline,
        reply: rawContent.trim().slice(0, 260),
        providerLabel: `Local (${aiConfig.localModel})`,
        usedFallback: false,
      };
    }
    return mergeExternalAiJson(
      baseline,
      parsed,
      `Local (${aiConfig.localModel})`,
      params.userText,
      params.currentScene,
      params.persona,
      params.equippedOutfits
    );
  } catch {
    return {
      ...baseline,
      usedFallback: true,
      fallbackNotice:
        aiConfig.mode === 'free'
          ? undefined
          : 'Could not reach custom AI model — replied seamlessly with Cozy Lounge offline studio.',
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function testAiProviderConnection(
  aiConfig: AiProviderConfig
): Promise<AiConnectionTestResult> {
  if (aiConfig.mode === 'free') {
    try {
      const res = await fetch('/api/cat-town/status');
      if (!res.ok) {
        return {
          ok: true,
          statusLabel: 'Offline Studio Ready',
          detail: 'Built-in Cozy Lounge coaching engine is active (cloud server offline).',
        };
      }
      const data = (await res.json()) as { geminiEnabled?: boolean };
      return data.geminiEnabled
        ? {
            ok: true,
            statusLabel: 'Free Cloud AI Connected',
            detail: 'Server Gemini model is configured with automatic local studio fallback.',
          }
        : {
            ok: true,
            statusLabel: 'Built-in Studio Active',
            detail: 'Free offline Cozy Lounge coaching & quiz engine is ready.',
          };
    } catch {
      return {
        ok: true,
        statusLabel: 'Built-in Studio Ready',
        detail: 'Built-in Cozy Lounge coaching engine is active.',
      };
    }
  }

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeout = setTimeout(() => controller?.abort(), 5000);

  try {
    if (aiConfig.mode === 'paid') {
      if (!aiConfig.paidApiKey.trim()) {
        return {
          ok: false,
          statusLabel: 'API Key Needed',
          detail: 'Enter an API key above, or keep Free/Default selected (fallback stays active).',
        };
      }
      if (!isSafeHttpUrl(aiConfig.paidEndpoint)) {
        return {
          ok: false,
          statusLabel: 'Invalid URL',
          detail: 'Paid endpoint must start with https:// or http://.',
        };
      }
      const res = await fetch(aiConfig.paidEndpoint.trim(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${aiConfig.paidApiKey.trim()}`,
        },
        signal: controller?.signal,
        body: JSON.stringify({
          model: aiConfig.paidModel.trim() || 'gpt-4o-mini',
          max_tokens: 8,
          messages: [{ role: 'user', content: 'Say "Meow" in one word.' }],
        }),
      });
      if (!res.ok) {
        return {
          ok: false,
          statusLabel: `HTTP ${res.status}`,
          detail: 'Endpoint rejected the test request. Built-in studio fallback will handle chats safely.',
        };
      }
      return {
        ok: true,
        statusLabel: 'Paid API Connected',
        detail: `Verified ${aiConfig.paidModel || 'model'} endpoint successfully.`,
      };
    }

    // Local model test
    if (!isSafeHttpUrl(aiConfig.localBaseUrl)) {
      return {
        ok: false,
        statusLabel: 'Invalid Local URL',
        detail: 'Local Base URL must start with http:// or https:// (e.g. http://localhost:11434).',
      };
    }
    const base = aiConfig.localBaseUrl.trim().replace(/\/+$/, '');
    const probeUrl = base.endsWith('/v1/chat/completions')
      ? base.replace(/\/chat\/completions$/, '/models')
      : `${base}/api/tags`;
    const res = await fetch(probeUrl, { signal: controller?.signal });
    if (!res.ok) {
      return {
        ok: false,
        statusLabel: `HTTP ${res.status}`,
        detail: 'Local server responded with an error. Built-in studio fallback remains ready.',
      };
    }
    return {
      ok: true,
      statusLabel: 'Local Server Reachable',
      detail: `Connected to ${base} (model: ${aiConfig.localModel || 'llama3.2'}).`,
    };
  } catch {
    return {
      ok: false,
      statusLabel: 'Unreachable (Fallback Active)',
      detail:
        aiConfig.mode === 'local'
          ? 'Could not reach local server (check Ollama/CORS). Chat safely falls back to built-in studio.'
          : 'Network/CORS blocked test call. Chat safely falls back to built-in studio.',
    };
  } finally {
    clearTimeout(timeout);
  }
}
