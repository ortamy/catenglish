import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BADGE_DEFINITIONS,
  CURRICULUM_LESSONS,
  CURRICULUM_ROADMAP,
} from '../data/curriculum';
import { VOCAB_DECK_CATALOG } from '../data/vocabDeck';
import {
  computeCefrMatrixSummary,
  computeDailyGoalState,
  computeNextBadgeMilestone,
  computeProficiencyRecommendations,
  computeWeeklyMomentum,
  DAILY_GRAMMAR_NUGGETS,
  DASHBOARD_QUICK_CHECKS,
  getDailyGrammarNugget,
  getInitialQuickCheckIndex,
  getRecommendedNextAction,
} from './dashboardEngine';
import { completeLessonInProgress, createInitialProgress } from './progressEngine';
import { computeGrammarRadarProfile } from './radarMetrics';
import { extractVocabularyDeck } from './vocabDeckEngine';

test('getRecommendedNextAction picks Lesson 1 for brand new learner', () => {
  const progress = createInitialProgress('teens', '2026-11-24');
  const rec = getRecommendedNextAction(progress, CURRICULUM_LESSONS);

  assert.equal(rec.kind, 'next-lesson');
  assert.equal(rec.lesson.id, CURRICULUM_LESSONS[0].id);
  assert.equal(rec.ctaLabel, 'Start First Lesson');
});

test('getRecommendedNextAction prioritizes lessons flagged needsReview', () => {
  const initial = createInitialProgress('adults', '2026-11-24');
  const { nextProgress } = completeLessonInProgress(initial, {
    lesson: CURRICULUM_LESSONS[0],
    earnedXp: 15,
    firstAttemptCorrectCount: 1,
    totalCount: 4, // 25% accuracy -> needsReview = true
    todayIso: '2026-11-24',
  });

  const rec = getRecommendedNextAction(nextProgress, CURRICULUM_LESSONS);
  assert.equal(rec.kind, 'review-lesson');
  assert.equal(rec.lesson.id, CURRICULUM_LESSONS[0].id);
  assert.equal(rec.ctaLabel, 'Review Lesson');
});

test('computeProficiencyRecommendations curates 3 A1 foundational lessons for a brand-new learner', () => {
  const initial = createInitialProgress('teens', '2026-11-24');
  const recs = computeProficiencyRecommendations(initial, CURRICULUM_LESSONS);

  assert.equal(recs.activeCefrLevel, 'A1');
  assert.equal(recs.overallAccuracy, null);
  assert.equal(recs.allMastered, false);
  assert.equal(recs.items.length, 3);
  assert.equal(recs.items[0].lesson.id, 'build-a-sentence');
  for (const item of recs.items) {
    assert.equal(item.lesson.estimatedLevel, 'A1');
    assert.ok(item.reason.length > 0);
  }
  const uniqueAxes = new Set(recs.items.map((i) => i.axisId));
  assert.equal(uniqueAxes.size, 3);
});

test('computeProficiencyRecommendations puts queued-review low-accuracy lessons first', () => {
  let progress = createInitialProgress('adults', '2026-11-24');
  const lesson1 = CURRICULUM_LESSONS.find((l) => l.id === 'build-a-sentence')!;
  const lesson2 = CURRICULUM_LESSONS.find((l) => l.id === 'subject-pronouns')!;
  const lesson4 = CURRICULUM_LESSONS.find((l) => l.id === 'in-on-at')!;

  progress = completeLessonInProgress(progress, {
    lesson: lesson1,
    earnedXp: 40,
    firstAttemptCorrectCount: 4,
    totalCount: 4,
    todayIso: '2026-11-24',
  }).nextProgress;

  progress = completeLessonInProgress(progress, {
    lesson: lesson2,
    earnedXp: 40,
    firstAttemptCorrectCount: 4,
    totalCount: 4,
    todayIso: '2026-11-24',
  }).nextProgress;

  progress = completeLessonInProgress(progress, {
    lesson: lesson4,
    earnedXp: 15,
    firstAttemptCorrectCount: 1,
    totalCount: 4,
    missedExercises: lesson4.exercises.slice(0, 2),
    todayIso: '2026-11-24',
  }).nextProgress;

  const recs = computeProficiencyRecommendations(progress, CURRICULUM_LESSONS);
  assert.equal(recs.items[0].lesson.id, 'in-on-at');
  assert.equal(recs.items[0].matchKind, 'review');
  assert.equal(recs.items[0].queuedMistakes, 2);
  assert.equal(recs.items[0].previousBestAccuracy, 25);
});

