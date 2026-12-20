import React, { useMemo } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Flame,
  HardDrive,
  Layers,
  Target,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BADGE_DEFINITIONS } from '../data/badges';
import {
  DASHBOARD_LESSON_STUBS,
  TOTAL_CURRICULUM_LESSONS_COUNT,
  TOTAL_CURRICULUM_ROADMAP_COUNT,
} from '../data/curriculumIndex';
import { VOCAB_CARD_SUMMARY_ENTRIES } from '../data/vocabCardIndex';
import { WORD_DETECTIVE_CASES } from '../data/wordDetectiveCases';
import {
  buildRollingWeek,
  computeLevelFromXp,
  computeMasteryByCategory,
  computeOverallAccuracy,
  getTodayIso,
} from '../engine/progressEngine';
import { computeGrammarRadarProfile } from '../engine/radarMetrics';
import { extractVocabularyDeck } from '../engine/vocabDeckEngine';
import { CefrLevel, Lesson, UserProgress } from '../types/learning';
import { CatBadgeEmblem } from './CatBadgeEmblem';
import { GrammarRadarChart } from './GrammarRadarChart';
import { WeeklyStreakChart } from './WeeklyStreakChart';

interface ProgressViewProps {
  progress: UserProgress;
  onPracticeLesson: (lesson: Lesson) => void;
  onResolveReviewItem: (reviewId: string) => void;
  onOpenVocabDeck: () => void;
}

interface ActivityChartDatum {
  dateIso: string;
  dayLabel: string;
  fullDate: string;
  xp: number;
  lessonsCompleted: number;
  metGoal: boolean;
}

interface ActivityTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: ActivityChartDatum }>;
  dailyGoalXp: number;
}

function formatDayLabel(dateIso: string): string {
  const dt = new Date(`${dateIso}T00:00:00Z`);
  return dt.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
}

