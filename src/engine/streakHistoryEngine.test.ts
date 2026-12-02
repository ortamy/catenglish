import test from 'node:test';
import assert from 'node:assert/strict';
import { CURRICULUM_LESSONS } from '../data/curriculum';
import {
  buildStreakHistorySummary,
  computeNextStreakMilestone,
  getIsoWeekdayMondayFirst,
} from './streakHistoryEngine';
import { completeLessonInProgress, createInitialProgress, mergeActivityHistory } from './progressEngine';

test('getIsoWeekdayMondayFirst maps Mon=0 through Sun=6 accurately', () => {
  // 2026-11-23 is Monday, 2026-11-26 is Thursday, 2026-11-29 is Sunday
  assert.equal(getIsoWeekdayMondayFirst('2026-11-23'), 0);
  assert.equal(getIsoWeekdayMondayFirst('2026-11-26'), 3);
  assert.equal(getIsoWeekdayMondayFirst('2026-11-29'), 6);
});

test('buildStreakHistorySummary builds a 5-week Mon-Sun grid and onboarding nudge for new learners', () => {
  const initial = createInitialProgress('teens', '2026-11-26');
  const summary = buildStreakHistorySummary(initial, '2026-11-26', 5);

  assert.equal(summary.days.length, 35);
  assert.equal(summary.weeks.length, 5);
  assert.equal(summary.weeks[4].isCurrentWeek, true);
  assert.equal(summary.weeks[4].weekStartIso, '2026-11-23');
  assert.equal(summary.weeks[4].weekEndIso, '2026-11-29');

  // Mon-Thu elapsed (4 days in current week) + 4 prior full weeks (28 days) = 32 elapsed days, 3 future days
  assert.equal(summary.totalElapsedDaysInWindow, 32);
  assert.equal(summary.days.filter((d) => d.isFuture).length, 3);
  assert.equal(summary.activeDaysInWindow, 0);
  assert.equal(summary.consistencyPercent, 0);
  assert.equal(summary.currentStreak, 0);
  assert.equal(summary.nextStreakTarget, 3);
  assert.equal(summary.encouragementHeadline, 'Start your 3-day streak today');
});

test('buildStreakHistorySummary detects consecutive streak chains, goal-met days, and weekly totals', () => {
  let progress = createInitialProgress('adults', '2026-11-24');
  const lesson1 = CURRICULUM_LESSONS[0];
  const lesson2 = CURRICULUM_LESSONS[1];
  const lesson3 = CURRICULUM_LESSONS[2];

  // Study 3 consecutive days: Tue Nov 24, Wed Nov 25, Thu Nov 26
  progress = completeLessonInProgress(progress, {
    lesson: lesson1,
    earnedXp: 45,
    firstAttemptCorrectCount: 4,
    totalCount: 4,
    todayIso: '2026-11-24',
  }).nextProgress;

  progress = completeLessonInProgress(progress, {
    lesson: lesson2,
    earnedXp: 25,
    firstAttemptCorrectCount: 3,
    totalCount: 4,
    todayIso: '2026-11-25',
  }).nextProgress;

  progress = completeLessonInProgress(progress, {
    lesson: lesson3,
    earnedXp: 50,
    firstAttemptCorrectCount: 4,
    totalCount: 4,
    todayIso: '2026-11-26',
  }).nextProgress;

  const summary = buildStreakHistorySummary(progress, '2026-11-26', 5);
  assert.equal(summary.currentStreak, 3);
  assert.equal(summary.longestWindowStreak, 3);
  assert.equal(summary.activeDaysInWindow, 3);
  assert.equal(summary.goalDaysInWindow, 2); // Nov 24 (65 XP) & Nov 26 (70 XP) >= 60 XP
  assert.equal(summary.studiedToday, true);
  assert.equal(summary.nextStreakTarget, 7);
  assert.equal(summary.daysToNextTarget, 4);
  assert.equal(summary.currentWeekActiveDays, 3);
  assert.equal(summary.currentWeekXp, 65 + 35 + 70);

  const tue = summary.days.find((d) => d.dateIso === '2026-11-24')!;
  const wed = summary.days.find((d) => d.dateIso === '2026-11-25')!;
  const thu = summary.days.find((d) => d.dateIso === '2026-11-26')!;

  assert.equal(tue.connectedPrev, false);
  assert.equal(tue.connectedNext, true);
  assert.equal(wed.connectedPrev, true);
  assert.equal(wed.connectedNext, true);
  assert.equal(thu.connectedPrev, true);
  assert.equal(thu.connectedNext, false);
  assert.equal(thu.isToday, true);
});

test('buildStreakHistorySummary prompts user to protect live streak if yesterday was active but today is not yet logged', () => {
  let progress = createInitialProgress('teens', '2026-11-24');
  progress = completeLessonInProgress(progress, {
    lesson: CURRICULUM_LESSONS[0],
    earnedXp: 40,
    firstAttemptCorrectCount: 4,
    totalCount: 4,
    todayIso: '2026-11-24',
  }).nextProgress;
  progress = completeLessonInProgress(progress, {
    lesson: CURRICULUM_LESSONS[1],
    earnedXp: 40,
    firstAttemptCorrectCount: 4,
    totalCount: 4,
    todayIso: '2026-11-25',
  }).nextProgress;

  const summary = buildStreakHistorySummary(progress, '2026-11-26', 5);
  assert.equal(summary.currentStreak, 2);
  assert.equal(summary.studiedToday, false);
  assert.match(summary.encouragementHeadline, /Protect your 2-day streak today/);
});

test('mergeActivityHistory retains multi-week history up to 35 days across rollovers', () => {
  let history = mergeActivityHistory([], '2026-11-01', { xp: 40, lessonsCompleted: 1 });
  history = mergeActivityHistory(history, '2026-11-15', { xp: 60, lessonsCompleted: 1 });
  history = mergeActivityHistory(history, '2026-11-26', { xp: 75, lessonsCompleted: 2 });

  assert.ok(history.some((d) => d.dateIso === '2026-11-01' && d.xp === 40));
  assert.ok(history.some((d) => d.dateIso === '2026-11-15' && d.xp === 60));
  assert.ok(history.some((d) => d.dateIso === '2026-11-26' && d.xp === 75 && d.lessonsCompleted === 2));

  const milestone3 = computeNextStreakMilestone(3);
  assert.equal(milestone3.nextStreakTarget, 7);
  assert.equal(milestone3.milestoneProgressPercent, 43);

  const milestone7 = computeNextStreakMilestone(7);
  assert.equal(milestone7.nextStreakTarget, 14);
  assert.equal(milestone7.daysToNextTarget, 7);
  assert.equal(milestone7.milestoneProgressPercent, 50);
});