test('computeProficiencyRecommendations advances frontier to B1 and targets mistake tags after A1+A2 mastery', () => {
  let progress = createInitialProgress('adults', '2026-11-24');
  const a1A2Lessons = CURRICULUM_LESSONS.filter(
    (l) => l.estimatedLevel === 'A1' || l.estimatedLevel === 'A2'
  );
  for (const lesson of a1A2Lessons) {
    progress = completeLessonInProgress(progress, {
      lesson,
      earnedXp: 40,
      firstAttemptCorrectCount: 4,
      totalCount: 4,
      todayIso: '2026-11-24',
    }).nextProgress;
  }

  // Inject mistake history targeting modal verbs so Modal Verbs in Context rises to top
  progress = {
    ...progress,
    mistakeCountsByTag: {
      ...progress.mistakeCountsByTag,
      modals: 3,
      'deduction-obligation': 2,
    },
  };

  const radar = computeGrammarRadarProfile(progress, CURRICULUM_LESSONS);
  const recs = computeProficiencyRecommendations(progress, CURRICULUM_LESSONS, radar);

  assert.equal(recs.activeCefrLevel, 'B1');
  assert.equal(recs.overallAccuracy, 100);
  assert.equal(recs.items[0].lesson.id, 'modal-verbs-nuance');
  assert.ok(recs.items.every((i) => ['B1', 'B2'].includes(i.lesson.estimatedLevel)));
});

test('computeProficiencyRecommendations enters refresh mode when all lessons are mastered', () => {
  let progress = createInitialProgress('teens', '2026-11-24');
  for (const lesson of CURRICULUM_LESSONS) {
    progress = completeLessonInProgress(progress, {
      lesson,
      earnedXp: 40,
      firstAttemptCorrectCount: lesson.id === 'b1-passive-voice-blueprint' ? 4 : 5,
      totalCount: 5, // 80% for passive blueprint, 100% for others
      todayIso: '2026-11-24',
    }).nextProgress;
  }

  const recs = computeProficiencyRecommendations(progress, CURRICULUM_LESSONS);
  assert.equal(recs.allMastered, true);
  assert.equal(recs.items.length, 3);
  assert.equal(recs.items[0].lesson.id, 'b1-passive-voice-blueprint');
  assert.equal(recs.items[0].matchKind, 'refresh');
});

test('computeCefrMatrixSummary covers all 6 CEFR levels with accurate ready & roadmap counts', () => {
  const initial = createInitialProgress('teens', '2026-11-24');
  const { nextProgress } = completeLessonInProgress(initial, {
    lesson: CURRICULUM_LESSONS[0],
    earnedXp: 30,
    firstAttemptCorrectCount: 4,
    totalCount: 4,
    todayIso: '2026-11-24',
  });

  const matrix = computeCefrMatrixSummary(
    nextProgress,
    CURRICULUM_LESSONS,
    CURRICULUM_ROADMAP
  );

  assert.deepEqual(
    matrix.map((m) => m.level),
    ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']
  );

  const a1 = matrix[0];
  assert.equal(a1.readyCompleted, 1);
  assert.ok(a1.readyTotal >= 4);
  assert.equal(a1.avgAccuracy, 100);
  assert.ok(a1.roadmapTotal > 0);
});

test('computeDailyGoalState handles date rollover and tracks daily checklist items', () => {
  const initial = createInitialProgress('kids', '2026-11-23');
  const { nextProgress } = completeLessonInProgress(initial, {
    lesson: CURRICULUM_LESSONS[0],
    earnedXp: 45,
    firstAttemptCorrectCount: 4,
    totalCount: 4,
    todayIso: '2026-11-23',
  });

  // Same day -> 45 + 20 bonus = 65 XP >= 60 goal
  const vocabSameDay = extractVocabularyDeck(nextProgress, VOCAB_DECK_CATALOG, '2026-11-23').stats;
  const sameDayGoal = computeDailyGoalState(nextProgress, vocabSameDay, '2026-11-23');
  assert.equal(sameDayGoal.goalMet, true);
  assert.equal(sameDayGoal.percent, 100);
  assert.equal(
    sameDayGoal.checklist.find((i) => i.id === 'complete-lesson')?.done,
    true
  );

  // Next day -> todayXp resets cleanly to 0 for 2026-11-24
  const vocabNextDay = extractVocabularyDeck(nextProgress, VOCAB_DECK_CATALOG, '2026-11-24').stats;
  const nextDayGoal = computeDailyGoalState(nextProgress, vocabNextDay, '2026-11-24');
  assert.equal(nextDayGoal.todayXp, 0);
  assert.equal(nextDayGoal.goalMet, false);
  assert.equal(nextDayGoal.remainingXp, 60);
});

