import test from 'node:test';
import assert from 'node:assert/strict';
import { VOCAB_DECK_CATALOG } from '../data/vocabDeck';
import { createInitialProgress } from './progressEngine';
import {
  calculateNextSrsState,
  extractVocabularyDeck,
  isLookupWordSavedInFlashcards,
  rateVocabCardInProgress,
  seedStarterVocabDeckInProgress,
  toggleSaveLookupWordInProgress,
  toggleSaveVocabCardInProgress,
} from './vocabDeckEngine';
import { lookupWord } from './wordLookupEngine';

test('extractVocabularyDeck starts empty until lessons, detective cases, or bookmarks exist', () => {
  const fresh = createInitialProgress('teens', '2026-11-24');
  const { cards, stats } = extractVocabularyDeck(fresh, VOCAB_DECK_CATALOG, '2026-11-24');

  assert.equal(stats.totalCatalogCount, VOCAB_DECK_CATALOG.length);
  assert.equal(stats.unlockedCount, 0);
  assert.equal(stats.dueCount, 0);
  assert.ok(cards.every((c) => !c.isUnlocked));
});

test('extractVocabularyDeck extracts words from completed lessons and flags missed topics as challenging first', () => {
  const base = createInitialProgress('adults', '2026-11-24');
  base.lessonRecords['in-on-at'] = {
    lessonId: 'in-on-at',
    completedCount: 1,
    bestAccuracy: 100,
    firstAttemptAccuracy: 100,
    xpAwarded: true,
    lastCompletedAt: '2026-11-24',
    tracksCompleted: ['adults'],
    needsReview: false,
  };
  base.lessonRecords['bored-boring'] = {
    lessonId: 'bored-boring',
    completedCount: 1,
    bestAccuracy: 60,
    firstAttemptAccuracy: 60,
    xpAwarded: true,
    lastCompletedAt: '2026-11-24',
    tracksCompleted: ['adults'],
    needsReview: true,
  };
  base.reviewQueue = [
    {
      id: 'bored-boring:ex-1',
      lessonId: 'bored-boring',
      exerciseId: 'ex-1',
      reviewTag: 'bored-boring',
      prompt: 'Choose the feeling adjective',
      correctAnswer: 'bored',
      missedAtIso: '2026-11-24',
      timesMissed: 1,
      timesResolved: 0,
    },
  ];
  base.solvedDetectiveIds = ['wd-ostensibly'];

  const { cards, stats } = extractVocabularyDeck(base, VOCAB_DECK_CATALOG, '2026-11-24');
  const unlocked = cards.filter((c) => c.isUnlocked);

  assert.equal(stats.unlockedCount, 3);
  assert.equal(stats.dueCount, 3);
  assert.equal(stats.challengingCount, 1);
  // Missed word must sort first ahead of regular completed-lesson words
  assert.equal(unlocked[0].entry.id, 'vc-bored-vs-boring');
  assert.equal(unlocked[0].isChallenging, true);
  assert.ok(unlocked.some((c) => c.entry.id === 'vc-ostensibly' && c.sources.includes('detective')));
  assert.ok(unlocked.some((c) => c.entry.id === 'vc-beside' && c.sources.includes('lesson')));
});

test('calculateNextSrsState advances SM-2 intervals on good/easy and resets on again', () => {
  const today = '2026-11-24';

  const firstGood = calculateNextSrsState(undefined, 'vc-beside', 'good', today);
  assert.equal(firstGood.intervalDays, 1);
  assert.equal(firstGood.repetitions, 1);
  assert.equal(firstGood.dueDateIso, '2026-11-25');

  const secondGood = calculateNextSrsState(firstGood, 'vc-beside', 'good', '2026-11-25');
  assert.equal(secondGood.intervalDays, 3);
  assert.equal(secondGood.repetitions, 2);
  assert.equal(secondGood.dueDateIso, '2026-11-28');

  const lapsed = calculateNextSrsState(secondGood, 'vc-beside', 'again', '2026-11-28');
  assert.equal(lapsed.intervalDays, 0);
  assert.equal(lapsed.repetitions, 0);
  assert.equal(lapsed.lapses, 1);
  assert.equal(lapsed.flaggedChallenging, true);
  assert.equal(lapsed.dueDateIso, '2026-11-28');

  const firstEasy = calculateNextSrsState(undefined, 'vc-ostensibly', 'easy', today);
  assert.equal(firstEasy.intervalDays, 4);
  assert.equal(firstEasy.dueDateIso, '2026-11-28');
});

