import test from 'node:test';
import assert from 'node:assert/strict';
import { CURRICULUM_LESSONS } from '../data/curriculum';
import {
  completeLessonInProgress,
  createInitialProgress,
  solveDetectiveCaseInProgress,
} from './progressEngine';
import { classifyLessonAxes, computeGrammarRadarProfile } from './radarMetrics';

test('classifyLessonAxes covers all 6 radar axes with multiple curriculum lessons each', () => {
  const counts = new Map<string, number>();

  for (const lesson of CURRICULUM_LESSONS) {
    const axes = classifyLessonAxes(lesson);
    assert.ok(axes.length >= 1, `${lesson.id} must map to at least 1 radar axis`);
    for (const axisId of axes) {
      counts.set(axisId, (counts.get(axisId) ?? 0) + 1);
    }
  }

  for (const axisId of [
    'sentence-order',
    'tenses-aspect',
    'modals-deduction',
    'passive-voice',
    'inversion-subjunctive',
    'space-lexicon',
  ]) {
    assert.ok((counts.get(axisId) ?? 0) >= 2, `Expected >=2 lessons for ${axisId}, got ${counts.get(axisId) ?? 0}`);
  }
});

test('computeGrammarRadarProfile starts at 0% and updates accurately with lesson completion, review queue, and detective cases', () => {
  const initial = createInitialProgress('teens', '2026-11-24');
  const emptyRadar = computeGrammarRadarProfile(initial, CURRICULUM_LESSONS);

  assert.equal(emptyRadar.length, 6);
  for (const axis of emptyRadar) {
    assert.equal(axis.score, 0);
    assert.equal(axis.completedLessons, 0);
    assert.equal(axis.averageAccuracy, null);
    assert.ok(axis.totalLessons >= 2);
    assert.ok(axis.nextLessonId !== null);
  }

  // Complete B1 Passive Voice cleanly (100% accuracy)
  const passiveLesson = CURRICULUM_LESSONS.find((l) => l.id === 'b1-passive-voice-blueprint')!;
  const afterPassive = completeLessonInProgress(initial, {
    lesson: passiveLesson,
    earnedXp: 60,
    firstAttemptCorrectCount: passiveLesson.exercises.length,
    totalCount: passiveLesson.exercises.length,
    todayIso: '2026-11-24',
  }).nextProgress;

  const passiveRadar = computeGrammarRadarProfile(afterPassive, CURRICULUM_LESSONS);
  const passiveAxis = passiveRadar.find((a) => a.id === 'passive-voice')!;
  assert.ok(passiveAxis.score > 50, `Expected passive-voice score > 50, got ${passiveAxis.score}`);
  assert.equal(passiveAxis.completedLessons, 1);
  assert.equal(passiveAxis.averageAccuracy, 100);
  assert.equal(passiveAxis.pendingReviews, 0);

  // Complete B2 Modal Perfects with one mistake -> verifies review penalty
  const modalLesson = CURRICULUM_LESSONS.find((l) => l.id === 'b2-modal-perfects-blueprint')!;
  const afterModalPerfect = completeLessonInProgress(afterPassive, {
    lesson: modalLesson,
    earnedXp: 50,
    firstAttemptCorrectCount: modalLesson.exercises.length,
    totalCount: modalLesson.exercises.length,
    todayIso: '2026-11-24',
  }).nextProgress;
  const cleanModalScore = computeGrammarRadarProfile(afterModalPerfect, CURRICULUM_LESSONS).find(
    (a) => a.id === 'modals-deduction'
  )!.score;

  const afterModalWithMiss = completeLessonInProgress(afterPassive, {
    lesson: modalLesson,
    earnedXp: 40,
    firstAttemptCorrectCount: modalLesson.exercises.length - 1,
    totalCount: modalLesson.exercises.length,
    missedExercises: [modalLesson.exercises[0]],
    todayIso: '2026-11-24',
  }).nextProgress;
  const missedModalAxis = computeGrammarRadarProfile(afterModalWithMiss, CURRICULUM_LESSONS).find(
    (a) => a.id === 'modals-deduction'
  )!;
  assert.equal(missedModalAxis.pendingReviews, 1);
  assert.ok(missedModalAxis.score < cleanModalScore);

  // Solve Word Detective case -> boosts space-lexicon without crashing score bounds
  const withDetective = solveDetectiveCaseInProgress(
    afterModalWithMiss,
    'wd-unhappy',
    15,
    '2026-11-24'
  ).nextProgress;
  const spaceAxis = computeGrammarRadarProfile(withDetective, CURRICULUM_LESSONS).find(
    (a) => a.id === 'space-lexicon'
  )!;
  assert.ok(spaceAxis.score > 0 && spaceAxis.score <= 100);
});
