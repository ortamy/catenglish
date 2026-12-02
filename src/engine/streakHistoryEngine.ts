import { UserProgress } from '../types/learning';
import { getTodayIso, shiftIsoDate } from './progressEngine';

export interface StreakCalendarDay {
  dateIso: string;
  weekdayIndex: number; // 0 = Mon .. 6 = Sun
  weekIndex: number; // 0 .. weeksCount - 1
  dayLabel: string;
  shortDate: string;
  dayOfMonth: number;
  xp: number;
  lessonsCompleted: number;
  isActive: boolean;
  metGoal: boolean;
  inferredFromStreak: boolean;
  connectedPrev: boolean;
  connectedNext: boolean;
  isToday: boolean;
  isFuture: boolean;
  intensity: 0 | 1 | 2 | 3;
}

export interface WeeklyConsistencyBucket {
  weekIndex: number;
  weekStartIso: string;
  weekEndIso: string;
  weekLabel: string;
  rangeLabel: string;
  totalXp: number;
  activeDays: number;
  goalDaysMet: number;
  lessonsCompleted: number;
  isCurrentWeek: boolean;
}

export interface StreakHistorySummary {
  days: StreakCalendarDay[];
  weeks: WeeklyConsistencyBucket[];
  currentStreak: number;
  longestWindowStreak: number;
  activeDaysInWindow: number;
  totalElapsedDaysInWindow: number;
  goalDaysInWindow: number;
  consistencyPercent: number;
  currentWeekXp: number;
  currentWeekActiveDays: number;
  nextStreakTarget: number;
  daysToNextTarget: number;
  milestoneProgressPercent: number;
  studiedToday: boolean;
  encouragementHeadline: string;
  encouragementSubtext: string;
}

const STREAK_MILESTONES = [3, 7, 14, 30, 60];

export function getIsoWeekdayMondayFirst(dateIso: string): number {
  const [y, m, d] = dateIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  // JS getUTCDay(): 0=Sun..6=Sat -> Mon=0..Sun=6
  return (dt.getUTCDay() + 6) % 7;
}

function formatShortMonthDay(dateIso: string): string {
  const [y, m, d] = dateIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function formatWeekdayShort(dateIso: string): string {
  const [y, m, d] = dateIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    timeZone: 'UTC',
  });
}

export function computeNextStreakMilestone(currentStreak: number): {
  nextStreakTarget: number;
  daysToNextTarget: number;
  milestoneProgressPercent: number;
} {
  const safeStreak = Math.max(0, Math.floor(currentStreak));
  const nextTarget =
    STREAK_MILESTONES.find((m) => safeStreak < m) ??
    Math.ceil((safeStreak + 1) / 30) * 30;
  const progress = Math.min(
    100,
    Math.max(0, Math.round((safeStreak / Math.max(1, nextTarget)) * 100))
  );

  return {
    nextStreakTarget: nextTarget,
    daysToNextTarget: Math.max(1, nextTarget - safeStreak),
    milestoneProgressPercent: progress,
  };
}

