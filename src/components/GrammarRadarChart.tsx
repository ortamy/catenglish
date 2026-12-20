import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import 'd3-transition';
import { ArrowRight } from 'lucide-react';
import { GrammarRadarAxis } from '../engine/radarMetrics';
import { Lesson } from '../types/learning';

interface GrammarRadarChartProps {
  axes: GrammarRadarAxis[];
  lessons: Lesson[];
  reducedMotion?: boolean;
  onPracticeLesson: (lesson: Lesson) => void;
}

const CHART_WIDTH = 440;
const CHART_HEIGHT = 286;
const CENTER_X = CHART_WIDTH / 2;
const CENTER_Y = CHART_HEIGHT / 2 + 2;
const RADIUS = 92;
const RING_LEVELS = [25, 50, 75, 100];

export const GrammarRadarChart: React.FC<GrammarRadarChartProps> = ({
  axes,
  lessons,
  reducedMotion = false,
  onPracticeLesson,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [selectedAxisId, setSelectedAxisId] = useState<GrammarRadarAxis['id']>(
    axes[0]?.id ?? 'sentence-order'
  );
  const [showTargetRing, setShowTargetRing] = useState(true);

  const selectedAxis = useMemo(
    () => axes.find((a) => a.id === selectedAxisId) ?? axes[0],
    [axes, selectedAxisId]
  );

  const nextLesson = useMemo(
    () =>
      selectedAxis?.nextLessonId
        ? lessons.find((l) => l.id === selectedAxis.nextLessonId) ?? null
        : null,
    [lessons, selectedAxis]
  );

  const hasAnyProgress = useMemo(
    () => axes.some((a) => a.score > 0 || a.completedLessons > 0),
    [axes]
  );

  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl || axes.length === 0) return;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    const angleSlice = (Math.PI * 2) / axes.length;
    const rScale = d3.scaleLinear().domain([0, 100]).range([0, RADIUS]);

    const radialLine = d3
      .lineRadial<{ angle: number; value: number }>()
      .angle((d) => d.angle)
      .radius((d) => rScale(d.value))
      .curve(d3.curveLinearClosed);

    const g = svg
      .append('g')
      .attr('transform', `translate(${CENTER_X}, ${CENTER_Y})`);

    // 1. Concentric hexagonal/polygonal grid rings (25%, 50%, 75%, 100%)
    RING_LEVELS.forEach((lvl) => {
      const ringData = axes.map((_, i) => ({ angle: i * angleSlice, value: lvl }));
      g.append('path')
        .datum(ringData)
        .attr('d', radialLine)
        .attr('fill', lvl === 100 ? '#f8fafc' : 'none')
        .attr('fill-opacity', lvl === 100 ? 0.65 : 0)
        .attr('stroke', lvl === 100 ? '#cbd5e1' : '#e2e8f0')
        .attr('stroke-width', lvl === 100 ? 1.25 : 1)
        .attr('stroke-dasharray', lvl === 50 || lvl === 75 ? '3,3' : 'none');

      g.append('text')
        .attr('x', 4)
        .attr('y', -rScale(lvl) + 10)
        .attr('font-size', '9px')
        .attr('font-weight', '600')
        .attr('fill', '#94a3b8')
        .text(`${lvl}%`);
    });

    // 2. Spokes and axis labels
    axes.forEach((axis, i) => {
      const angle = i * angleSlice;
      const xEnd = Math.sin(angle) * RADIUS;
      const yEnd = -Math.cos(angle) * RADIUS;
      const isSelected = axis.id === selectedAxisId;

      g.append('line')
        .attr('x1', 0)
        .attr('y1', 0)
        .attr('x2', xEnd)
        .attr('y2', yEnd)
        .attr('stroke', isSelected ? '#059669' : '#e2e8f0')
        .attr('stroke-width', isSelected ? 1.5 : 1);

      const labelDist = RADIUS + 20;
      const lx = Math.sin(angle) * labelDist;
      const ly = -Math.cos(angle) * labelDist;

      const textAnchor =
        Math.abs(lx) < 10 ? 'middle' : lx > 0 ? 'start' : 'end';
      const dyOffset = ly < -RADIUS + 12 ? '-0.15em' : ly > RADIUS - 12 ? '0.85em' : '0.32em';

      const labelBtn = g
        .append('g')
        .style('cursor', 'pointer')
        .on('click', () => setSelectedAxisId(axis.id));

      labelBtn
        .append('text')
        .attr('x', lx)
        .attr('y', ly)
        .attr('dy', dyOffset)
        .attr('text-anchor', textAnchor)
        .attr('font-size', '11px')
        .attr('font-weight', isSelected ? '700' : '600')
        .attr('fill', isSelected ? '#0f172a' : '#475569')
        .text(axis.shortLabel);
    });

    // 3. Optional 75% mastery benchmark contour
    if (showTargetRing) {
      const targetData = axes.map((_, i) => ({ angle: i * angleSlice, value: 75 }));
      g.append('path')
        .datum(targetData)
        .attr('d', radialLine)
        .attr('fill', 'none')
        .attr('stroke', '#0f172a')
        .attr('stroke-opacity', 0.28)
        .attr('stroke-width', 1.25)
        .attr('stroke-dasharray', '4,4');
    }

    // 4. User proficiency polygon (D3 path + smooth transition when motion enabled)
    const zeroData = axes.map((_, i) => ({ angle: i * angleSlice, value: 0 }));
    const scoreData = axes.map((a, i) => ({ angle: i * angleSlice, value: a.score }));

    const areaPath = g
      .append('path')
      .datum(reducedMotion ? scoreData : zeroData)
      .attr('d', radialLine)
      .attr('fill', '#6ED3A7')
      .attr('fill-opacity', 0.36)
      .attr('stroke', '#059669')
      .attr('stroke-width', 2.25)
      .attr('stroke-linejoin', 'round');

    if (!reducedMotion) {
      const targetPath = areaPath.datum(scoreData);
      if (typeof targetPath.transition === 'function') {
        targetPath
          .transition()
          .duration(420)
          .ease(d3.easeCubicOut)
          .attr('d', radialLine);
      } else {
        targetPath.attr('d', radialLine);
      }
    }

    // 5. Interactive data nodes along each axis
    axes.forEach((axis, i) => {
      const angle = i * angleSlice;
      const r = rScale(axis.score);
      const cx = Math.sin(angle) * r;
      const cy = -Math.cos(angle) * r;
      const isSelected = axis.id === selectedAxisId;

      g.append('circle')
        .attr('cx', cx)
        .attr('cy', cy)
        .attr('r', isSelected ? 6 : 4.5)
        .attr('fill', isSelected ? '#0f172a' : '#059669')
        .attr('stroke', '#ffffff')
        .attr('stroke-width', 2)
        .style('cursor', 'pointer')
        .on('click', () => setSelectedAxisId(axis.id));
    });
  }, [axes, reducedMotion, selectedAxisId, showTargetRing]);

  const ariaSummary = axes
    .map((a) => `${a.label}: ${a.score}%`)
    .join(', ');

  return (
    <section
      aria-label="Grammar proficiency radar chart"
      className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 sm:p-5 h-full flex flex-col justify-between gap-4"
    >
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-[var(--text-primary)]">
            Grammar Proficiency Radar
          </h2>

          <button
            type="button"
            onClick={() => setShowTargetRing((v) => !v)}
            aria-pressed={showTargetRing}
            className={`min-h-[34px] px-3 py-1 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              showTargetRing
                ? 'bg-slate-900 dark:bg-emerald-600 text-white border-slate-900 dark:border-emerald-500'
                : 'bg-white dark:bg-[var(--surface-card)] text-slate-700 dark:text-[var(--text-secondary)] border-slate-200 dark:border-[var(--border-hairline)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
            }`}
          >
            75% Target Ring
          </button>
        </div>

        <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] leading-relaxed">
          Select any axis to inspect accuracy, completed modules, and next practice.
        </p>
      </div>

      {/* D3 SVG Radar Container */}
      <div className="flex flex-col items-center justify-center py-1">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          role="img"
          aria-label={`Grammar proficiency radar chart showing ${ariaSummary}`}
          data-testid="grammar-radar-svg"
          className="w-full max-w-[440px] h-auto select-none"
        />
        {!hasAnyProgress && (
          <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] text-center mt-1 max-w-sm leading-relaxed">
            Complete any lesson to plot your live proficiency polygon inside the 75% guide.
          </p>
        )}
      </div>

      {/* Category Selector & Selected Axis Detail */}
      <div className="space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2" role="group" aria-label="Grammar categories">
          {axes.map((axis) => {
            const active = axis.id === selectedAxis?.id;
            return (
              <button
                key={axis.id}
                type="button"
                onClick={() => setSelectedAxisId(axis.id)}
                aria-pressed={active}
                className={`px-3 py-2.5 rounded-xl border text-left transition-colors ${
                  active
                    ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-500 text-slate-900 dark:text-[var(--text-primary)]'
                    : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                }`}
              >
                <span className="block text-[11px] font-semibold leading-snug">
                  {axis.shortLabel}
                </span>
                <span className="block font-display text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] tabular-nums mt-0.5">
                  {axis.score}%
                </span>
              </button>
            );
          })}
        </div>

        {selectedAxis && (
          <div className="rounded-xl bg-slate-50/80 dark:bg-[var(--surface-subtle)] border border-slate-200/80 dark:border-[var(--border-hairline)] p-3.5 space-y-2.5">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
                {selectedAxis.label}
              </h3>
              <span className="font-display text-sm font-bold text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0">
                {selectedAxis.score}%
              </span>
            </div>

            <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] leading-relaxed">
              {selectedAxis.description}
            </p>

            <div className="pt-2.5 border-t border-slate-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500 dark:text-[var(--text-muted)] tabular-nums">
                <span>
                  {selectedAxis.completedLessons}/{selectedAxis.totalLessons} modules
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Best acc:{' '}
                  {selectedAxis.averageAccuracy !== null
                    ? `${selectedAxis.averageAccuracy}%`
                    : '—'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{selectedAxis.pendingReviews} review due</span>
              </div>

              {nextLesson && (
                <button
                  type="button"
                  onClick={() => onPracticeLesson(nextLesson)}
                  className="sm:shrink-0 min-h-[38px] px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center justify-center sm:justify-between gap-2 transition-colors whitespace-nowrap"
                >
                  <span>Practice: {nextLesson.title}</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
