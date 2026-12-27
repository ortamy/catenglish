import test from 'node:test';
import assert from 'node:assert/strict';
import { CURRICULUM_LESSONS, CURRICULUM_ROADMAP } from '../data/curriculum';
import { LessonRecord } from '../types/learning';
import {
  filterReadyLessons,
  filterRoadmapTopics,
  getLessonSearchHaystack,
  mapCategoryToFilterGroup,
  pickContinueLesson,
} from './learnFilter';

test('mapCategoryToFilterGroup maps all LessonCategory values into grammar, vocabulary, or conversational', () => {
  assert.equal(mapCategoryToFilterGroup('sentence-structure'), 'grammar');
  assert.equal(mapCategoryToFilterGroup('pronouns-verbs'), 'grammar');
  assert.equal(mapCategoryToFilterGroup('prepositions'), 'grammar');
  assert.equal(mapCategoryToFilterGroup('grammar'), 'grammar');
  assert.equal(mapCategoryToFilterGroup('vocabulary'), 'vocabulary');
  assert.equal(mapCategoryToFilterGroup('verbs-perspective'), 'vocabulary');
  assert.equal(mapCategoryToFilterGroup('perception'), 'vocabulary');
  assert.equal(mapCategoryToFilterGroup('phrasal-verbs'), 'conversational');
  assert.equal(mapCategoryToFilterGroup('fluency'), 'conversational');
});

test('filterReadyLessons partitions all 311 ready lessons across categories and searches titles, tags, and target vocabulary inside lessons', () => {
  const grammar = filterReadyLessons(CURRICULUM_LESSONS, { category: 'grammar' });
  const vocab = filterReadyLessons(CURRICULUM_LESSONS, { category: 'vocabulary' });
  const conv = filterReadyLessons(CURRICULUM_LESSONS, { category: 'conversational' });

  assert.equal(grammar.length + vocab.length + conv.length, CURRICULUM_LESSONS.length);
  assert.ok(vocab.some((l) => l.id === 'borrow-lend'));
  assert.ok(conv.some((l) => l.id === 'phrasal-verbs-picture'));

  const passiveSearch = filterReadyLessons(CURRICULUM_LESSONS, { query: 'passive' });
  assert.ok(passiveSearch.length >= 2);
  assert.ok(
    passiveSearch.every((l) => getLessonSearchHaystack(l).includes('passive'))
  );

  // Target vocabulary word appearing inside lesson exercises/examples
  const targetLesson = CURRICULUM_LESSONS.find((l) => l.id === 'too-enough');
  assert.ok(targetLesson);
  const sampleExerciseWord = targetLesson.exercises.find(
    (ex) => ex.spokenSentence.toLowerCase().includes('coat')
  );
  if (sampleExerciseWord) {
    const coatResults = filterReadyLessons(CURRICULUM_LESSONS, { query: 'coat' });
    assert.ok(coatResults.some((l) => l.id === 'too-enough'));
  }

  const umbrellaResults = filterReadyLessons(CURRICULUM_LESSONS, { query: 'umbrella' });
  assert.ok(umbrellaResults.length >= 1);
  assert.ok(umbrellaResults.every((l) => getLessonSearchHaystack(l).includes('umbrella')));
});

test('filterReadyLessons filters accurately by completionStatus (uncompleted, completed, needs-review) and pickContinueLesson selects next target', () => {
  const first = CURRICULUM_LESSONS[0];
  const second = CURRICULUM_LESSONS[1];
  const third = CURRICULUM_LESSONS[2];

  const records: Record<string, LessonRecord> = {
    [first.id]: {
      lessonId: first.id,
      completedCount: 1,
      bestAccuracy: 95,
      firstAttemptAccuracy: 95,
      xpAwarded: true,
      lastCompletedAt: '2026-12-01T10:00:00Z',
      tracksCompleted: ['teens'],
      needsReview: false,
    },
    [second.id]: {
      lessonId: second.id,
      completedCount: 1,
      bestAccuracy: 60,
      firstAttemptAccuracy: 60,
      xpAwarded: true,
      lastCompletedAt: '2026-12-01T11:00:00Z',
      tracksCompleted: ['teens'],
      needsReview: true,
    },
  };

  const completed = filterReadyLessons(CURRICULUM_LESSONS, {
    completionStatus: 'completed',
    lessonRecords: records,
  });
  assert.equal(completed.length, 2);

  const needsReview = filterReadyLessons(CURRICULUM_LESSONS, {
    completionStatus: 'needs-review',
    lessonRecords: records,
  });
  assert.equal(needsReview.length, 1);
  assert.equal(needsReview[0].id, second.id);

  const uncompleted = filterReadyLessons(CURRICULUM_LESSONS, {
    completionStatus: 'uncompleted',
    lessonRecords: records,
  });
  assert.equal(uncompleted.length, CURRICULUM_LESSONS.length - 2);
  assert.equal(uncompleted[0].id, third.id);

  const initialPick = pickContinueLesson(CURRICULUM_LESSONS, {});
  assert.ok(initialPick);
  assert.equal(initialPick.mode, 'start');
  assert.equal(initialPick.lesson.id, first.id);

  const resumePick = pickContinueLesson(CURRICULUM_LESSONS, records);
  assert.ok(resumePick);
  assert.equal(resumePick.mode, 'continue');
  assert.equal(resumePick.lesson.id, third.id);
});

test('filterRoadmapTopics searches across all expanded roadmap topics by query, level, and category', () => {
  const reportedSpeech = filterRoadmapTopics(CURRICULUM_ROADMAP, {
    query: 'reported speech',
    status: 'ready',
  });
  assert.ok(reportedSpeech.length >= 1);

  const thirdConditional = filterRoadmapTopics(CURRICULUM_ROADMAP, {
    query: 'third conditional',
    status: 'ready',
  });
  assert.ok(thirdConditional.length >= 1);

  const invertedConditionals = filterRoadmapTopics(CURRICULUM_ROADMAP, {
    query: 'inverted conditionals',
    status: 'ready',
  });
  assert.ok(invertedConditionals.length >= 1);

  const comingSoonTopics = filterRoadmapTopics(CURRICULUM_ROADMAP, {
    status: 'coming-soon',
  });
  assert.equal(comingSoonTopics.length, 0);

  const b2Conversational = filterRoadmapTopics(CURRICULUM_ROADMAP, {
    level: 'B2',
    category: 'conversational',
  });
  assert.ok(b2Conversational.length >= 1);
  assert.ok(b2Conversational.every((t) => t.estimatedLevel === 'B2'));

  const none = filterRoadmapTopics(CURRICULUM_ROADMAP, { query: 'zzzznotfound123' });
  assert.equal(none.length, 0);
});
