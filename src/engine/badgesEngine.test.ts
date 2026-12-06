import test from 'node:test';
import assert from 'node:assert/strict';
import { BADGE_DEFINITIONS, CURRICULUM_LESSONS } from '../data/curriculum';
import { computeNextBadgeMilestone } from './dashboardEngine';
import {
  computeBadgesGalleryState,
  filterBadgesGalleryItems,
} from './badgesEngine';
import {
  completeLessonInProgress,
  createInitialProgress,
  isMorningLessonHour,
  recordSpatialQuizAnswerInProgress,
} from './progressEngine';
import { rateVocabCardInProgress } from './vocabDeckEngine';
import { VOCAB_DECK_CATALOG } from '../data/vocabDeck';

test('Early Bird badge unlocks only for morning lesson hours (5 AM–11:59 AM)', () => {
  assert.equal(isMorningLessonHour(4), false);
  assert.equal(isMorningLessonHour(5), true);
  assert.equal(isMorningLessonHour(11), true);
  assert.equal(isMorningLessonHour(12), false);

  const initial = createInitialProgress('teens', '2026-11-26');
  const lesson = CURRICULUM_LESSONS[0];

  // Evening completion should NOT unlock Early Bird
  const evening = completeLessonInProgress(initial, {
    lesson,
    earnedXp: 30,
    firstAttemptCorrectCount: lesson.exercises.length,
    totalCount: lesson.exercises.length,
    todayIso: '2026-11-26',
    completedHour: 19,
  });
  assert.equal(evening.nextProgress.morningLessonsCount, 0);
  assert.equal(evening.nextProgress.unlockedBadgeIds.includes('early-bird'), false);

  // Morning completion unlocks Early Bird
  const morning = completeLessonInProgress(evening.nextProgress, {
    lesson: CURRICULUM_LESSONS[1],
    earnedXp: 30,
    firstAttemptCorrectCount: lesson.exercises.length,
    totalCount: lesson.exercises.length,
    todayIso: '2026-11-26',
    completedHour: 8,
  });
  assert.equal(morning.nextProgress.morningLessonsCount, 1);
  assert.ok(morning.nextProgress.unlockedBadgeIds.includes('early-bird'));
});

test('Grammar Guru badge unlocks at 5+ spatial quiz answers with >=80% accuracy', () => {
  let state = createInitialProgress('adults', '2026-11-26');

  // 4 perfect answers are not enough yet (threshold is 5 scenes)
  for (let i = 0; i < 4; i++) {
    const res = recordSpatialQuizAnswerInProgress(state, true);
    state = res.nextProgress;
    assert.equal(state.unlockedBadgeIds.includes('grammar-guru'), false);
  }

  // 5th wrong answer gives 4/5 = 80%, which meets >= 80% accuracy!
  const fifth = recordSpatialQuizAnswerInProgress(state, false);
  assert.equal(fifth.nextProgress.spatialQuizStats.totalAnswered, 5);
  assert.equal(fifth.nextProgress.spatialQuizStats.totalCorrect, 4);
  assert.ok(fifth.nextProgress.unlockedBadgeIds.includes('grammar-guru'));
  assert.ok(fifth.newlyUnlockedBadges.some((b) => b.id === 'grammar-guru'));

  // Low accuracy (3/5 = 60%) should remain locked
  let lowAcc = createInitialProgress('kids', '2026-11-26');
  for (const ok of [true, false, true, false, true]) {
    lowAcc = recordSpatialQuizAnswerInProgress(lowAcc, ok).nextProgress;
  }
  assert.equal(lowAcc.spatialQuizStats.totalAnswered, 5);
  assert.equal(lowAcc.spatialQuizStats.totalCorrect, 3);
  assert.equal(lowAcc.unlockedBadgeIds.includes('grammar-guru'), false);
});

test('Deck Purr-fector and Mood Whisperer badges unlock cleanly from Vocab Deck & Mood Diary', () => {
  let state = createInitialProgress('teens', '2026-11-26');

  // Review 5 unique vocab cards
  for (let i = 0; i < 5; i++) {
    state = rateVocabCardInProgress(
      state,
      VOCAB_DECK_CATALOG[i].id,
      'good',
      '2026-11-26'
    ).nextProgress;
  }
  assert.ok(state.unlockedBadgeIds.includes('vocab-collector'));

  // Complete 5 lessons to accumulate 5 Mood Diary entries
  for (let i = 0; i < 5; i++) {
    state = completeLessonInProgress(state, {
      lesson: CURRICULUM_LESSONS[i],
      earnedXp: 30,
      firstAttemptCorrectCount: 4,
      totalCount: 4,
      todayIso: '2026-11-26',
      completedHour: 15,
    }).nextProgress;
  }
  assert.equal(state.moodDiary.length, 5);
  assert.ok(state.unlockedBadgeIds.includes('cat-chronicler'));
});

test('computeBadgesGalleryState and filterBadgesGalleryItems compute totals and category filters', () => {
  let state = createInitialProgress('teens', '2026-11-26');
  state = completeLessonInProgress(state, {
    lesson: CURRICULUM_LESSONS[0],
    earnedXp: 40,
    firstAttemptCorrectCount: CURRICULUM_LESSONS[0].exercises.length,
    totalCount: CURRICULUM_LESSONS[0].exercises.length,
    todayIso: '2026-11-26',
    completedHour: 9,
  }).nextProgress;

  const gallery = computeBadgesGalleryState(state, BADGE_DEFINITIONS);
  assert.equal(gallery.totalBadges, 12);
  assert.equal(gallery.totalUnlocked, 3); // first-purr, early-bird, sharp-ears
  assert.equal(gallery.completionPercent, 25);

  const unlockedOnly = filterBadgesGalleryItems(gallery.items, 'unlocked');
  assert.equal(unlockedOnly.length, 3);
  const accuracyOnly = filterBadgesGalleryItems(gallery.items, 'accuracy');
  assert.equal(accuracyOnly.length, 2);
  assert.ok(accuracyOnly.some((i) => i.badge.id === 'grammar-guru'));

  const milestone = computeNextBadgeMilestone(state, BADGE_DEFINITIONS);
  assert.ok(milestone);

  const sleuthItem = gallery.items.find((i) => i.badge.id === 'word-detective');
  assert.ok(sleuthItem);
  assert.equal(sleuthItem.badge.title, 'Sleuthpawy');
  assert.match(sleuthItem.ctaLabel, /Sleuthpawy/);
});