test('computeWeeklyMomentum totals 7 rolling days and active counts accurately', () => {
  const initial = createInitialProgress('teens', '2026-11-24');
  const { nextProgress } = completeLessonInProgress(initial, {
    lesson: CURRICULUM_LESSONS[0],
    earnedXp: 45,
    firstAttemptCorrectCount: 4,
    totalCount: 4,
    todayIso: '2026-11-24',
  });

  const momentum = computeWeeklyMomentum(nextProgress, '2026-11-24');
  assert.equal(momentum.days.length, 7);
  assert.equal(momentum.days[6].isToday, true);
  assert.equal(momentum.totalXp, 65);
  assert.equal(momentum.totalLessons, 1);
  assert.equal(momentum.activeDays, 1);
  assert.equal(momentum.goalDaysMet, 1);
});

test('computeNextBadgeMilestone finds closest locked badge and quick checks link valid lessons', () => {
  const initial = createInitialProgress('adults', '2026-11-24');
  const milestone = computeNextBadgeMilestone(initial, BADGE_DEFINITIONS);
  assert.ok(milestone);
  assert.equal(milestone.percent, 0);

  const idx = getInitialQuickCheckIndex('2026-11-24');
  assert.ok(idx >= 0 && idx < DASHBOARD_QUICK_CHECKS.length);

  const lessonIds = new Set(CURRICULUM_LESSONS.map((l) => l.id));
  for (const qc of DASHBOARD_QUICK_CHECKS) {
    assert.ok(lessonIds.has(qc.lessonId), `Invalid lessonId on quick check ${qc.id}`);
    assert.ok(qc.options.includes(qc.correctAnswer));
  }
});

test('getDailyGrammarNugget provides CEFR-matched tips, valid lesson links, and daily rotation', () => {
  const lessonIds = new Set(CURRICULUM_LESSONS.map((l) => l.id));
  const levels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;

  for (const level of levels) {
    const levelNuggets = DAILY_GRAMMAR_NUGGETS.filter((n) => n.level === level);
    assert.ok(levelNuggets.length >= 4, `Expected >= 4 nuggets for ${level}`);
    for (const n of levelNuggets) {
      assert.ok(lessonIds.has(n.lessonId), `Invalid lessonId ${n.lessonId} on nugget ${n.id}`);
    }

    // Same day returns consistent nugget
    const first = getDailyGrammarNugget(level, '2026-11-24');
    const repeat = getDailyGrammarNugget(level, '2026-11-24');
    assert.equal(first.nugget.id, repeat.nugget.id);
    assert.equal(first.nugget.level, level);

    // Consecutive days yield distinct nuggets within that level
    const seenIds = new Set([
      getDailyGrammarNugget(level, '2026-11-24').nugget.id,
      getDailyGrammarNugget(level, '2026-11-25').nugget.id,
      getDailyGrammarNugget(level, '2026-11-26').nugget.id,
      getDailyGrammarNugget(level, '2026-11-27').nugget.id,
    ]);
    assert.equal(seenIds.size, 4, `Expected 4 distinct consecutive-day nuggets for ${level}`);
  }
});

test('computeProficiencyRecommendations and getRecommendedNextAction honor preferredCefrLevel floor for new learners', () => {
  const a2Learner = {
    ...createInitialProgress('teens', '2026-11-24'),
    onboardingConfirmed: true,
    preferredCefrLevel: 'A2' as const,
  };
  const a2Recs = computeProficiencyRecommendations(a2Learner, CURRICULUM_LESSONS);
  assert.equal(a2Recs.activeCefrLevel, 'A2');
  assert.equal(a2Recs.items[0].lesson.estimatedLevel, 'A2');
  const a2Action = getRecommendedNextAction(a2Learner, CURRICULUM_LESSONS);
  assert.equal(a2Action.lesson.estimatedLevel, 'A2');

  const b1Learner = {
    ...createInitialProgress('adults', '2026-11-24'),
    onboardingConfirmed: true,
    preferredCefrLevel: 'B1+' as const,
  };
  const b1Recs = computeProficiencyRecommendations(b1Learner, CURRICULUM_LESSONS);
  assert.equal(b1Recs.activeCefrLevel, 'B1');
  assert.equal(b1Recs.items[0].lesson.estimatedLevel, 'B1');
  const b1Action = getRecommendedNextAction(b1Learner, CURRICULUM_LESSONS);
  assert.equal(b1Action.lesson.estimatedLevel, 'B1');
});

