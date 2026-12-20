import { VOCAB_CARD_SUMMARY_ENTRIES } from '../data/vocabCardIndex';
import {
  CefrLevel,
  SceneSpec,
  UserProgress,
  VocabAnchorMode,
  VocabCardEntry,
  VocabCardProgress,
  VocabMemoryAnchor,
  VocabSourceKind,
  VocabSrsRating,
} from '../types/learning';
import {
  evaluateUnlockedBadges,
  getTodayIso,
  mergeActivityHistory,
  shiftIsoDate,
  updateStreakForDate,
} from './progressEngine';
import type { WordLookupEntry } from './wordLookupEngine';

export interface VocabCaptureSourceContext {
  originMode: VocabAnchorMode;
  originLabel: string;
  originDetail?: string;
  visualTag?: string;
  showId?: string;
  episodeId?: string;
  districtId?: string;
  caseId?: string;
  lessonId?: string;
  ruContext?: string;
  wordBlocks?: string[];
  sceneOverride?: SceneSpec;
}

export interface HydratedVocabCard {
  entry: VocabCardEntry;
  srs: VocabCardProgress | null;
  sources: VocabSourceKind[];
  isUnlocked: boolean;
  isChallenging: boolean;
  isDue: boolean;
  isMastered: boolean;
  nextDueLabel: string;
  memoryAnchor?: VocabMemoryAnchor;
}

export interface VocabDeckStats {
  totalCatalogCount: number;
  unlockedCount: number;
  dueCount: number;
  challengingCount: number;
  masteredCount: number;
}

export function formatSrsIntervalLabel(
  intervalDays: number,
  dueDateIso: string | null,
  todayIso: string
): string {
  if (!dueDateIso || dueDateIso <= todayIso || intervalDays <= 0) {
    return 'Due today';
  }
  if (intervalDays === 1) return 'In 1 day';
  if (intervalDays < 30) return `In ${intervalDays} days`;
  const months = Math.round(intervalDays / 30);
  return months === 1 ? 'In ~1 mo' : `In ~${months} mos`;
}

export function calculateNextSrsState(
  prevState: VocabCardProgress | undefined,
  cardId: string,
  rating: VocabSrsRating,
  todayIso = getTodayIso()
): VocabCardProgress {
  const prevEase = prevState?.easeFactor ?? 2.5;
  const prevInterval = prevState?.intervalDays ?? 0;
  const prevReps = prevState?.repetitions ?? 0;
  const prevLapses = prevState?.lapses ?? 0;

  let intervalDays = 0;
  let easeFactor = prevEase;
  let repetitions = prevReps;
  let lapses = prevLapses;
  let flaggedChallenging = Boolean(prevState?.flaggedChallenging);

  if (rating === 'again') {
    intervalDays = 0;
    repetitions = 0;
    lapses = prevLapses + 1;
    easeFactor = Math.max(1.3, Number((prevEase - 0.2).toFixed(2)));
    flaggedChallenging = true;
  } else if (rating === 'hard') {
    intervalDays = prevReps === 0 ? 1 : Math.max(1, Math.round(prevInterval * 1.2));
    repetitions = Math.max(1, prevReps);
    easeFactor = Math.max(1.3, Number((prevEase - 0.15).toFixed(2)));
  } else if (rating === 'good') {
    if (prevReps === 0) {
      intervalDays = 1;
    } else if (prevReps === 1) {
      intervalDays = 3;
    } else {
      intervalDays = Math.max(4, Math.round(prevInterval * prevEase));
    }
    repetitions = prevReps + 1;
    if (repetitions >= 2 && flaggedChallenging) {
      flaggedChallenging = false;
    }
  } else {
    // easy
    if (prevReps === 0) {
      intervalDays = 4;
    } else {
      intervalDays = Math.max(6, Math.round(prevInterval * prevEase * 1.3));
    }
    repetitions = prevReps + 1;
    easeFactor = Math.min(2.8, Number((prevEase + 0.15).toFixed(2)));
    flaggedChallenging = false;
  }

  const dueDateIso =
    intervalDays <= 0 ? todayIso : shiftIsoDate(todayIso, intervalDays);

  return {
    cardId,
    savedManually: prevState?.savedManually,
    flaggedChallenging,
    intervalDays,
    easeFactor,
    repetitions,
    lapses,
    dueDateIso,
    lastReviewedAt: todayIso,
    lastRating: rating,
  };
}

