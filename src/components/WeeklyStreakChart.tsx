import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import 'd3-transition';
import { ArrowRight, Flame, TrendingUp } from 'lucide-react';
import {
  buildStreakHistorySummary,
  StreakCalendarDay,
  WeeklyConsistencyBucket,
} from '../engine/streakHistoryEngine';
import { Lesson, UserProgress } from '../types/learning';

interface WeeklyStreakChartProps {
  progress: UserProgress;
  lessons: Lesson[];
  todayIso: string;
  onPracticeLesson: (lesson: Lesson) => void;
}

type StreakViewMode = 'calendar' | 'weekly';

const SVG_WIDTH = 430;
const SVG_HEIGHT = 228;
const WEEKDAY_HEADERS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const WeeklyStreakChart: React.FC<WeeklyStreakChartProps> = ({
  progress,
  lessons,
  todayIso,
  onPracticeLesson,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [viewMode, setViewMode] = useState<StreakViewMode>('calendar');
  const [selectedDayIso, setSelectedDayIso] = useState<string>(todayIso);
  const [selectedWeekIdx, setSelectedWeekIdx] = useState<number>(4);

  const summary = useMemo(
    () => buildStreakHistorySummary(progress, todayIso, 5),
    [progress, todayIso]
  );

  const selectedDay: StreakCalendarDay = useMemo(() => {
    return (
      summary.days.find((d) => d.dateIso === selectedDayIso && !d.isFuture) ??
      summary.days.find((d) => d.isToday) ??
      summary.days[summary.days.length - 1]
    );
  }, [summary.days, selectedDayIso]);

  const selectedWeek: WeeklyConsistencyBucket = useMemo(() => {
    return (
      summary.weeks.find((w) => w.weekIndex === selectedWeekIdx) ??
      summary.weeks[summary.weeks.length - 1]
    );
  }, [summary.weeks, selectedWeekIdx]);

  const suggestedLesson = useMemo(() => {
    const due = lessons.find((l) => progress.lessonRecords[l.id]?.needsReview);
    if (due) return due;
    return lessons.find((l) => !progress.lessonRecords[l.id]) ?? lessons[0] ?? null;
  }, [lessons, progress.lessonRecords]);

  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    const reducedMotion = progress.reducedMotion;

    if (viewMode === 'calendar') {
      const margin = { top: 24, right: 10, bottom: 8, left: 60 };
      const innerW = SVG_WIDTH - margin.left - margin.right;
      const innerH = SVG_HEIGHT - margin.top - margin.bottom;

      const g = svg
        .append('g')
        .attr('transform', `translate(${margin.left}, ${margin.top})`);

      const xScale = d3
        .scaleBand<number>()
        .domain([0, 1, 2, 3, 4, 5, 6])
        .range([0, innerW])
        .paddingInner(0.18);

      const yScale = d3
        .scaleBand<number>()
        .domain(summary.weeks.map((w) => w.weekIndex))
        .range([0, innerH])
        .paddingInner(0.2);

      const cellW = xScale.bandwidth();
      const cellH = yScale.bandwidth();

      // Weekday column headers
      WEEKDAY_HEADERS.forEach((lbl, idx) => {
        const cx = (xScale(idx) ?? 0) + cellW / 2;
        g.append('text')
          .attr('x', cx)
          .attr('y', -9)
          .attr('text-anchor', 'middle')
          .attr('font-size', '10px')
          .attr('font-weight', '600')
          .attr('fill', '#64748b')
          .text(lbl);
      });

      // Week row labels
      summary.weeks.forEach((wk) => {
        const cy = (yScale(wk.weekIndex) ?? 0) + cellH / 2;
        g.append('text')
          .attr('x', -10)
          .attr('y', cy)
          .attr('dy', '0.35em')
          .attr('text-anchor', 'end')
          .attr('font-size', '10px')
          .attr('font-weight', wk.isCurrentWeek ? '700' : '500')
          .attr('fill', wk.isCurrentWeek ? '#0f172a' : '#64748b')
          .text(wk.weekLabel);
      });

      // Streak connector rails linking consecutive active days in the same row
      const connectors = g.append('g').attr('aria-hidden', 'true');
      summary.days.forEach((day) => {
        if (!day.connectedNext) return;
        const x1 = (xScale(day.weekdayIndex) ?? 0) + cellW - 2;
        const x2 = (xScale(day.weekdayIndex + 1) ?? 0) + 2;
        const y = (yScale(day.weekIndex) ?? 0) + cellH / 2 - 4;
        if (x2 > x1) {
          connectors
            .append('rect')
            .attr('x', x1)
            .attr('y', y)
            .attr('width', x2 - x1)
            .attr('height', 8)
            .attr('rx', 2)
            .attr('fill', '#6ED3A7')
            .attr('fill-opacity', 0.65);
        }
      });

      // Day tiles
      const tileGroups = g
        .selectAll<SVGGElement, StreakCalendarDay>('g.streak-day-cell')
        .data(summary.days, (d) => d.dateIso)
        .enter()
        .append('g')
        .attr('class', 'streak-day-cell')
        .attr(
          'transform',
          (d) =>
            `translate(${xScale(d.weekdayIndex) ?? 0}, ${yScale(d.weekIndex) ?? 0})`
        )
        .style('cursor', (d) => (d.isFuture ? 'default' : 'pointer'))
        .attr('tabindex', (d) => (d.isFuture ? -1 : 0))
        .attr('role', (d) => (d.isFuture ? null : 'button'))
        .attr('aria-label', (d) =>
          d.isFuture
            ? `${d.shortDate}, upcoming`
            : `${d.dayLabel} ${d.shortDate}: ${d.xp} XP, ${d.lessonsCompleted} lessons${d.metGoal ? ', daily goal met' : ''}`
        )
        .on('mouseenter', (_event, d) => {
          if (!d.isFuture) setSelectedDayIso(d.dateIso);
        })
        .on('click', (_event, d) => {
          if (!d.isFuture) setSelectedDayIso(d.dateIso);
        })
        .on('keydown', (event: KeyboardEvent, d) => {
          if (!d.isFuture && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault();
            setSelectedDayIso(d.dateIso);
          }
        });

      const rects = tileGroups
        .append('rect')
        .attr('width', cellW)
        .attr('height', cellH)
        .attr('rx', 7)
        .attr('fill', (d) => {
          if (d.isFuture) return '#f8fafc';
          if (d.intensity === 3) return '#059669';
          if (d.intensity === 2) return '#6ED3A7';
          if (d.intensity === 1) return '#d1fae5';
          return '#f1f5f9';
        })
        .attr('stroke', (d) => {
          if (d.dateIso === selectedDay.dateIso && !d.isFuture) return '#0f172a';
          if (d.isToday) return '#0f172a';
          if (d.isFuture) return '#e2e8f0';
          if (d.intensity >= 2) return '#10b981';
          if (d.intensity === 1) return '#6ED3A7';
          return '#e2e8f0';
        })
        .attr('stroke-width', (d) =>
          d.dateIso === selectedDay.dateIso || d.isToday ? 2 : 1
        )
        .attr('stroke-dasharray', (d) => (d.isFuture ? '2,2' : 'none'))
        .attr('opacity', (d) => (d.isFuture ? 0.65 : reducedMotion ? 1 : 0));

      if (!reducedMotion && typeof rects.transition === 'function') {
        rects
          .transition()
          .duration(220)
          .delay((d) => d.weekIndex * 30 + d.weekdayIndex * 10)
          .attr('opacity', (d) => (d.isFuture ? 0.65 : 1));
      } else {
        rects.attr('opacity', (d) => (d.isFuture ? 0.65 : 1));
      }

      // Day-of-month numeral inside tile for quick orientation + non-hue signal
      tileGroups
        .append('text')
        .attr('x', cellW / 2)
        .attr('y', cellH / 2 + 0.5)
        .attr('dy', '0.35em')
        .attr('text-anchor', 'middle')
        .attr('font-size', '10px')
        .attr('font-weight', (d) => (d.isToday || d.isActive ? '700' : '500'))
        .attr('fill', (d) => {
          if (d.isFuture) return '#94a3b8';
          if (d.intensity === 3) return '#ffffff';
          if (d.intensity >= 1) return '#064e3b';
          return '#64748b';
        })
        .style('pointer-events', 'none')
        .text((d) => String(d.dayOfMonth));

      // Small goal-met indicator dot in top-right corner of tile
      tileGroups
        .filter((d) => d.metGoal)
        .append('circle')
        .attr('cx', cellW - 6)
        .attr('cy', 6)
        .attr('r', 2.2)
        .attr('fill', (d) => (d.intensity === 3 ? '#d1fae5' : '#065f46'))
        .style('pointer-events', 'none');
    } else {
      // Weekly Consistency Combo Chart (D3 Bars for Weekly XP + Line for Active Days/Week)
      const margin = { top: 20, right: 34, bottom: 26, left: 42 };
      const innerW = SVG_WIDTH - margin.left - margin.right;
      const innerH = SVG_HEIGHT - margin.top - margin.bottom;

      const g = svg
        .append('g')
        .attr('transform', `translate(${margin.left}, ${margin.top})`);

      const maxXp = Math.max(
        progress.dailyGoalXp * 3,
        ...summary.weeks.map((w) => w.totalXp)
      );
      const yMax = Math.ceil((maxXp + 20) / 50) * 50;

      const xScale = d3
        .scaleBand<number>()
        .domain(summary.weeks.map((w) => w.weekIndex))
        .range([0, innerW])
        .padding(0.32);

      const yXpScale = d3.scaleLinear().domain([0, yMax]).range([innerH, 0]);
      const yDaysScale = d3.scaleLinear().domain([0, 7]).range([innerH, 0]);

      // Horizontal gridlines
      const ticks = yXpScale.ticks(4);
      ticks.forEach((t) => {
        g.append('line')
          .attr('x1', 0)
          .attr('x2', innerW)
          .attr('y1', yXpScale(t))
          .attr('y2', yXpScale(t))
          .attr('stroke', '#f1f5f9')
          .attr('stroke-width', 1);
      });

      // Left axis (XP)
      const yAxis = d3
        .axisLeft(yXpScale)
        .ticks(4)
        .tickSize(0)
        .tickPadding(6);
      const yAxisG = g.append('g').call(yAxis);
      yAxisG.select('.domain').remove();
      yAxisG
        .selectAll('text')
        .attr('font-size', '10px')
        .attr('fill', '#94a3b8');

      // Axis unit captions
      g.append('text')
        .attr('x', -6)
        .attr('y', -8)
        .attr('text-anchor', 'end')
        .attr('font-size', '9px')
        .attr('font-weight', '600')
        .attr('fill', '#94a3b8')
        .text('XP');

      g.append('text')
        .attr('x', innerW + 8)
        .attr('y', -8)
        .attr('text-anchor', 'start')
        .attr('font-size', '9px')
        .attr('font-weight', '600')
        .attr('fill', '#64748b')
        .text('Days');

      // Right axis labels (Active Days 0d / 7d)
      [0, 3, 7].forEach((dTick) => {
        g.append('text')
          .attr('x', innerW + 8)
          .attr('y', yDaysScale(dTick))
          .attr('dy', '0.35em')
          .attr('font-size', '9.5px')
          .attr('font-weight', '600')
          .attr('fill', '#64748b')
          .text(`${dTick}d`);
      });

      // Weekly XP Bars
      const barGroups = g
        .selectAll<SVGGElement, WeeklyConsistencyBucket>('g.week-bar')
        .data(summary.weeks, (w) => String(w.weekIndex))
        .enter()
        .append('g')
        .attr('class', 'week-bar')
        .style('cursor', 'pointer')
        .attr('tabindex', 0)
        .attr('role', 'button')
        .attr(
          'aria-label',
          (w) =>
            `Week ${w.rangeLabel}: ${w.totalXp} XP, ${w.activeDays} active days`
        )
        .on('mouseenter', (_event, w) => setSelectedWeekIdx(w.weekIndex))
        .on('click', (_event, w) => setSelectedWeekIdx(w.weekIndex))
        .on('keydown', (event: KeyboardEvent, w) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            setSelectedWeekIdx(w.weekIndex);
          }
        });

      const bars = barGroups
        .append('rect')
        .attr('x', (w) => xScale(w.weekIndex) ?? 0)
        .attr('width', xScale.bandwidth())
        .attr('rx', 6)
        .attr('y', (w) => (reducedMotion ? (w.totalXp === 0 ? innerH - 2 : yXpScale(w.totalXp)) : innerH))
        .attr('height', (w) =>
          reducedMotion ? (w.totalXp === 0 ? 2 : Math.max(4, innerH - yXpScale(w.totalXp))) : 0
        )
        .attr('fill', (w) => {
          if (w.totalXp === 0) return '#e2e8f0';
          return w.activeDays >= 4 ? '#10b981' : '#6ED3A7';
        })
        .attr('stroke', (w) =>
          w.weekIndex === selectedWeek.weekIndex ? '#0f172a' : 'none'
        )
        .attr('stroke-width', (w) =>
          w.weekIndex === selectedWeek.weekIndex ? 1.75 : 0
        );

      if (!reducedMotion && typeof bars.transition === 'function') {
        bars
          .transition()
          .duration(280)
          .ease(d3.easeCubicOut)
          .attr('y', (w) =>
            w.totalXp === 0 ? innerH - 2 : yXpScale(w.totalXp)
          )
          .attr('height', (w) =>
            w.totalXp === 0 ? 2 : Math.max(4, innerH - yXpScale(w.totalXp))
          );
      } else {
        bars
          .attr('y', (w) => (w.totalXp === 0 ? innerH - 2 : yXpScale(w.totalXp)))
          .attr('height', (w) =>
            w.totalXp === 0 ? 2 : Math.max(4, innerH - yXpScale(w.totalXp))
          );
      }

      // X-axis week labels
      barGroups
        .append('text')
        .attr('x', (w) => (xScale(w.weekIndex) ?? 0) + xScale.bandwidth() / 2)
        .attr('y', innerH + 16)
        .attr('text-anchor', 'middle')
        .attr('font-size', '10px')
        .attr('font-weight', (w) =>
          w.weekIndex === selectedWeek.weekIndex || w.isCurrentWeek ? '700' : '500'
        )
        .attr('fill', (w) =>
          w.weekIndex === selectedWeek.weekIndex ? '#0f172a' : '#64748b'
        )
        .text((w) => w.weekLabel);

      // Active days trend line overlay (0..7d)
      const lineGenerator = d3
        .line<WeeklyConsistencyBucket>()
        .x((w) => (xScale(w.weekIndex) ?? 0) + xScale.bandwidth() / 2)
        .y((w) => yDaysScale(w.activeDays))
        .curve(d3.curveMonotoneX);

      g.append('path')
        .datum(summary.weeks)
        .attr('fill', 'none')
        .attr('stroke', '#0f172a')
        .attr('stroke-width', 2)
        .attr('stroke-linecap', 'round')
        .attr('d', lineGenerator);

      g.selectAll('circle.week-active-node')
        .data(summary.weeks)
        .enter()
        .append('circle')
        .attr('class', 'week-active-node')
        .attr('cx', (w) => (xScale(w.weekIndex) ?? 0) + xScale.bandwidth() / 2)
        .attr('cy', (w) => yDaysScale(w.activeDays))
        .attr('r', (w) => (w.weekIndex === selectedWeek.weekIndex ? 5 : 3.8))
        .attr('fill', '#0f172a')
        .attr('stroke', '#ffffff')
        .attr('stroke-width', 1.75)
        .style('pointer-events', 'none');
    }
  }, [progress.reducedMotion, progress.dailyGoalXp, summary, viewMode, selectedDay.dateIso, selectedWeek.weekIndex]);

  return (
    <section
      aria-label="Weekly activity and streak history"
      data-testid="weekly-streak-chart-section"
      className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-5 space-y-4"
    >
      {/* Header + Segmented View Mode Switcher */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-[var(--text-primary)]">
            Weekly Activity &amp; Streak History
          </h2>
          <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] mt-0.5 tabular-nums flex flex-wrap items-center gap-x-1.5">
            <span>5-week consistency</span>
            <span aria-hidden="true">·</span>
            <span>
              {summary.activeDaysInWindow}/{summary.totalElapsedDaysInWindow} active days (
              {summary.consistencyPercent}%)
            </span>
          </p>
        </div>

        <div
          role="group"
          aria-label="Streak chart view mode"
          className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-[var(--surface-muted)] rounded-lg shrink-0"
        >
          <button
            type="button"
            data-testid="streak-mode-calendar"
            aria-pressed={viewMode === 'calendar'}
            onClick={() => setViewMode('calendar')}
            className={`min-h-[30px] px-2.5 py-1 text-xs font-semibold rounded-md whitespace-nowrap transition-colors ${
              viewMode === 'calendar'
                ? 'bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] shadow-sm'
                : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
            }`}
          >
            Streak Calendar
          </button>
          <button
            type="button"
            data-testid="streak-mode-weekly"
            aria-pressed={viewMode === 'weekly'}
            onClick={() => setViewMode('weekly')}
            className={`min-h-[30px] px-2.5 py-1 text-xs font-semibold rounded-md whitespace-nowrap transition-colors ${
              viewMode === 'weekly'
                ? 'bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] shadow-sm'
                : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
            }`}
          >
            Weekly Trend
          </button>
        </div>
      </div>

      {/* Key Streak & Consistency Strip (clean unboxed columns) */}
      <div className="grid grid-cols-3 gap-3 py-3 border-y border-slate-100 dark:border-[var(--border-subtle)] tabular-nums">
        <div>
          <p className="text-[11px] font-medium text-slate-500 dark:text-[var(--text-muted)] flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>Current</span>
          </p>
          <p
            data-testid="streak-current-value"
            className="font-display text-lg font-bold text-slate-900 dark:text-[var(--text-primary)] mt-0.5"
          >
            {summary.currentStreak}d
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-slate-500 dark:text-[var(--text-muted)] flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>Best Streak</span>
          </p>
          <p className="font-display text-lg font-bold text-slate-900 dark:text-[var(--text-primary)] mt-0.5">
            {summary.longestWindowStreak}d
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-slate-500 dark:text-[var(--text-muted)]">Goal Days</p>
          <p className="font-display text-lg font-bold text-slate-900 dark:text-[var(--text-primary)] mt-0.5">
            {summary.goalDaysInWindow}/{summary.totalElapsedDaysInWindow}
          </p>
        </div>
      </div>

      {/* D3 SVG Visualization Canvas */}
      <div className="space-y-2">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
          role="img"
          aria-label={
            viewMode === 'calendar'
              ? `5-week Mon to Sun streak calendar showing ${summary.activeDaysInWindow} active days and a ${summary.currentStreak}-day streak`
              : `5-week consistency trend showing ${summary.currentWeekXp} XP and ${summary.currentWeekActiveDays} active days this week`
          }
          data-testid="weekly-streak-svg"
          className="w-full h-auto select-none"
        />

        {/* Selected Day or Week Inspector + Legend */}
        <div
          data-testid="streak-selected-detail"
          className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-[var(--border-subtle)] text-xs tabular-nums"
        >
          {viewMode === 'calendar' ? (
            <>
              <span className="font-semibold text-slate-800 dark:text-[var(--text-primary)]">
                {selectedDay.dayLabel}, {selectedDay.shortDate}
                {selectedDay.isToday ? ' (Today)' : ''}
              </span>
              <span className="text-slate-600 dark:text-[var(--text-muted)]">
                {selectedDay.inferredFromStreak
                  ? 'Active streak day logged'
                  : `${selectedDay.xp} XP · ${selectedDay.lessonsCompleted} ${
                      selectedDay.lessonsCompleted === 1 ? 'lesson' : 'lessons'
                    }${selectedDay.metGoal ? ' · Goal met' : ''}`}
              </span>
            </>
          ) : (
            <>
              <span className="font-semibold text-slate-800 dark:text-[var(--text-primary)]">
                {selectedWeek.rangeLabel}
                {selectedWeek.isCurrentWeek ? ' (This week)' : ''}
              </span>
              <span className="text-slate-600 dark:text-[var(--text-muted)]">
                {selectedWeek.totalXp} XP · {selectedWeek.activeDays}/7 active ·{' '}
                {selectedWeek.lessonsCompleted}{' '}
                {selectedWeek.lessonsCompleted === 1 ? 'lesson' : 'lessons'}
              </span>
            </>
          )}
        </div>

        {/* Visual Intensity / Dual-Axis Key */}
        {viewMode === 'calendar' ? (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-[var(--text-muted)]">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-slate-100 dark:bg-[var(--surface-muted)] border border-slate-200 dark:border-[var(--border-hairline)]" aria-hidden="true" />
                Rest
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-100 dark:bg-emerald-900/50 border border-[#6ED3A7]" aria-hidden="true" />
                Active
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#6ED3A7] border border-emerald-500" aria-hidden="true" />
                Goal met
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600" aria-hidden="true" />
                1.5×+
              </span>
            </div>
            <span>Chain links show unbroken streaks</span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-[var(--text-muted)]">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#6ED3A7]" aria-hidden="true" />
                Weekly XP bars
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-slate-900 dark:bg-emerald-600 rounded-full" aria-hidden="true" />
                Active days (0d–7d)
              </span>
            </div>
            <span>Click or hover any week</span>
          </div>
        )}
      </div>

      {/* Consistency Motivation & Next Streak Milestone Bar */}
      <div className="pt-3 border-t border-slate-100 dark:border-[var(--border-subtle)] space-y-2.5">
        <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
          <span className="font-semibold text-slate-900 dark:text-[var(--text-primary)]">
            {summary.encouragementHeadline}
          </span>
          <span className="text-slate-500 dark:text-[var(--text-muted)] whitespace-nowrap">
            Next target: {summary.nextStreakTarget}d
          </span>
        </div>

        <div className="h-2 bg-slate-100 dark:bg-[var(--surface-muted)] rounded-full overflow-hidden">
          <div
            className="h-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${summary.milestoneProgressPercent}%` }}
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)] leading-snug flex-1">
            {summary.encouragementSubtext}
          </p>
          {!summary.studiedToday && suggestedLesson && (
            <button
              type="button"
              data-testid="streak-start-today-cta"
              onClick={() => onPracticeLesson(suggestedLesson)}
              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <span>Practice Today</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
