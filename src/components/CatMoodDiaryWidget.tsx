import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Cat,
  Check,
  Coffee,
  Compass,
  GraduationCap,
  Moon,
  Smile,
  Zap,
} from 'lucide-react';
import {
  buildCatMoodDiarySummary,
  formatDiaryDateShort,
  MOOD_META_MAP,
  PERSONALITY_STAGES,
} from '../engine/catMoodDiaryEngine';
import { CatMood, Lesson, UserProgress } from '../types/learning';

interface CatMoodDiaryWidgetProps {
  progress: UserProgress;
  lessons: Lesson[];
  todayIso: string;
  recommendedLesson: Lesson;
  onStartLesson: (lesson: Lesson) => void;
}

type DiaryViewTab = 'log' | 'personality';

function renderMoodIcon(mood: CatMood, className: string): React.ReactNode {
  switch (mood) {
    case 'happy':
      return <Smile className={className} />;
    case 'curious':
      return <Compass className={className} />;
    case 'teaching':
      return <GraduationCap className={className} />;
    case 'surprised':
      return <Zap className={className} />;
    case 'sleepy':
      return <Moon className={className} />;
    case 'bored':
      return <Coffee className={className} />;
    default:
      return <Cat className={className} />;
  }
}

export const CatMoodDiaryWidget: React.FC<CatMoodDiaryWidgetProps> = ({
  progress,
  lessons,
  todayIso,
  recommendedLesson,
  onStartLesson,
}) => {
  const [activeView, setActiveView] = useState<DiaryViewTab>('log');
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);
  const [showAllEntries, setShowAllEntries] = useState<boolean>(false);

  const summary = useMemo(
    () => buildCatMoodDiarySummary(progress, lessons, todayIso),
    [progress, lessons, todayIso]
  );

  const lessonById = useMemo(
    () => new Map(lessons.map((l) => [l.id, l])),
    [lessons]
  );

  const activeEntry = useMemo(() => {
    if (summary.entries.length === 0) return null;
    if (selectedEntryId) {
      const found = summary.entries.find((e) => e.id === selectedEntryId);
      if (found) return found;
    }
    return summary.latestEntry;
  }, [summary.entries, summary.latestEntry, selectedEntryId]);

  const visibleEntries = showAllEntries
    ? summary.entries.slice(0, 10)
    : summary.entries.slice(0, 4);

  const latestMoodMeta = summary.latestEntry
    ? MOOD_META_MAP[summary.latestEntry.mood]
    : MOOD_META_MAP.curious;

  return (
    <section
      aria-labelledby="cat-mood-diary-heading"
      data-testid="cat-mood-diary-widget"
      className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 sm:p-5 h-full flex flex-col gap-4"
    >
      {/* Header + Segmented Switcher */}
      <div className="space-y-1.5">
        <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 tabular-nums">
          <span>Cat Mood Diary</span>
          <span aria-hidden="true">·</span>
          <span>Stage {summary.currentStage.stage}/5</span>
          <span aria-hidden="true">·</span>
          <span className="text-slate-500 dark:text-[var(--text-muted)] font-medium">
            {summary.entries.length}{' '}
            {summary.entries.length === 1 ? 'entry' : 'entries'}
          </span>
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <h2
            id="cat-mood-diary-heading"
            data-testid="cat-personality-stage-title"
            className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-[var(--text-primary)]"
          >
            {summary.currentStage.title}
          </h2>

          <div
            role="group"
            aria-label="Cat mood diary view"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-[var(--surface-muted)] rounded-lg shrink-0"
          >
            <button
              type="button"
              data-testid="mood-diary-tab-log"
              aria-pressed={activeView === 'log'}
              onClick={() => setActiveView('log')}
              className={`min-h-[30px] px-2.5 py-1 text-xs font-semibold rounded-md whitespace-nowrap transition-colors ${
                activeView === 'log'
                  ? 'bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] shadow-sm'
                  : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
              }`}
            >
              Mood Log
            </button>
            <button
              type="button"
              data-testid="mood-diary-tab-personality"
              aria-pressed={activeView === 'personality'}
              onClick={() => setActiveView('personality')}
              className={`min-h-[30px] px-2.5 py-1 text-xs font-semibold rounded-md whitespace-nowrap transition-colors ${
                activeView === 'personality'
                  ? 'bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] shadow-sm'
                  : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
              }`}
            >
              Personality
            </button>
          </div>
        </div>
      </div>

      {/* Personality Evolution Summary Strip */}
      <div className="pt-3 border-t border-slate-100 dark:border-[var(--border-subtle)] space-y-2.5">
        <div className="flex items-start gap-3">
          <div
            className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${latestMoodMeta.surfaceClass}`}
            aria-hidden="true"
          >
            {renderMoodIcon(
              summary.latestEntry?.mood ?? 'curious',
              `w-4 h-4 ${latestMoodMeta.badgeTextClass}`
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs tabular-nums">
              <span className="font-semibold text-slate-900 dark:text-[var(--text-primary)]">
                {summary.latestEntry
                  ? `Latest mood: ${latestMoodMeta.label}`
                  : summary.currentStage.tagline}
              </span>
              <span className="text-slate-500 dark:text-[var(--text-muted)] whitespace-nowrap">
                {summary.nextStage
                  ? `${summary.completedLessonsCount}/${summary.nextStage.minLessons} to ${summary.nextStage.title}`
                  : 'Max stage reached'}
              </span>
            </div>

            <div className="h-1.5 bg-slate-100 dark:bg-[var(--surface-muted)] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#6ED3A7] transition-all duration-300"
                style={{ width: `${summary.stageProgressPercent}%` }}
              />
            </div>
          </div>
        </div>

        <p
          data-testid="cat-personality-summary"
          className="text-xs text-slate-600 dark:text-[var(--text-muted)] leading-relaxed"
        >
          {summary.personalitySummary}
        </p>
      </div>

      {activeView === 'log' ? (
        <div className="pt-3 border-t border-slate-100 dark:border-[var(--border-subtle)] space-y-3 flex-1 flex flex-col justify-between">
          {summary.entries.length === 0 ? (
            <>
              <div
                data-testid="cat-mood-diary-empty"
                className="rounded-xl bg-slate-50/80 dark:bg-[var(--surface-subtle)] border border-slate-200/70 p-4 space-y-3"
              >
                <div className="flex items-start gap-2.5">
                  <BookOpen className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-slate-900 dark:text-[var(--text-primary)]">
                      No daily moods logged yet
                    </p>
                    <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] leading-relaxed">
                      Each lesson you finish records your cat’s 3D stage mood and
                      grows its personality from Curious Kitten to Whiskered Mentor.
                    </p>
                  </div>
                </div>
                <div>
                  <button
                    type="button"
                    data-testid="cat-mood-diary-cta"
                    onClick={() => onStartLesson(recommendedLesson)}
                    className="min-h-[38px] px-3.5 py-2 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                  >
                    <span>Log First Mood</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-[var(--text-muted)]">
                <span>
                  Next stage: <strong className="font-semibold text-slate-700 dark:text-[var(--text-secondary)]">{summary.nextStage?.title ?? 'Max stage'}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setActiveView('personality')}
                  className="font-semibold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 hover:underline whitespace-nowrap"
                >
                  View 5 stages
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="divide-y divide-slate-100 dark:divide-[var(--border-subtle)]" role="list">
                {visibleEntries.map((entry) => {
                  const meta = MOOD_META_MAP[entry.mood];
                  const isSelected = activeEntry?.id === entry.id;
                  const dateLabel = formatDiaryDateShort(entry.dateIso, todayIso);

                  return (
                    <div key={entry.id} role="listitem" className="py-1 first:pt-0 last:pb-0">
                      <button
                        type="button"
                        data-testid={`mood-diary-entry-${entry.lessonId}`}
                        aria-pressed={isSelected}
                        onClick={() => setSelectedEntryId(entry.id)}
                        className={`w-full text-left rounded-xl px-2.5 py-2 flex items-center justify-between gap-2.5 transition-colors ${
                          isSelected
                            ? 'bg-emerald-50/60 dark:bg-emerald-950/40'
                            : 'hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${meta.surfaceClass}`}
                            aria-hidden="true"
                          >
                            {renderMoodIcon(
                              entry.mood,
                              `w-3.5 h-3.5 ${meta.badgeTextClass}`
                            )}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-900 dark:text-[var(--text-primary)] truncate">
                              {String(entry.lessonOrder).padStart(2, '0')}.{' '}
                              {entry.lessonTitle}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] flex items-center gap-1.5 tabular-nums truncate">
                              <span className={`font-semibold ${meta.badgeTextClass}`}>
                                {meta.label}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{entry.accuracy}% accuracy</span>
                            </p>
                          </div>
                        </div>

                        <span className="text-[11px] font-medium text-slate-500 dark:text-[var(--text-muted)] tabular-nums whitespace-nowrap shrink-0">
                          {dateLabel}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>

              {summary.entries.length > 4 && (
                <button
                  type="button"
                  onClick={() => setShowAllEntries((v) => !v)}
                  className="text-xs font-semibold text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] hover:underline"
                >
                  {showAllEntries
                    ? 'Show recent 4 entries'
                    : `Show earlier entries (${Math.min(10, summary.entries.length)} total)`}
                </button>
              )}

              {/* Selected Diary Entry Reflection + Replay Action */}
              {activeEntry && (
                <div
                  data-testid="cat-mood-diary-detail"
                  className="pt-3 border-t border-slate-100 dark:border-[var(--border-subtle)] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-semibold text-slate-900 dark:text-[var(--text-primary)]">
                      {activeEntry.note}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)]">
                      {MOOD_META_MAP[activeEntry.mood].energyDescription}
                    </p>
                  </div>
                  {lessonById.get(activeEntry.lessonId) && (
                    <button
                      type="button"
                      data-testid="cat-mood-diary-practice-entry"
                      onClick={() =>
                        onStartLesson(lessonById.get(activeEntry.lessonId)!)
                      }
                      className="min-h-[34px] px-3 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs font-semibold text-slate-800 dark:text-[var(--text-primary)] whitespace-nowrap shrink-0 transition-colors"
                    >
                      Practice
                    </button>
                  )}
                </div>
              )}

              {!summary.loggedToday && (
                <div className="pt-2 border-t border-slate-100 dark:border-[var(--border-subtle)] flex items-center justify-between gap-2.5">
                  <span className="text-[11px] text-slate-600 dark:text-[var(--text-muted)]">
                    No mood logged yet today — finish a quick lesson to update
                    today’s diary.
                  </span>
                  <button
                    type="button"
                    data-testid="cat-mood-diary-cta"
                    onClick={() => onStartLesson(recommendedLesson)}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                  >
                    <span>Log Today</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        <div
          data-testid="cat-mood-personality-view"
          className="pt-3 border-t border-slate-100 dark:border-[var(--border-subtle)] space-y-4"
        >
          {/* 5-Stage Personality Evolution Ladder */}
          <div className="space-y-2">
            <p className="text-[11px] font-semibold text-slate-500 dark:text-[var(--text-muted)]">
              Personality evolution milestones
            </p>
            <div className="divide-y divide-slate-100 dark:divide-[var(--border-subtle)]">
              {PERSONALITY_STAGES.map((stage) => {
                const isReached =
                  summary.completedLessonsCount >= stage.minLessons;
                const isCurrent = summary.currentStage.stage === stage.stage;

                return (
                  <div
                    key={stage.stage}
                    className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 tabular-nums ${
                          isCurrent
                            ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                            : isReached
                              ? 'bg-emerald-500 text-white'
                              : 'border border-slate-300 dark:border-[var(--border-strong)] text-slate-400 dark:text-[var(--text-subtle)]'
                        }`}
                        aria-hidden="true"
                      >
                        {isReached && !isCurrent ? (
                          <Check className="w-3 h-3" />
                        ) : (
                          stage.stage
                        )}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`text-xs font-semibold truncate ${
                            isCurrent
                              ? 'text-slate-900 dark:text-[var(--text-primary)]'
                              : isReached
                                ? 'text-slate-700 dark:text-[var(--text-secondary)]'
                                : 'text-slate-400 dark:text-[var(--text-subtle)]'
                          }`}
                        >
                          {stage.title}
                          {isCurrent ? ' (Current)' : ''}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] truncate">
                          {stage.tagline}
                        </p>
                      </div>
                    </div>

                    <span className="text-[11px] font-medium text-slate-500 dark:text-[var(--text-muted)] tabular-nums whitespace-nowrap shrink-0">
                      {stage.minLessons === 0
                        ? 'Start'
                        : `${stage.minLessons}+ lessons`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Mood Frequency Breakdown */}
          {summary.moodBreakdown.length > 0 && (
            <div className="pt-3 border-t border-slate-100 dark:border-[var(--border-subtle)] space-y-2">
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-[var(--text-muted)] tabular-nums">
                <span className="font-semibold">Recorded mood mix</span>
                <span>{summary.entries.length} total logs</span>
              </div>
              <div className="space-y-2">
                {summary.moodBreakdown.slice(0, 4).map((item) => (
                  <div key={item.mood} className="space-y-1">
                    <div className="flex items-center justify-between text-xs tabular-nums">
                      <span
                        className={`font-semibold inline-flex items-center gap-1.5 ${item.badgeTextClass}`}
                      >
                        {renderMoodIcon(item.mood, 'w-3.5 h-3.5')}
                        <span>{item.label}</span>
                      </span>
                      <span className="text-slate-500 dark:text-[var(--text-muted)]">
                        {item.count}× ({item.percent}%)
                      </span>
                    </div>
                    <div className="h-1.5 bg-slate-100 dark:bg-[var(--surface-muted)] rounded-full overflow-hidden">
                      <div
                        className={`h-full ${item.barClass} transition-all duration-300`}
                        style={{ width: `${item.percent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