export function previewNextIntervals(
  prevState: VocabCardProgress | undefined,
  cardId: string,
  todayIso = getTodayIso()
): Record<VocabSrsRating, string> {
  const ratings: VocabSrsRating[] = ['again', 'hard', 'good', 'easy'];
  const out = {} as Record<VocabSrsRating, string>;
  for (const r of ratings) {
    const next = calculateNextSrsState(prevState, cardId, r, todayIso);
    out[r] = next.intervalDays <= 0 ? 'Today' : `${next.intervalDays}d`;
  }
  return out;
}

export function extractVocabularyDeck(
  progress: UserProgress,
  catalog: VocabCardEntry[] = VOCAB_CARD_SUMMARY_ENTRIES,
  todayIso = getTodayIso()
): { cards: HydratedVocabCard[]; stats: VocabDeckStats } {
  const missedLessonIds = new Set(progress.reviewQueue.map((r) => r.lessonId));

  const seenIds = new Set<string>();
  const combinedCatalog: VocabCardEntry[] = [];
  for (const item of catalog) {
    if (!seenIds.has(item.id)) {
      seenIds.add(item.id);
      combinedCatalog.push(item);
    }
  }
  for (const custom of progress.customVocabCards ?? []) {
    if (!seenIds.has(custom.id)) {
      seenIds.add(custom.id);
      combinedCatalog.push(custom);
    }
  }

  const hydrated: HydratedVocabCard[] = combinedCatalog.map((entry) => {
    const srs = progress.vocabSrs[entry.id] ?? null;
    const sources: VocabSourceKind[] = [];

    const fromMistake =
      missedLessonIds.has(entry.sourceLessonId) ||
      entry.reviewTags.some((tag) => (progress.mistakeCountsByTag[tag] ?? 0) > 0);
    const fromLesson = Boolean(progress.lessonRecords[entry.sourceLessonId]);
    const fromDetective = Boolean(
      entry.sourceDetectiveId &&
        progress.solvedDetectiveIds.includes(entry.sourceDetectiveId)
    );
    const fromSaved = Boolean(srs?.savedManually);

    if (fromMistake) sources.push('mistake');
    if (fromLesson) sources.push('lesson');
    if (fromDetective) sources.push('detective');
    if (fromSaved) sources.push('saved');

    const isUnlocked = sources.length > 0 || srs !== null;
    const isChallenging =
      fromMistake || (srs?.lapses ?? 0) > 0 || Boolean(srs?.flaggedChallenging);
    const isDue = isUnlocked && (!srs || srs.dueDateIso <= todayIso);
    const isMastered = Boolean(srs && srs.repetitions >= 2 && srs.intervalDays >= 6);
    const capturedAnchor =
      progress.memoryAnchorsByCardId?.[entry.id] ?? entry.memoryAnchor;

    return {
      entry: capturedAnchor
        ? {
            ...entry,
            memoryAnchor: capturedAnchor,
            scene: capturedAnchor.capturedScene ?? entry.scene,
          }
        : entry,
      srs,
      sources,
      isUnlocked,
      isChallenging,
      isDue,
      isMastered,
      memoryAnchor: capturedAnchor,
      nextDueLabel: isUnlocked
        ? formatSrsIntervalLabel(srs?.intervalDays ?? 0, srs?.dueDateIso ?? null, todayIso)
        : `Lesson: ${entry.sourceLessonTitle}`,
    };
  });

  // Sort unlocked due challenging cards first, then unlocked due, then unlocked remaining, then catalog order
  hydrated.sort((a, b) => {
    const score = (c: HydratedVocabCard) => {
      if (c.isDue && c.isChallenging) return 0;
      if (c.isDue) return 1;
      if (c.isUnlocked && c.isChallenging) return 2;
      if (c.isUnlocked) return 3;
      return 4;
    };
    return score(a) - score(b);
  });

  const unlockedCards = hydrated.filter((c) => c.isUnlocked);
  const stats: VocabDeckStats = {
    totalCatalogCount: hydrated.length,
    unlockedCount: unlockedCards.length,
    dueCount: unlockedCards.filter((c) => c.isDue).length,
    challengingCount: unlockedCards.filter((c) => c.isChallenging).length,
    masteredCount: unlockedCards.filter((c) => c.isMastered).length,
  };

  return { cards: hydrated, stats };
}