export function buildStreakHistorySummary(
  progress: UserProgress,
  todayIso = getTodayIso(),
  weeksCount = 5
): StreakHistorySummary {
  const safeWeeks = Math.max(2, Math.min(8, Math.floor(weeksCount)));
  const dailyGoalXp = Math.max(10, progress.dailyGoalXp);

  // Align grid cleanly to Mon–Sun calendar weeks ending with the week containing todayIso
  const todayWeekday = getIsoWeekdayMondayFirst(todayIso);
  const currentWeekMondayIso = shiftIsoDate(todayIso, -todayWeekday);
  const gridStartIso = shiftIsoDate(currentWeekMondayIso, -(safeWeeks - 1) * 7);

  // Aggregate real recorded activity from activityHistory, lessonRecords, vocabSrs, and streak continuity
  const xpByDate = new Map<string, number>();
  const lessonsByDate = new Map<string, number>();
  const activeDates = new Set<string>();
  const inferredDates = new Set<string>();

  for (const entry of progress.activityHistory) {
    xpByDate.set(entry.dateIso, (xpByDate.get(entry.dateIso) ?? 0) + Math.max(0, entry.xp));
    lessonsByDate.set(
      entry.dateIso,
      (lessonsByDate.get(entry.dateIso) ?? 0) + Math.max(0, entry.lessonsCompleted)
    );
    if (entry.xp > 0 || entry.lessonsCompleted > 0) {
      activeDates.add(entry.dateIso);
    }
  }

  // Fallback for days where activityHistory rolled forward before 35-day retention
  const lessonDatesCount = new Map<string, number>();
  for (const rec of Object.values(progress.lessonRecords)) {
    if (rec.lastCompletedAt) {
      activeDates.add(rec.lastCompletedAt);
      lessonDatesCount.set(
        rec.lastCompletedAt,
        (lessonDatesCount.get(rec.lastCompletedAt) ?? 0) + 1
      );
    }
  }
  for (const [dateIso, count] of lessonDatesCount.entries()) {
    if ((lessonsByDate.get(dateIso) ?? 0) < count) {
      lessonsByDate.set(dateIso, count);
    }
  }

  for (const srs of Object.values(progress.vocabSrs)) {
    if (srs.lastReviewedAt) {
      activeDates.add(srs.lastReviewedAt);
    }
  }

  if (progress.streakDays > 0 && progress.lastActiveDateIso) {
    for (let i = 0; i < progress.streakDays; i++) {
      const dIso = shiftIsoDate(progress.lastActiveDateIso, -i);
      if (!activeDates.has(dIso)) {
        activeDates.add(dIso);
        inferredDates.add(dIso);
      }
    }
  }

  // Build 35 (or safeWeeks * 7) Mon-Sun day cells
  const totalCells = safeWeeks * 7;
  const rawDays: StreakCalendarDay[] = [];
  for (let idx = 0; idx < totalCells; idx++) {
    const dateIso = shiftIsoDate(gridStartIso, idx);
    const weekIndex = Math.floor(idx / 7);
    const weekdayIndex = idx % 7;
    const isFuture = dateIso > todayIso;
    const isToday = dateIso === todayIso;
    const xp = isFuture ? 0 : xpByDate.get(dateIso) ?? 0;
    const lessonsCompleted = isFuture ? 0 : lessonsByDate.get(dateIso) ?? 0;
    const isActive = !isFuture && activeDates.has(dateIso);
    const metGoal = !isFuture && xp >= dailyGoalXp;
    const inferredFromStreak = !isFuture && inferredDates.has(dateIso) && xp === 0;

    let intensity: 0 | 1 | 2 | 3 = 0;
    if (isActive) {
      if (xp >= dailyGoalXp * 1.5) {
        intensity = 3;
      } else if (metGoal) {
        intensity = 2;
      } else {
        intensity = 1;
      }
    }

    const dayOfMonth = Number(dateIso.slice(8, 10));

    rawDays.push({
      dateIso,
      weekdayIndex,
      weekIndex,
      dayLabel: formatWeekdayShort(dateIso),
      shortDate: formatShortMonthDay(dateIso),
      dayOfMonth,
      xp,
      lessonsCompleted,
      isActive,
      metGoal,
      inferredFromStreak,
      connectedPrev: false,
      connectedNext: false,
      isToday,
      isFuture,
      intensity,
    });
  }

  // Compute consecutive streak runs within the visible grid
  let longestRunInGrid = 0;
  let running = 0;
  for (let i = 0; i < rawDays.length; i++) {
    const day = rawDays[i];
    if (day.isActive) {
      running += 1;
      if (running > longestRunInGrid) longestRunInGrid = running;
      const prevSameWeek = i > 0 && rawDays[i - 1].weekIndex === day.weekIndex && rawDays[i - 1].isActive;
      const nextSameWeek =
        i < rawDays.length - 1 &&
        rawDays[i + 1].weekIndex === day.weekIndex &&
        rawDays[i + 1].isActive;
      day.connectedPrev = prevSameWeek;
      day.connectedNext = nextSameWeek;
    } else {
      running = 0;
    }
  }

  // Group into weekly buckets
  const weeks: WeeklyConsistencyBucket[] = [];
  for (let w = 0; w < safeWeeks; w++) {
    const slice = rawDays.slice(w * 7, (w + 1) * 7);
    const weekStartIso = slice[0].dateIso;
    const weekEndIso = slice[6].dateIso;
    const isCurrentWeek = w === safeWeeks - 1;
    const totalXp = slice.reduce((sum, d) => sum + d.xp, 0);
    const activeDays = slice.filter((d) => d.isActive).length;
    const goalDaysMet = slice.filter((d) => d.metGoal).length;
    const lessonsCompleted = slice.reduce((sum, d) => sum + d.lessonsCompleted, 0);

    weeks.push({
      weekIndex: w,
      weekStartIso,
      weekEndIso,
      weekLabel: isCurrentWeek ? 'This Wk' : formatShortMonthDay(weekStartIso),
      rangeLabel: `${formatShortMonthDay(weekStartIso)} – ${formatShortMonthDay(weekEndIso)}`,
      totalXp,
      activeDays,
      goalDaysMet,
      lessonsCompleted,
      isCurrentWeek,
    });
  }

  const elapsedDays = rawDays.filter((d) => !d.isFuture);
  const activeDaysInWindow = elapsedDays.filter((d) => d.isActive).length;
  const goalDaysInWindow = elapsedDays.filter((d) => d.metGoal).length;
  const totalElapsedDaysInWindow = elapsedDays.length;
  const consistencyPercent =
    totalElapsedDaysInWindow > 0
      ? Math.round((activeDaysInWindow / totalElapsedDaysInWindow) * 100)
      : 0;

  const todayEntry = rawDays.find((d) => d.isToday);
  const studiedToday = Boolean(todayEntry?.isActive);
  const yesterdayEntry = rawDays.find((d) => d.dateIso === shiftIsoDate(todayIso, -1));

  // If streak hasn't broken yet (studied today or yesterday), preserve current streak; otherwise 0
  const isStreakLive =
    progress.streakDays > 0 &&
    progress.lastActiveDateIso !== null &&
    (progress.lastActiveDateIso === todayIso ||
      progress.lastActiveDateIso === shiftIsoDate(todayIso, -1));
  const currentStreak = isStreakLive ? progress.streakDays : studiedToday ? 1 : 0;
  const longestWindowStreak = Math.max(longestRunInGrid, progress.streakDays);

  const { nextStreakTarget, daysToNextTarget, milestoneProgressPercent } =
    computeNextStreakMilestone(currentStreak);

  let encouragementHeadline = 'Start your 3-day streak today';
  let encouragementSubtext =
    'Complete one quick 3D lesson or flashcard session to light up today’s square.';

  if (currentStreak >= 7 && studiedToday) {
    encouragementHeadline = `${currentStreak}-day streak locked in`;
    encouragementSubtext = `${daysToNextTarget} more active ${daysToNextTarget === 1 ? 'day' : 'days'} to reach your ${nextStreakTarget}-day consistency milestone.`;
  } else if (studiedToday) {
    encouragementHeadline = `Today’s tile is active · ${currentStreak}d streak`;
    encouragementSubtext =
      currentStreak < 3
        ? `Come back tomorrow to build momentum toward your ${nextStreakTarget}-day badge.`
        : `Keep chaining daily sessions — ${daysToNextTarget} day${daysToNextTarget === 1 ? '' : 's'} to ${nextStreakTarget}d.`;
  } else if (yesterdayEntry?.isActive && currentStreak > 0) {
    encouragementHeadline = `Protect your ${currentStreak}-day streak today`;
    encouragementSubtext = `One quick session before midnight extends your chain to ${currentStreak + 1} days.`;
  } else if (activeDaysInWindow > 0) {
    encouragementHeadline = 'Restart a fresh study chain today';
    encouragementSubtext = `You logged ${activeDaysInWindow} active day${activeDaysInWindow === 1 ? '' : 's'} over the last ${safeWeeks} weeks — jump back in for +XP.`;
  }

  const currentWeek = weeks[weeks.length - 1];

  return {
    days: rawDays,
    weeks,
    currentStreak,
    longestWindowStreak,
    activeDaysInWindow,
    totalElapsedDaysInWindow,
    goalDaysInWindow,
    consistencyPercent,
    currentWeekXp: currentWeek?.totalXp ?? 0,
    currentWeekActiveDays: currentWeek?.activeDays ?? 0,
    nextStreakTarget,
    daysToNextTarget,
    milestoneProgressPercent,
    studiedToday,
    encouragementHeadline,
    encouragementSubtext,
  };
}
