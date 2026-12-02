import test from 'node:test';
import assert from 'node:assert/strict';
import { CURRICULUM_LESSONS } from '../data/curriculum';
import {
  buildCatMoodDiarySummary,
  deriveCatMoodForLesson,
  resolvePersonalityStage,
} from './catMoodDiaryEngine';
import { completeLessonInProgress, createInitialProgress } from './progressEngine';

test('buildCatMoodDiarySummary starts at Stage 1 Curious Kitten with empty diary', () => {
  const initial = createInitialProgress('teens', '2026-11-26');
  const summary = buildCatMoodDiarySummary(initial, CURRICULUM_LESSONS, '2026-11-26');

  assert.equal(summary.entries.length, 0);
  assert.equal(summary.completedLessonsCount, 0);
  assert.equal(summary.currentStage.stage, 1);
  assert.equal(summary.currentStage.title, 'Curious Kitten');
  assert.equal(summary.nextStage?.title, 'Playful Explorer');
  assert.equal(summary.lessonsToNextStage, 1);
  assert.equal(summary.loggedToday, false);
  assert.equal(summary.dominantMood, null);
});

test('completeLessonInProgress logs daily cat moods and evolves personality across completed lessons', () => {
  let progress = createInitialProgress('teens', '2026-11-24');

  const lessons = CURRICULUM_LESSONS.slice(0, 4);
  const dates = ['2026-11-24', '2026-11-25', '2026-11-26', '2026-11-26'];

  lessons.forEach((lesson, idx) => {
    progress = completeLessonInProgress(progress, {
      lesson,
      earnedXp: 40,
      firstAttemptCorrectCount: 4,
      totalCount: 4,
      todayIso: dates[idx],
    }).nextProgress;
  });

  const summary = buildCatMoodDiarySummary(progress, CURRICULUM_LESSONS, '2026-11-26');
  assert.equal(summary.entries.length, 4);
  assert.equal(summary.completedLessonsCount, 4);
  assert.equal(summary.loggedToday, true);
  assert.equal(summary.todayEntries.length, 2);
  assert.equal(summary.currentStage.stage, 3);
  assert.equal(summary.currentStage.title, 'Attentive Listener');
  assert.equal(summary.nextStage?.title, 'Spatial Strategist');
  assert.equal(summary.lessonsToNextStage, 6);
  assert.ok(summary.dominantMood !== null);
  assert.ok(summary.personalitySummary.includes('4 lessons'));
});

test('replaying a lesson on the same day updates that day mood entry rather than duplicating it', () => {
  let progress = createInitialProgress('adults', '2026-11-26');
  const lesson = CURRICULUM_LESSONS[0];

  progress = completeLessonInProgress(progress, {
    lesson,
    earnedXp: 20,
    firstAttemptCorrectCount: 2,
    totalCount: 4, // 50% -> curious
    todayIso: '2026-11-26',
  }).nextProgress;

  assert.equal(progress.moodDiary.length, 1);
  assert.equal(progress.moodDiary[0].mood, 'curious');

  progress = completeLessonInProgress(progress, {
    lesson,
    earnedXp: 40,
    firstAttemptCorrectCount: 4,
    totalCount: 4, // 100% -> lesson default mood
    todayIso: '2026-11-26',
  }).nextProgress;

  assert.equal(progress.moodDiary.length, 1);
  assert.equal(progress.moodDiary[0].accuracy, 100);
  assert.equal(progress.moodDiary[0].mood, deriveCatMoodForLesson(lesson, 100));
});

test('buildCatMoodDiarySummary reconstructs mood entries when lessonRecords predate moodDiary', () => {
  const base = createInitialProgress('kids', '2026-11-26');
  const lesson = CURRICULUM_LESSONS[1];
  const legacyLikeProgress = {
    ...base,
    moodDiary: [],
    lessonRecords: {
      [lesson.id]: {
        lessonId: lesson.id,
        completedCount: 1,
        bestAccuracy: 95,
        firstAttemptAccuracy: 95,
        xpAwarded: true,
        lastCompletedAt: '2026-11-25',
        tracksCompleted: ['kids' as const],
        needsReview: false,
      },
    },
  };

  const summary = buildCatMoodDiarySummary(
    legacyLikeProgress,
    CURRICULUM_LESSONS,
    '2026-11-26'
  );
  assert.equal(summary.entries.length, 1);
  assert.equal(summary.entries[0].lessonId, lesson.id);
  assert.equal(summary.entries[0].dateIso, '2026-11-25');
  assert.equal(summary.currentStage.stage, 2);
  assert.equal(summary.currentStage.title, 'Playful Explorer');
});

test('resolvePersonalityStage advances cleanly through all 5 stages', () => {
  assert.equal(resolvePersonalityStage(0).currentStage.stage, 1);
  assert.equal(resolvePersonalityStage(1).currentStage.stage, 2);
  assert.equal(resolvePersonalityStage(4).currentStage.stage, 3);
  assert.equal(resolvePersonalityStage(10).currentStage.stage, 4);
  assert.equal(resolvePersonalityStage(20).currentStage.stage, 5);
  assert.equal(resolvePersonalityStage(25).nextStage, null);
  assert.equal(resolvePersonalityStage(25).stageProgressPercent, 100);
});