export function rateVocabCardInProgress(
  prev: UserProgress,
  cardId: string,
  rating: VocabSrsRating,
  todayIso = getTodayIso()
): { nextProgress: UserProgress; awardedXp: number; nextSrs: VocabCardProgress } {
  const existing = prev.vocabSrs[cardId];
  const alreadyReviewedToday = existing?.lastReviewedAt === todayIso;
  const nextSrs = calculateNextSrsState(existing, cardId, rating, todayIso);

  // Award +5 XP once per card per day when recalled (hard/good/easy)
  const awardedXp = rating !== 'again' && !alreadyReviewedToday ? 5 : 0;

  const nextStreak =
    awardedXp > 0
      ? updateStreakForDate(prev.streakDays, prev.lastActiveDateIso, todayIso)
      : prev.streakDays;
  const isSameDay = prev.lastActiveDateIso === todayIso;
  const nextTodayXp =
    (isSameDay || !prev.lastActiveDateIso ? prev.todayXp : 0) + awardedXp;

  const nextHistory = mergeActivityHistory(prev.activityHistory, todayIso, {
    xp: awardedXp,
    lessonsCompleted: 0,
  });

  const draft: UserProgress = {
    ...prev,
    xp: prev.xp + awardedXp,
    streakDays: nextStreak,
    lastActiveDateIso: awardedXp > 0 ? todayIso : prev.lastActiveDateIso,
    todayXp: nextTodayXp,
    vocabSrs: {
      ...prev.vocabSrs,
      [cardId]: nextSrs,
    },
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
    nextSrs,
  };
}

export function toggleSaveVocabCardInProgress(
  prev: UserProgress,
  cardId: string,
  todayIso = getTodayIso()
): UserProgress {
  const existing = prev.vocabSrs[cardId];
  if (existing?.savedManually) {
    // Keep SRS history if already practiced, otherwise remove manual pin cleanly
    if (existing.lastReviewedAt || existing.lapses > 0) {
      return {
        ...prev,
        vocabSrs: {
          ...prev.vocabSrs,
          [cardId]: { ...existing, savedManually: false },
        },
      };
    }
    const nextMap = { ...prev.vocabSrs };
    delete nextMap[cardId];
    return { ...prev, vocabSrs: nextMap };
  }

  return {
    ...prev,
    vocabSrs: {
      ...prev.vocabSrs,
      [cardId]: existing
        ? { ...existing, savedManually: true }
        : {
            cardId,
            savedManually: true,
            intervalDays: 0,
            easeFactor: 2.5,
            repetitions: 0,
            lapses: 0,
            dueDateIso: todayIso,
            lastReviewedAt: null,
          },
    },
  };
}

export function seedStarterVocabDeckInProgress(
  prev: UserProgress,
  cardIds: string[] = [
    'vc-beside',
    'vc-look-for-vs-find',
    'vc-bored-vs-boring',
    'vc-get-over',
    'vc-unpredictable',
  ],
  todayIso = getTodayIso()
): UserProgress {
  const nextVocabSrs = { ...prev.vocabSrs };
  for (const id of cardIds) {
    if (!nextVocabSrs[id]) {
      nextVocabSrs[id] = {
        cardId: id,
        savedManually: true,
        intervalDays: 0,
        easeFactor: 2.5,
        repetitions: 0,
        lapses: 0,
        dueDateIso: todayIso,
        lastReviewedAt: null,
      };
    } else {
      nextVocabSrs[id] = { ...nextVocabSrs[id], savedManually: true };
    }
  }
  return {
    ...prev,
    vocabSrs: nextVocabSrs,
  };
}