test('rateVocabCardInProgress awards +5 XP once per card per day and updates mastered status', () => {
  const today = '2026-11-24';
  let progress = seedStarterVocabDeckInProgress(
    createInitialProgress('teens', today),
    ['vc-beside'],
    today
  );

  const firstRate = rateVocabCardInProgress(progress, 'vc-beside', 'good', today);
  assert.equal(firstRate.awardedXp, 5);
  assert.equal(firstRate.nextProgress.xp, 5);
  assert.equal(firstRate.nextProgress.todayXp, 5);

  // Re-rating same card on same day does not farm XP
  const repeatSameDay = rateVocabCardInProgress(
    firstRate.nextProgress,
    'vc-beside',
    'easy',
    today
  );
  assert.equal(repeatSameDay.awardedXp, 0);
  assert.equal(repeatSameDay.nextProgress.xp, 5);

  // Grading Easy after a day pushes interval >= 6 days -> Mastered
  const day2 = rateVocabCardInProgress(
    repeatSameDay.nextProgress,
    'vc-beside',
    'easy',
    '2026-11-26'
  );
  assert.equal(day2.awardedXp, 5);
  const { stats } = extractVocabularyDeck(day2.nextProgress, VOCAB_DECK_CATALOG, '2026-11-26');
  assert.equal(stats.dueCount, 0);
  assert.equal(stats.masteredCount, 1);
});

test('toggleSaveVocabCardInProgress bookmarks and unbookmarks catalog words cleanly', () => {
  const today = '2026-11-24';
  const base = createInitialProgress('kids', today);

  const saved = toggleSaveVocabCardInProgress(base, 'vc-mitigate', today);
  assert.ok(saved.vocabSrs['vc-mitigate']?.savedManually);

  const unsaved = toggleSaveVocabCardInProgress(saved, 'vc-mitigate', today);
  assert.equal(unsaved.vocabSrs['vc-mitigate'], undefined);
});

test('toggleSaveLookupWordInProgress saves both catalog phrasal verbs and custom dictionary words into extracted deck', () => {
  const today = '2026-11-24';
  let progress = createInitialProgress('teens', today);

  const phraseEntry = lookupWord('figure out');
  assert.ok(phraseEntry);
  const phraseSaved = toggleSaveLookupWordInProgress(
    progress,
    phraseEntry,
    'Leo figured out the clue.',
    today
  );
  progress = phraseSaved.nextProgress;
  assert.equal(phraseSaved.saved, true);
  assert.equal(phraseSaved.cardId, 'vc-figure-out');
  assert.equal(isLookupWordSavedInFlashcards(progress, phraseEntry), true);

  const customEntry = lookupWord('fountain');
  assert.ok(customEntry);
  const customSaved = toggleSaveLookupWordInProgress(
    progress,
    customEntry,
    'Meet beside the Central Fountain.',
    today
  );
  progress = customSaved.nextProgress;
  assert.equal(customSaved.saved, true);
  assert.equal(customSaved.cardId, 'dict-fountain');
  assert.equal(isLookupWordSavedInFlashcards(progress, customEntry), true);

  const { cards, stats } = extractVocabularyDeck(progress, VOCAB_DECK_CATALOG, today);
  assert.equal(stats.unlockedCount, 2);
  assert.ok(cards.some((c) => c.entry.id === 'vc-figure-out' && c.isUnlocked));
  assert.ok(cards.some((c) => c.entry.id === 'dict-fountain' && c.isUnlocked));

  // Unsaving unreviewed custom word removes it cleanly
  const customUnsaved = toggleSaveLookupWordInProgress(
    progress,
    customEntry,
    undefined,
    today
  );
  assert.equal(customUnsaved.saved, false);
  assert.equal(isLookupWordSavedInFlashcards(customUnsaved.nextProgress, customEntry), false);
});

