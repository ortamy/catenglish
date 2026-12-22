import React, { useEffect, useMemo, useRef } from 'react';
import * as d3 from 'd3';
import 'd3-transition';
import { pickLocalizedCopy } from '../../types/dictionary.ts';
import type { UiLocale } from '../../i18n/types.ts';
import type { VerbClusterSpec } from '../../types/semanticAtlas.ts';
import {
  ATLAS_AXIS_LABELS,
  ATLAS_AXIS_ORDER,
  ATLAS_DOMAIN_THEMES,
  ATLAS_UI_COPY,
  SERIES_STYLES,
  buildDomainSeriesColors,
} from './atlasTheme.ts';

interface ClusterRadarChartProps {
  cluster: VerbClusterSpec;
  selectedNodeId: string;
  locale: UiLocale;
  reducedMotion: boolean;
  onSelectNode: (nodeId: string) => void;
}

const CHART_WIDTH = 380;
const CHART_HEIGHT = 276;
const CENTER_X = CHART_WIDTH / 2;
const CENTER_Y = CHART_HEIGHT / 2 + 4;
const RADIUS = 88;
const RING_LEVELS = [0.25, 0.5, 0.75, 1];

export const ClusterRadarChart: React.FC<ClusterRadarChartProps> = ({
  cluster,
  selectedNodeId,
  locale,
  reducedMotion,
  onSelectNode,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const theme = ATLAS_DOMAIN_THEMES[cluster.domain];
  const seriesColors = useMemo(
    () => buildDomainSeriesColors(cluster.domain, cluster.nodes.length),
    [cluster.domain, cluster.nodes.length]
  );

  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl || cluster.nodes.length === 0) return;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    const angleSlice = (Math.PI * 2) / ATLAS_AXIS_ORDER.length;
    const rScale = d3.scaleLinear().domain([0, 1]).range([0, RADIUS]);

    const radialLine = d3
      .lineRadial<{ angle: number; value: number }>()
      .angle((d) => d.angle)
      .radius((d) => rScale(d.value))
      .curve(d3.curveLinearClosed);

    const g = svg
      .append('g')
      .attr('transform', `translate(${CENTER_X}, ${CENTER_Y})`);

    // Concentric pentagon grid rings
    RING_LEVELS.forEach((lvl) => {
      const ringData = ATLAS_AXIS_ORDER.map((_, i) => ({
        angle: i * angleSlice,
        value: lvl,
      }));
      g.append('path')
        .datum(ringData)
        .attr('d', radialLine)
        .attr('fill', lvl === 1 ? 'rgba(148,163,184,0.08)' : 'none')
        .attr('stroke', lvl === 1 ? '#94a3b8' : '#cbd5e1')
        .attr('stroke-opacity', lvl === 1 ? 0.65 : 0.45)
        .attr('stroke-width', lvl === 1 ? 1.2 : 0.9)
        .attr('stroke-dasharray', lvl === 0.5 || lvl === 0.75 ? '3,3' : 'none');

      g.append('text')
        .attr('x', 4)
        .attr('y', -rScale(lvl) + 10)
        .attr('font-size', '9px')
        .attr('font-weight', '600')
        .attr('fill', '#64748b')
        .text(`${Math.round(lvl * 100)}%`);
    });

    // Spokes and axis labels
    ATLAS_AXIS_ORDER.forEach((axisId, i) => {
      const angle = i * angleSlice;
      const xEnd = Math.sin(angle) * RADIUS;
      const yEnd = -Math.cos(angle) * RADIUS;

      g.append('line')
        .attr('x1', 0)
        .attr('y1', 0)
        .attr('x2', xEnd)
        .attr('y2', yEnd)
        .attr('stroke', '#cbd5e1')
        .attr('stroke-opacity', 0.6)
        .attr('stroke-width', 1);

      const labelDist = RADIUS + 18;
      const lx = Math.sin(angle) * labelDist;
      const ly = -Math.cos(angle) * labelDist;
      const textAnchor =
        Math.abs(lx) < 10 ? 'middle' : lx > 0 ? 'start' : 'end';
      const dyOffset =
        ly < -RADIUS + 12 ? '-0.1em' : ly > RADIUS - 12 ? '0.9em' : '0.35em';

      g.append('text')
        .attr('x', lx)
        .attr('y', ly)
        .attr('dy', dyOffset)
        .attr('text-anchor', textAnchor)
        .attr('font-size', '11px')
        .attr('font-weight', '600')
        .attr('fill', '#475569')
        .text(pickLocalizedCopy(ATLAS_AXIS_LABELS[axisId], locale));
    });

    // Plot inactive series first so the selected verb stays cleanly on top
    const orderedEntries = cluster.nodes
      .map((node, idx) => ({ node, idx }))
      .sort((a, b) => {
        const aSel = a.node.id === selectedNodeId ? 1 : 0;
        const bSel = b.node.id === selectedNodeId ? 1 : 0;
        return aSel - bSel;
      });

    orderedEntries.forEach(({ node, idx }) => {
      const isSelected = node.id === selectedNodeId;
      const color = seriesColors[idx] ?? theme.stroke;
      const style = SERIES_STYLES[idx % SERIES_STYLES.length];
      const dataPoints = ATLAS_AXIS_ORDER.map((axisId, i) => ({
        angle: i * angleSlice,
        value: Math.max(0, Math.min(1, node.axes[axisId])),
      }));
      const originPoints = ATLAS_AXIS_ORDER.map((_, i) => ({
        angle: i * angleSlice,
        value: 0,
      }));

      const polygon = g
        .append('path')
        .datum(reducedMotion ? dataPoints : originPoints)
        .attr('d', radialLine)
        .attr('fill', color)
        .attr('fill-opacity', isSelected ? style.opacityFill + 0.1 : 0.06)
        .attr('stroke', color)
        .attr('stroke-opacity', isSelected ? 1 : 0.55)
        .attr('stroke-width', isSelected ? style.strokeWidth + 0.4 : 1.35)
        .attr('stroke-dasharray', style.dash)
        .attr('stroke-linejoin', 'round')
        .style('cursor', 'pointer')
        .on('click', () => onSelectNode(node.id));

      if (!reducedMotion) {
        const target = polygon.datum(dataPoints);
        if (typeof target.transition === 'function') {
          target
            .transition()
            .duration(280)
            .ease(d3.easeCubicOut)
            .attr('d', radialLine);
        } else {
          target.attr('d', radialLine);
        }
      }

      // Vertex glyphs (circle / diamond / square) for non-hue distinction
      ATLAS_AXIS_ORDER.forEach((axisId, i) => {
        const angle = i * angleSlice;
        const r = rScale(Math.max(0, Math.min(1, node.axes[axisId])));
        const cx = Math.sin(angle) * r;
        const cy = -Math.cos(angle) * r;
        const sz = isSelected ? 4.4 : 2.8;

        if (style.marker === 'diamond') {
          g.append('path')
            .attr('d', `M ${cx} ${cy - sz} L ${cx + sz} ${cy} L ${cx} ${cy + sz} L ${cx - sz} ${cy} Z`)
            .attr('fill', color)
            .attr('stroke', '#ffffff')
            .attr('stroke-width', isSelected ? 1.5 : 1)
            .attr('opacity', isSelected ? 1 : 0.65)
            .style('cursor', 'pointer')
            .on('click', () => onSelectNode(node.id));
        } else if (style.marker === 'square') {
          g.append('rect')
            .attr('x', cx - sz * 0.85)
            .attr('y', cy - sz * 0.85)
            .attr('width', sz * 1.7)
            .attr('height', sz * 1.7)
            .attr('rx', 1)
            .attr('fill', color)
            .attr('stroke', '#ffffff')
            .attr('stroke-width', isSelected ? 1.5 : 1)
            .attr('opacity', isSelected ? 1 : 0.65)
            .style('cursor', 'pointer')
            .on('click', () => onSelectNode(node.id));
        } else {
          g.append('circle')
            .attr('cx', cx)
            .attr('cy', cy)
            .attr('r', sz)
            .attr('fill', color)
            .attr('stroke', '#ffffff')
            .attr('stroke-width', isSelected ? 1.5 : 1)
            .attr('opacity', isSelected ? 1 : 0.65)
            .style('cursor', 'pointer')
            .on('click', () => onSelectNode(node.id));
        }
      });
    });
  }, [cluster, locale, onSelectNode, reducedMotion, selectedNodeId, seriesColors, theme.stroke]);

  const activeNode =
    cluster.nodes.find((n) => n.id === selectedNodeId) ?? cluster.nodes[0];

  const ariaLabel = `${pickLocalizedCopy(ATLAS_UI_COPY.radarTitle, locale)}: ${cluster.nodes
    .map((n) => n.verb)
    .join(', ')}`;

  return (
    <section
      aria-label={ariaLabel}
      className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 flex flex-col gap-3 min-w-0"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">
          {pickLocalizedCopy(ATLAS_UI_COPY.radarTitle, locale)}
        </h3>
        <span className={`text-xs font-semibold tabular-nums shrink-0 ${theme.accentTextClass}`}>
          {activeNode?.verb}
        </span>
      </div>

      <div className="flex items-center justify-center w-full overflow-hidden">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          role="img"
          aria-label={ariaLabel}
          data-testid="semantic-atlas-radar-svg"
          className="w-full max-w-[380px] h-auto select-none"
        />
      </div>

      {/* Compact series legend (clickable) */}
      <div
        className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/80 dark:border-[var(--border-hairline)]"
        role="group"
        aria-label="Verb series"
      >
        {cluster.nodes.map((node, idx) => {
          const isSelected = node.id === selectedNodeId;
          const color = seriesColors[idx] ?? theme.stroke;
          const style = SERIES_STYLES[idx % SERIES_STYLES.length];
          return (
            <button
              key={node.id}
              type="button"
              onClick={() => onSelectNode(node.id)}
              aria-pressed={isSelected}
              className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-slate-400 ${
                isSelected
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                  : 'bg-white dark:bg-[var(--surface-subtle)] text-slate-700 dark:text-[var(--text-secondary)] border-slate-200 dark:border-[var(--border-hairline)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
              }`}
            >
              <svg width="16" height="10" viewBox="0 0 16 10" aria-hidden="true" className="shrink-0">
                <line
                  x1="0"
                  y1="5"
                  x2="16"
                  y2="5"
                  stroke={isSelected ? 'currentColor' : color}
                  strokeWidth={style.strokeWidth}
                  strokeDasharray={style.dash === 'none' ? undefined : style.dash}
                />
                {style.marker === 'diamond' ? (
                  <path d="M8 2 L11 5 L8 8 L5 5 Z" fill={isSelected ? 'currentColor' : color} />
                ) : style.marker === 'square' ? (
                  <rect x="5.5" y="2.5" width="5" height="5" fill={isSelected ? 'currentColor' : color} />
                ) : (
                  <circle cx="8" cy="5" r="2.6" fill={isSelected ? 'currentColor' : color} />
                )}
              </svg>
              <span>{node.verb}</span>
            </button>
          );
        })}
      </div>

      {/* Selected verb numeric readout */}
      {activeNode && (
        <dl className="grid grid-cols-5 gap-1.5 pt-1 text-center">
          {ATLAS_AXIS_ORDER.map((axisId) => (
            <div key={axisId} className="min-w-0">
              <dt className="text-[10px] font-medium text-slate-500 dark:text-[var(--text-muted)] truncate">
                {pickLocalizedCopy(ATLAS_AXIS_LABELS[axisId], locale)}
              </dt>
              <dd className="font-mono text-xs font-bold text-slate-900 dark:text-[var(--text-primary)] tabular-nums">
                {Math.round(activeNode.axes[axisId] * 100)}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
};