export function matchesCefrBucket(
  level: CefrLevel,
  bucket: 'all' | 'A1-A2' | 'B1-B2' | 'C1-C2'
): boolean {
  if (bucket === 'all') return true;
  if (bucket === 'A1-A2') return level === 'A1' || level === 'A2';
  if (bucket === 'B1-B2') return level === 'B1' || level === 'B2';
  return level === 'C1' || level === 'C2';
}

export function getLookupFlashcardId(
  entry: WordLookupEntry,
  catalog: VocabCardEntry[] = VOCAB_CARD_SUMMARY_ENTRIES
): string {
  if (entry.vocabCardId && catalog.some((c) => c.id === entry.vocabCardId)) {
    return entry.vocabCardId;
  }
  const normalizedLemma = entry.lemma.toLowerCase().trim();
  const directCatalog = catalog.find(
    (c) => c.word.toLowerCase().trim() === normalizedLemma
  );
  if (directCatalog) {
    return directCatalog.id;
  }
  const slug = normalizedLemma.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return `dict-${slug || 'word'}`;
}

export function isLookupWordSavedInFlashcards(
  progress: UserProgress,
  entry: WordLookupEntry,
  catalog: VocabCardEntry[] = VOCAB_CARD_SUMMARY_ENTRIES
): boolean {
  const cardId = getLookupFlashcardId(entry, catalog);
  return Boolean(progress.vocabSrs[cardId]?.savedManually);
}

export function buildVocabMemoryAnchor(
  entry: WordLookupEntry,
  contextSentence?: string,
  sourceContext?: VocabCaptureSourceContext
): VocabMemoryAnchor {
  const cleanSentence = contextSentence?.trim() || entry.example;
  if (sourceContext) {
    const visualTag =
      sourceContext.visualTag?.trim() ||
      sourceContext.sceneOverride?.caption?.trim() ||
      `${sourceContext.originLabel} · ${entry.level}`;
    return {
      originMode: sourceContext.originMode,
      originLabel: sourceContext.originLabel,
      originDetail: sourceContext.originDetail,
      visualTag,
      showId: sourceContext.showId,
      episodeId: sourceContext.episodeId,
      districtId: sourceContext.districtId,
      caseId: sourceContext.caseId,
      lessonId: sourceContext.lessonId,
      capturedSentence: cleanSentence,
      ruContext: sourceContext.ruContext?.trim() || undefined,
      wordBlocks:
        sourceContext.wordBlocks && sourceContext.wordBlocks.length > 0
          ? sourceContext.wordBlocks
          : undefined,
      capturedScene: sourceContext.sceneOverride,
    };
  }

  return {
    originMode: 'dictionary',
    originLabel: 'Word Lookup',
    visualTag: `${entry.level} · ${entry.partOfSpeech}`,
    capturedSentence: cleanSentence,
  };
}