function formatFullDate(dateIso: string): string {
  const dt = new Date(`${dateIso}T00:00:00Z`);
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

const ActivityTooltip: React.FC<ActivityTooltipProps> = ({
  active,
  payload,
  dailyGoalXp,
}) => {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  const remaining = Math.max(0, dailyGoalXp - item.xp);

  return (
    <div className="rounded-xl bg-slate-900 dark:bg-emerald-600 border border-slate-800 px-3 py-2 text-xs text-white shadow-lg space-y-0.5 tabular-nums">
      <p className="font-bold text-white">
        {item.dayLabel} · {item.fullDate}
      </p>
      <p className="text-[#6ED3A7] font-semibold">
        {item.xp} XP · {item.lessonsCompleted}{' '}
        {item.lessonsCompleted === 1 ? 'lesson' : 'lessons'}
      </p>
      <p className="text-[11px] text-slate-300">
        {item.metGoal
          ? `Daily goal met (≥ ${dailyGoalXp} XP)`
          : item.xp > 0
            ? `${remaining} XP shy of ${dailyGoalXp} XP goal`
            : `0 XP logged · Target ${dailyGoalXp} XP`}
      </p>
    </div>
  );
};

export const ProgressView: React.FC<ProgressViewProps> = ({
  progress,
  onPracticeLesson,
  onResolveReviewItem,
  onOpenVocabDeck,
}) => {
  const levelInfo = computeLevelFromXp(progress.xp);
  const accuracy = computeOverallAccuracy(progress);
  const mastery = computeMasteryByCategory(progress, DASHBOARD_LESSON_STUBS);
  const radarAxes = computeGrammarRadarProfile(progress, DASHBOARD_LESSON_STUBS);
  const todayIso = getTodayIso();
  const vocabStats = extractVocabularyDeck(progress, VOCAB_CARD_SUMMARY_ENTRIES, todayIso).stats;
  const completedLessons = Object.keys(progress.lessonRecords).length;

  const activityChartData: ActivityChartDatum[] = useMemo(() => {
    const byDate = new Map(progress.activityHistory.map((d) => [d.dateIso, d]));
    return buildRollingWeek(todayIso, 7).map((baseDay) => {
      const day = byDate.get(baseDay.dateIso) ?? baseDay;
      return {
        dateIso: day.dateIso,
        dayLabel: formatDayLabel(day.dateIso),
        fullDate: formatFullDate(day.dateIso),
        xp: day.xp,
        lessonsCompleted: day.lessonsCompleted,
        metGoal: day.xp >= progress.dailyGoalXp,
      };
    });
  }, [progress.activityHistory, progress.dailyGoalXp, todayIso]);

  const weeklyTotalXp = useMemo(
    () => activityChartData.reduce((sum, d) => sum + d.xp, 0),
    [activityChartData]
  );
  const goalDaysMet = useMemo(
    () => activityChartData.filter((d) => d.metGoal).length,
    [activityChartData]
  );
  const maxDayXp = Math.max(
    progress.dailyGoalXp,
    ...activityChartData.map((d) => d.xp)
  );
  const yAxisMax = Math.ceil((maxDayXp + 15) / 10) * 10;

  const levelCoverage = (['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as CefrLevel[]).map((lvl) => {
    const levelLessons = DASHBOARD_LESSON_STUBS.filter((l) => l.estimatedLevel === lvl);
    const done = levelLessons.filter((l) => Boolean(progress.lessonRecords[l.id])).length;
    return { level: lvl, done, total: levelLessons.length };
  });

  const mistakeTags = Object.entries(progress.mistakeCountsByTag).sort(
    (a, b) => b[1] - a[1]
  );

  return (
    <div className="space-y-6" data-testid="progress-view">
      {/* Top Overview Card: Rank, Streak, 1st-Try Accuracy, Lessons & Vocab Deck CTA */}
      <section className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              Gamification Rank {levelInfo.level} · {progress.track} audience track
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-[var(--text-primary)] mt-0.5">
              {levelInfo.title}
            </h1>
            <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] mt-1">
              Rank reflects study XP and consistency, separate from CEFR proficiency.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="text-left lg:text-right">
              <p className="text-xs font-medium text-slate-500 dark:text-[var(--text-muted)]">Total earned</p>
              <p className="font-display text-2xl font-bold text-slate-900 dark:text-[var(--text-primary)] tabular-nums">
                {progress.xp} XP
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenVocabDeck}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
            >
              <Layers className="w-4 h-4 text-[#6ED3A7] shrink-0" />
              <span>Deck ({vocabStats.dueCount})</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 pt-4 border-t border-slate-100 dark:border-[var(--border-subtle)] items-center">
          <div className="md:col-span-5">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[var(--text-muted)] mb-1.5 tabular-nums">
              <span className="font-medium text-slate-700 dark:text-[var(--text-secondary)]">
                Progress to Rank {levelInfo.level + 1}
              </span>
              <span>{Math.max(0, levelInfo.nextLevelXp - progress.xp)} XP left</span>
            </div>
            <div className="h-2.5 bg-slate-100 dark:bg-[var(--surface-muted)] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#6ED3A7] transition-all duration-300"
                style={{ width: `${levelInfo.progressPercent}%` }}
              />
            </div>
          </div>

          <div className="md:col-span-7 grid grid-cols-3 gap-4 md:pl-6 md:border-l md:border-slate-100">
            <div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-[var(--text-muted)]">
                <Flame className="w-3.5 h-3.5 text-emerald-600" />
                <span>Streak</span>
              </div>
              <p className="font-display text-xl font-bold text-slate-900 dark:text-[var(--text-primary)] tabular-nums mt-0.5">
                {progress.streakDays}d
              </p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-[var(--text-muted)]">
                <Target className="w-3.5 h-3.5 text-emerald-600" />
                <span>1st-Try Acc.</span>
              </div>
              <p className="font-display text-xl font-bold text-slate-900 dark:text-[var(--text-primary)] tabular-nums mt-0.5">
                {accuracy}%
              </p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-[var(--text-muted)]">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Lessons</span>
              </div>
              <p className="font-display text-xl font-bold text-slate-900 dark:text-[var(--text-primary)] tabular-nums mt-0.5">
                {completedLessons}/{TOTAL_CURRICULUM_LESSONS_COUNT}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-[var(--text-muted)] pt-2 border-t border-slate-100 dark:border-[var(--border-subtle)]">
          <HardDrive className="w-3.5 h-3.5 text-slate-400 dark:text-[var(--text-subtle)] shrink-0" />
          <span>Saved locally on this device (browser storage). No cloud account sync.</span>
        </div>
      </section>

      {/* Main Analytics Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column (7 cols): D3 Radar + Skill Mastery + Badges */}
        <div className="lg:col-span-7 space-y-5">
          <GrammarRadarChart
            axes={radarAxes}
            lessons={DASHBOARD_LESSON_STUBS}
            reducedMotion={progress.reducedMotion}
            onPracticeLesson={onPracticeLesson}
          />

          {/* Skill Mastery Breakdown */}
          <section className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-5 space-y-3.5">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-[var(--text-primary)]">
              Skill Mastery
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-3.5">
              {mastery.map((item) => (
                <div key={item.category}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-800 dark:text-[var(--text-primary)]">{item.label}</span>
                    <span className="text-slate-500 dark:text-[var(--text-muted)] tabular-nums">
                      {item.completed}/{item.total} · {item.percent}%
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 dark:bg-[var(--surface-muted)] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-slate-900 dark:bg-emerald-600 transition-all duration-300"
                      style={{ width: `${item.percent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Achievement Badges */}
          <section className="bg-white dark:bg-[var(--surface-card)] rounded-3xl border border-slate-200/70 shadow-xs p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-[var(--text-primary)]">
                Achievement Badges
              </h2>
              <span className="text-xs font-medium text-slate-600 dark:text-[var(--text-muted)] tabular-nums whitespace-nowrap">
                {progress.unlockedBadgeIds.length}/{BADGE_DEFINITIONS.length} unlocked
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {BADGE_DEFINITIONS.map((badge) => {
                const unlocked = progress.unlockedBadgeIds.includes(badge.id);
                return (
                  <div
                    key={badge.id}
                    className={`rounded-2xl border p-2.5 sm:p-3 flex items-center gap-2.5 ${
                      unlocked
                        ? 'bg-emerald-50/60 dark:bg-emerald-950/40 border-emerald-200/65'
                        : 'bg-slate-50/90 dark:bg-[var(--surface-subtle)] border-slate-200/60'
                    }`}
                  >
                    <CatBadgeEmblem
                      badgeId={badge.id}
                      unlocked={unlocked}
                      size="sm"
                      reducedMotion={progress.reducedMotion}
                      staticSceneMode={progress.staticSceneMode}
                    />
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)] leading-tight truncate">
                        {badge.title}
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)] leading-snug line-clamp-2">
                        {badge.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Column (5 cols): CEFR Coverage + 7-Day Activity + Review Queue */}
        <div className="lg:col-span-5 space-y-5">
          {/* Estimated CEFR Coverage vs Roadmap */}
          <section className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-[var(--text-primary)]">
                Curriculum Coverage
              </h2>
              <span className="text-xs text-slate-500 dark:text-[var(--text-muted)] tabular-nums">
                {TOTAL_CURRICULUM_ROADMAP_COUNT} roadmap · {progress.solvedDetectiveIds.length}/{WORD_DETECTIVE_CASES.length} cases
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2.5">
              {levelCoverage.map((cov) => (
                <div key={cov.level} className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] p-3">
                  <p className="text-xs font-semibold text-slate-500 dark:text-[var(--text-muted)]">Estimated {cov.level}</p>
                  <p className="font-display text-lg font-bold text-slate-900 dark:text-[var(--text-primary)] tabular-nums mt-0.5">
                    {cov.done} / {cov.total} ready
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* 5-Week Activity & Streak History (D3) */}
          <WeeklyStreakChart
            progress={progress}
            lessons={DASHBOARD_LESSON_STUBS}
            todayIso={todayIso}
            onPracticeLesson={onPracticeLesson}
          />

          {/* 7-Day Daily XP Activity Chart (Recharts) */}
          <section className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-[var(--text-primary)]">
                  Last 7 Days Activity
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] tabular-nums">
                  {weeklyTotalXp} XP earned · {goalDaysMet}/7 days met goal
                </p>
              </div>
              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                Goal: {progress.dailyGoalXp} XP/day
              </span>
            </div>

            <div
              data-testid="progress-activity-chart"
              className="h-52 w-full min-w-0"
              role="img"
              aria-label={`Daily XP bar chart for the last 7 days totaling ${weeklyTotalXp} XP`}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={activityChartData}
                  margin={{ top: 14, right: 8, left: -18, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis
                    dataKey="dayLabel"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#64748b', fontSize: 11, fontWeight: 600 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    width={42}
                    domain={[0, yAxisMax]}
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                  />
                  <Tooltip
                    cursor={{ fill: '#f8fafc' }}
                    content={<ActivityTooltip dailyGoalXp={progress.dailyGoalXp} />}
                  />
                  <ReferenceLine
                    y={progress.dailyGoalXp}
                    stroke="#10b981"
                    strokeDasharray="4 4"
                    strokeWidth={1.5}
                    label={{
                      value: 'Goal',
                      position: 'insideTopRight',
                      fill: '#059669',
                      fontSize: 10,
                      fontWeight: 700,
                    }}
                  />
                  <Bar
                    dataKey="xp"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={34}
                    isAnimationActive={!progress.reducedMotion}
                  >
                    {activityChartData.map((entry) => (
                      <Cell
                        key={entry.dateIso}
                        fill={
                          entry.metGoal
                            ? '#10b981'
                            : entry.xp > 0
                              ? '#6ED3A7'
                              : '#e2e8f0'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-[var(--border-subtle)] text-[11px] text-slate-500 dark:text-[var(--text-muted)]">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" aria-hidden="true" />
                  Goal met
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#6ED3A7]" aria-hidden="true" />
                  Active
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-slate-200 dark:bg-[var(--surface-hover)]" aria-hidden="true" />
                  0 XP
                </span>
              </div>
              <span className="tabular-nums font-medium text-slate-600 dark:text-[var(--text-muted)]">
                Hover bars for lessons &amp; XP
              </span>
            </div>
          </section>

          {/* Mistake Review Queue */}
          <section className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-[var(--text-primary)]">
                Review Queue
              </h2>
              <span className="text-xs font-medium text-slate-500 dark:text-[var(--text-muted)] tabular-nums">
                {progress.reviewQueue.length} due
              </span>
            </div>

            {progress.reviewQueue.length === 0 ? (
              <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] bg-slate-50 dark:bg-[var(--surface-subtle)] rounded-xl p-3 border border-slate-200 dark:border-[var(--border-hairline)]">
                No pending review mistakes right now. Missed items during exercises appear here automatically.
              </p>
            ) : (
              <div className="space-y-2">
                {progress.reviewQueue.map((item) => {
                  const targetLesson = DASHBOARD_LESSON_STUBS.find(
                    (l) => l.id === item.lessonId
                  );
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/60 dark:bg-amber-950/40 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-amber-900 dark:text-amber-300 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          {item.reviewTag} · missed {item.timesMissed}x
                        </p>
                        <p className="text-xs font-semibold text-slate-900 dark:text-[var(--text-primary)] mt-0.5 truncate">
                          {item.prompt}
                        </p>
                        <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)] mt-0.5 truncate">
                          Target: {item.correctAnswer}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {targetLesson && (
                          <button
                            type="button"
                            onClick={() => onPracticeLesson(targetLesson)}
                            className="min-h-[34px] px-3 rounded-lg bg-slate-900 dark:bg-emerald-600 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                          >
                            Practice
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onResolveReviewItem(item.id)}
                          className="min-h-[34px] px-2.5 rounded-lg border border-slate-300 dark:border-[var(--border-strong)] bg-white dark:bg-[var(--surface-card)] text-slate-700 dark:text-[var(--text-secondary)] text-xs font-semibold whitespace-nowrap shrink-0"
                        >
                          Clear
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {mistakeTags.length > 0 && (
              <div className="pt-2 border-t border-slate-100 dark:border-[var(--border-subtle)]">
                <p className="text-xs font-semibold text-slate-600 dark:text-[var(--text-muted)] mb-1.5">
                  Mistake Counts by Category
                </p>
                <div className="flex flex-wrap gap-2">
                  {mistakeTags.map(([tag, count]) => (
                    <span
                      key={tag}
                      className="text-xs font-medium text-slate-700 dark:text-[var(--text-secondary)] bg-slate-100 dark:bg-[var(--surface-muted)] px-2.5 py-1 rounded-lg tabular-nums"
                    >
                      {tag}: {count}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