export function toggleSaveLookupWordInProgress(
  prev: UserProgress,
  entry: WordLookupEntry,
  contextSentence?: string,
  todayIso = getTodayIso(),
  catalog: VocabCardEntry[] = VOCAB_CARD_SUMMARY_ENTRIES,
  sourceContext?: VocabCaptureSourceContext
): { nextProgress: UserProgress; cardId: string; saved: boolean } {
  const cardId = getLookupFlashcardId(entry, catalog);
  const inMainCatalog = catalog.some((c) => c.id === cardId);
  const existingAnchors = prev.memoryAnchorsByCardId ?? {};

  if (inMainCatalog) {
    const nextProgress = toggleSaveVocabCardInProgress(prev, cardId, todayIso);
    const isNowSaved = Boolean(nextProgress.vocabSrs[cardId]?.savedManually);
    if (isNowSaved && (sourceContext || contextSentence?.trim())) {
      const anchor = buildVocabMemoryAnchor(entry, contextSentence, sourceContext);
      return {
        nextProgress: {
          ...nextProgress,
          memoryAnchorsByCardId: {
            ...existingAnchors,
            [cardId]: anchor,
          },
        },
        cardId,
        saved: true,
      };
    }
    if (!isNowSaved && !nextProgress.vocabSrs[cardId] && existingAnchors[cardId]) {
      const nextAnchors = { ...existingAnchors };
      delete nextAnchors[cardId];
      return {
        nextProgress: {
          ...nextProgress,
          memoryAnchorsByCardId: nextAnchors,
        },
        cardId,
        saved: false,
      };
    }
    return {
      nextProgress,
      cardId,
      saved: isNowSaved,
    };
  }

  const nextBase = toggleSaveVocabCardInProgress(prev, cardId, todayIso);
  const savedNow = Boolean(nextBase.vocabSrs[cardId]?.savedManually);
  const existingCustom = prev.customVocabCards ?? [];

  if (!savedNow) {
    // If SRS card entry was removed cleanly (never reviewed), also prune custom card list & anchor
    const stillHasSrs = Boolean(nextBase.vocabSrs[cardId]);
    const nextAnchors = { ...existingAnchors };
    if (!stillHasSrs) {
      delete nextAnchors[cardId];
    }
    return {
      nextProgress: {
        ...nextBase,
        customVocabCards: stillHasSrs
          ? existingCustom
          : existingCustom.filter((c) => c.id !== cardId),
        memoryAnchorsByCardId: nextAnchors,
      },
      cardId,
      saved: false,
    };
  }

  const anchor = buildVocabMemoryAnchor(entry, contextSentence, sourceContext);
  const sceneForCard: SceneSpec = sourceContext?.sceneOverride ?? {
    sceneId: 'word-blocks',
    action: 'discover',
    mood: 'curious',
    wordBlocksLabels:
      sourceContext?.wordBlocks && sourceContext.wordBlocks.length > 0
        ? sourceContext.wordBlocks
        : entry.word.split(/\s+/).slice(0, 3),
    accessibleText: `The cat highlights saved word "${entry.word}" (${anchor.originLabel}).`,
    caption: `${entry.word} · ${anchor.visualTag}`,
  };

  const alreadyHasCard = existingCustom.some((c) => c.id === cardId);
  if (alreadyHasCard) {
    const updatedCustom = sourceContext
      ? existingCustom.map((c) =>
          c.id === cardId
            ? {
                ...c,
                memoryAnchor: anchor,
                example: anchor.capturedSentence || c.example,
                scene: sourceContext.sceneOverride ?? c.scene,
              }
            : c
        )
      : existingCustom;
    return {
      nextProgress: {
        ...nextBase,
        customVocabCards: updatedCustom,
        memoryAnchorsByCardId: {
          ...existingAnchors,
          [cardId]: anchor,
        },
      },
      cardId,
      saved: true,
    };
  }

  const originTags = sourceContext
    ? [sourceContext.originMode, sourceContext.districtId, sourceContext.showId, sourceContext.lessonId].filter(
        (t): t is string => Boolean(t)
      )
    : [];

  const newCustomCard: VocabCardEntry = {
    id: cardId,
    word: entry.word,
    phonetic: entry.phonetic,
    partOfSpeech: entry.partOfSpeech,
    level: entry.level,
    sourceLessonId: sourceContext?.lessonId ?? 'word-lookup',
    sourceLessonTitle: anchor.originLabel,
    sourceDetectiveId: sourceContext?.caseId,
    meaning: entry.definition,
    ruMeaning: entry.ruTranslation,
    example: anchor.capturedSentence || entry.example,
    memoryNote:
      entry.physicsTip ||
      (sourceContext
        ? `Captured in ${anchor.originLabel}${anchor.originDetail ? ` · ${anchor.originDetail}` : ''}`
        : `Saved from Word Lookup (${entry.level} · ${entry.partOfSpeech})`),
    physicsCue: entry.physicsTip,
    reviewTags: Array.from(new Set(['word-lookup', entry.lemma, ...originTags])),
    scene: sceneForCard,
    memoryAnchor: anchor,
  };

  return {
    nextProgress: {
      ...nextBase,
      customVocabCards: [newCustomCard, ...existingCustom],
      memoryAnchorsByCardId: {
        ...existingAnchors,
        [cardId]: anchor,
      },
    },
    cardId,
    saved: true,
  };
}

export function getTalkPhraseCardId(phrase: string): string {
  const slug = phrase
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `phrase-${slug || 'lounge-note'}`;
}

export function isPhraseSavedInVocabDeck(
  progress: UserProgress,
  phrase: string
): boolean {
  const trimmed = phrase.trim();
  if (!trimmed) return false;
  const cardId = getTalkPhraseCardId(trimmed);
  return Boolean(progress.vocabSrs[cardId]?.savedManually);
}

export function savePhraseToVocabDeckInProgress(
  prev: UserProgress,
  payload: {
    phrase: string;
    meaning: string;
    example: string;
    level?: CefrLevel;
    tip?: string;
    ruMeaning?: string;
    scene?: SceneSpec;
  },
  todayIso = getTodayIso()
): { nextProgress: UserProgress; cardId: string; saved: boolean } {
  const cleanPhrase = payload.phrase.trim();
  const cardId = getTalkPhraseCardId(cleanPhrase);
  if (!cleanPhrase) {
    return { nextProgress: prev, cardId, saved: false };
  }

  const existingSrs = prev.vocabSrs[cardId];
  const nextSrs: VocabCardProgress = existingSrs
    ? { ...existingSrs, savedManually: true }
    : {
        cardId,
        savedManually: true,
        intervalDays: 0,
        easeFactor: 2.5,
        repetitions: 0,
        lapses: 0,
        dueDateIso: todayIso,
        lastReviewedAt: null,
      };

  const existingCustom = prev.customVocabCards ?? [];
  const alreadyPresent = existingCustom.some((c) => c.id === cardId);

  const loungeScene: SceneSpec = payload.scene ?? {
    sceneId: 'cozy-lounge',
    action: 'speakTo',
    mood: 'happy',
    characterCount: 2,
    highlight: 'speaker',
    accessibleText: 'Two cats practice saved conversational phrases in the cozy lounge.',
    caption: `${cleanPhrase}`,
  };

  const loungeAnchor: VocabMemoryAnchor = {
    originMode: 'talk',
    originLabel: 'Purrchat · Cozy Lounge',
    originDetail: 'Natural Phrasing Upgrade',
    visualTag: 'Cozy Lounge · Two-Cat Dialogue',
    capturedSentence: payload.example.trim() || cleanPhrase,
    ruContext: payload.ruMeaning?.trim() || undefined,
    capturedScene: loungeScene,
  };

  const newCard: VocabCardEntry = {
    id: cardId,
    word: cleanPhrase,
    phonetic: 'Cozy Lounge Phrase',
    partOfSpeech: 'Natural Expression',
    level: payload.level ?? 'A2',
    sourceLessonId: 'talk-with-cat',
    sourceLessonTitle: 'Cozy Lounge Studio',
    meaning: payload.meaning.trim() || 'Natural conversational phrase saved from Purrchat.',
    ruMeaning: payload.ruMeaning?.trim() || 'Разговорное выражение из Cozy Lounge.',
    example: payload.example.trim() || cleanPhrase,
    memoryNote:
      payload.tip?.trim() ||
      'Saved from your Cozy Lounge Writing Upgrade notes.',
    reviewTags: ['talk-with-cat', 'saved-phrase'],
    scene: loungeScene,
    memoryAnchor: loungeAnchor,
  };

  return {
    nextProgress: {
      ...prev,
      vocabSrs: {
        ...prev.vocabSrs,
        [cardId]: nextSrs,
      },
      customVocabCards: alreadyPresent ? existingCustom : [newCard, ...existingCustom],
      memoryAnchorsByCardId: {
        ...(prev.memoryAnchorsByCardId ?? {}),
        [cardId]: loungeAnchor,
      },
    },
    cardId,
    saved: true,
  };
}


