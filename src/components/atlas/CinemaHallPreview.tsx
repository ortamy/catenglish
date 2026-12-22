import React from 'react';
import type { UiLocale } from '../../i18n/types.ts';
import { pickLocalizedCopy } from '../../types/dictionary.ts';
import type {
  ScenePresetBeatV1,
  VerbClusterDomain,
} from '../../types/semanticAtlas.ts';
import {
  ATLAS_DOMAIN_LABELS,
  ATLAS_DOMAIN_THEMES,
  ATLAS_PHASE_LABELS,
  ATLAS_UI_COPY,
} from './atlasTheme.ts';

interface CinemaHallPreviewProps {
  domain: VerbClusterDomain;
  beat: ScenePresetBeatV1;
  locale: UiLocale;
  reducedMotion: boolean;
}

const SVG_W = 420;
const SVG_H = 228;
const SCREEN_AREA_W = 356;

export const CinemaHallPreview: React.FC<CinemaHallPreviewProps> = ({
  domain,
  beat,
  locale,
  reducedMotion,
}) => {
  const rawUid = React.useId();
  const svgUid = rawUid.replace(/[^a-zA-Z0-9_-]/g, '');
  const screenGlowId = `atlas-screen-glow-${domain}-${svgUid}`;
  const beamId = `atlas-beam-${domain}-${svgUid}`;
  const screenClipId = `atlas-screen-clip-${svgUid}`;
  const theme = ATLAS_DOMAIN_THEMES[domain];
  const d = beat.directive;
  const aspectNumeric = d.optics.aspectRatio === '2.39:1' ? 2.39 : 2.35;
  const screenH = Math.round(SCREEN_AREA_W / aspectNumeric);
  const screenX = (SVG_W - SCREEN_AREA_W) / 2;
  const screenY = Math.round((SVG_H - screenH) / 2) - 8;

  // Mask tightening narrows visible left/right and subtle top/bottom aperture
  const maskSideW = Math.round(d.hallLighting.maskTighten * 46);
  const maskTopH = Math.round(d.hallLighting.maskTighten * 10);

  // Room dimming deepens the screening room background smoothly
  const roomDarkOpacity = Number((0.78 + d.hallLighting.roomDimFactor * 0.2).toFixed(3));
  const peripheryOpacity = Number((0.18 + (1 - d.camera.rackFocus) * 0.28).toFixed(3));

  const targetCx = screenX + SCREEN_AREA_W * 0.62;
  const targetCy = screenY + screenH * 0.44;
  const originCx = screenX + SCREEN_AREA_W * 0.24;
  const originCy = screenY + screenH * 0.72;

  const focusScale = 1 - d.camera.rackFocus * 0.42;
  const reticleR = Math.round(14 + focusScale * 18);
  const holdRatio = Math.max(0.12, Math.min(1, beat.durationSec / 8));
  const holdBarW = Math.round((SCREEN_AREA_W - 44) * holdRatio);

  const transitionClass = reducedMotion ? '' : 'transition-all duration-200';
  const beamPulseClass =
    !reducedMotion && d.cognitiveMarker.markerKind === 'glint'
      ? 'motion-safe:animate-pulse'
      : '';

  return (
    <section
      aria-label={pickLocalizedCopy(ATLAS_UI_COPY.previewTitle, locale)}
      className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 flex flex-col gap-3 min-w-0"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">
          {pickLocalizedCopy(ATLAS_UI_COPY.previewTitle, locale)}
        </h3>
        <span className={`text-xs font-semibold shrink-0 whitespace-nowrap ${theme.accentTextClass}`}>
          {pickLocalizedCopy(ATLAS_DOMAIN_LABELS[domain], locale)}
        </span>
      </div>

      {/* Pure 2D SVG Screening Room — zero WebGL contexts */}
      <div className="rounded-xl overflow-hidden bg-slate-950 border border-slate-800 w-full">
        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          role="img"
          aria-label={`${beat.verb} cinema preview ${d.optics.aspectRatio}`}
          data-testid="semantic-atlas-cinema-svg"
          className="w-full h-auto block select-none"
        >
          <defs>
            <radialGradient id={screenGlowId} cx="62%" cy="44%" r="68%">
              <stop offset="0%" stopColor={theme.hallPalette.reelHex} stopOpacity="0.32" />
              <stop offset="55%" stopColor={theme.hallPalette.screenTop} stopOpacity="0.9" />
              <stop offset="100%" stopColor={theme.hallPalette.screenBottom} stopOpacity="0.98" />
            </radialGradient>
            <linearGradient id={beamId} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={theme.hallPalette.accentHex} stopOpacity="0.1" />
              <stop offset="100%" stopColor={theme.hallPalette.reelHex} stopOpacity="0.45" />
            </linearGradient>
            <clipPath id={screenClipId}>
              <rect x={screenX} y={screenY} width={SCREEN_AREA_W} height={screenH} rx="3" />
            </clipPath>
          </defs>

          {/* Theater hall walls */}
          <rect
            x="0"
            y="0"
            width={SVG_W}
            height={SVG_H}
            fill="#020617"
            fillOpacity={roomDarkOpacity}
          />
          {/* Subtle acoustic wall lines */}
          <line x1="0" y1="24" x2={screenX} y2={screenY} stroke="#1e293b" strokeWidth="1" />
          <line x1={SVG_W} y1="24" x2={screenX + SCREEN_AREA_W} y2={screenY} stroke="#1e293b" strokeWidth="1" />
          <line x1="0" y1={SVG_H - 18} x2={screenX} y2={screenY + screenH} stroke="#1e293b" strokeWidth="1" />
          <line x1={SVG_W} y1={SVG_H - 18} x2={screenX + SCREEN_AREA_W} y2={screenY + screenH} stroke="#1e293b" strokeWidth="1" />

          {/* Projector screen surface (2.35:1 or 2.39:1) */}
          <rect
            x={screenX}
            y={screenY}
            width={SCREEN_AREA_W}
            height={screenH}
            rx="3"
            fill={`url(#${screenGlowId})`}
            stroke="#334155"
            strokeWidth="1.2"
          />

          <g clipPath={`url(#${screenClipId})`}>
            {/* Peripheral soft zone */}
            <rect
              x={screenX}
              y={screenY}
              width={SCREEN_AREA_W}
              height={screenH}
              fill="none"
              stroke="#94a3b8"
              strokeOpacity={peripheryOpacity}
              strokeWidth="24"
            />
            {/* Peripheral label */}
            <text
              x={screenX + maskSideW + 8}
              y={screenY + maskTopH + 14}
              fontSize="8.5"
              fontWeight="600"
              fill="#cbd5e1"
              fillOpacity={Math.max(0.35, 1 - d.hallLighting.maskTighten * 0.5)}
            >
              {pickLocalizedCopy(ATLAS_UI_COPY.peripheryLabel, locale)}
            </text>

            {/* Domain-coded spatial cue (shape + color, never color alone) */}
            {domain === 'visual' && (
              <>
                <polygon
                  points={`${originCx - 6},${originCy + 6} ${targetCx - reticleR * 0.7},${targetCy - reticleR * 0.6} ${targetCx + reticleR * 0.65},${targetCy + reticleR * 0.7}`}
                  fill={`url(#${beamId})`}
                  opacity={Math.min(1, 0.35 + d.hallLighting.beamIntensity * 0.4)}
                  className={transitionClass}
                />
                <line
                  x1={originCx}
                  y1={originCy}
                  x2={targetCx}
                  y2={targetCy}
                  stroke={theme.stroke}
                  strokeWidth="2"
                  strokeDasharray="4,3"
                />
              </>
            )}

            {domain === 'auditory' && (
              <>
                {[0.38, 0.68, 1.0].map((factor) => (
                  <path
                    key={factor}
                    d={`M ${targetCx - 28 * factor} ${targetCy - 22 * factor} Q ${targetCx - 46 * factor} ${targetCy} ${targetCx - 28 * factor} ${targetCy + 22 * factor}`}
                    fill="none"
                    stroke={theme.stroke}
                    strokeWidth="2"
                    strokeOpacity={Math.min(0.95, 0.35 + d.camera.rackFocus * 0.55)}
                  />
                ))}
                <line
                  x1={originCx}
                  y1={originCy}
                  x2={targetCx}
                  y2={targetCy}
                  stroke={theme.stroke}
                  strokeWidth="1.75"
                  strokeDasharray="3,4"
                />
              </>
            )}

            {domain === 'locomotion' && (
              <>
                <path
                  d={`M ${originCx} ${originCy} Q ${(originCx + targetCx) / 2} ${originCy - 36 + d.hallLighting.maskTighten * 24} ${targetCx} ${targetCy}`}
                  fill="none"
                  stroke={theme.stroke}
                  strokeWidth="2.4"
                  strokeDasharray={d.cognitiveMarker.phase === 'directed' ? '6,4' : 'none'}
                />
                {[0.25, 0.5, 0.75].map((t) => {
                  const px = originCx + (targetCx - originCx) * t;
                  const py = originCy + (targetCy - originCy) * t - Math.sin(Math.PI * t) * 14;
                  return (
                    <circle
                      key={t}
                      cx={px}
                      cy={py}
                      r="3.2"
                      fill={theme.fillSoft}
                      stroke={theme.stroke}
                      strokeWidth="1.5"
                    />
                  );
                })}
              </>
            )}

            {/* Subject origin point (cat POV / agent) */}
            <circle cx={originCx} cy={originCy} r="5.5" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.5" />

            {/* Cognitive marker at target point */}
            {d.cognitiveMarker.markerKind === 'glint' && (
              <g className={beamPulseClass}>
                <circle
                  cx={targetCx}
                  cy={targetCy}
                  r={reticleR * 0.55}
                  fill={theme.stroke}
                  fillOpacity="0.22"
                />
                <path
                  d={`M ${targetCx} ${targetCy - 10} L ${targetCx + 3} ${targetCy - 3} L ${targetCx + 10} ${targetCy} L ${targetCx + 3} ${targetCy + 3} L ${targetCx} ${targetCy + 10} L ${targetCx - 3} ${targetCy + 3} L ${targetCx - 10} ${targetCy} L ${targetCx - 3} ${targetCy - 3} Z`}
                  fill={theme.fillSoft}
                  stroke={theme.stroke}
                  strokeWidth="1.4"
                />
              </g>
            )}

            {d.cognitiveMarker.markerKind === 'reticle' && (
              <g className={transitionClass}>
                <circle
                  cx={targetCx}
                  cy={targetCy}
                  r={reticleR}
                  fill="none"
                  stroke={theme.stroke}
                  strokeWidth="2"
                />
                <line x1={targetCx - reticleR - 5} y1={targetCy} x2={targetCx - reticleR + 5} y2={targetCy} stroke={theme.fillSoft} strokeWidth="1.6" />
                <line x1={targetCx + reticleR - 5} y1={targetCy} x2={targetCx + reticleR + 5} y2={targetCy} stroke={theme.fillSoft} strokeWidth="1.6" />
                <line x1={targetCx} y1={targetCy - reticleR - 5} x2={targetCx} y2={targetCy - reticleR + 5} stroke={theme.fillSoft} strokeWidth="1.6" />
                <line x1={targetCx} y1={targetCy + reticleR - 5} x2={targetCx} y2={targetCy + reticleR + 5} stroke={theme.fillSoft} strokeWidth="1.6" />
                <circle cx={targetCx} cy={targetCy} r="3.5" fill={theme.fillSoft} />
              </g>
            )}

            {d.cognitiveMarker.markerKind === 'time-bar' && (
              <g className={transitionClass}>
                <circle
                  cx={targetCx}
                  cy={targetCy}
                  r={Math.max(10, reticleR * 0.72)}
                  fill="none"
                  stroke={theme.stroke}
                  strokeWidth="2"
                  strokeDasharray="4,2.5"
                />
                <circle cx={targetCx} cy={targetCy} r="4" fill={theme.fillSoft} />
              </g>
            )}

            {/* Dynamic screen aperture mask (left/right/top/bottom curtains) */}
            {maskSideW > 0 && (
              <>
                <rect x={screenX} y={screenY} width={maskSideW} height={screenH} fill="#020617" fillOpacity="0.72" className={transitionClass} />
                <rect x={screenX + SCREEN_AREA_W - maskSideW} y={screenY} width={maskSideW} height={screenH} fill="#020617" fillOpacity="0.72" className={transitionClass} />
              </>
            )}
            {maskTopH > 0 && (
              <>
                <rect x={screenX} y={screenY} width={SCREEN_AREA_W} height={maskTopH} fill="#020617" fillOpacity="0.62" className={transitionClass} />
                <rect x={screenX} y={screenY + screenH - maskTopH} width={SCREEN_AREA_W} height={maskTopH} fill="#020617" fillOpacity="0.62" className={transitionClass} />
              </>
            )}

            {/* Hold / Duration progress bar anchored inside screen floor */}
            <rect
              x={screenX + 22}
              y={screenY + screenH - 12}
              width={SCREEN_AREA_W - 44}
              height="4"
              rx="2"
              fill="#334155"
            />
            <rect
              x={screenX + 22}
              y={screenY + screenH - 12}
              width={holdBarW}
              height="4"
              rx="2"
              fill={theme.stroke}
              className={transitionClass}
            />
          </g>

          {/* Unboxed caption row inside theater floor */}
          <text x={screenX} y={SVG_H - 14} fontSize="10" fontWeight="600" fill="#cbd5e1">
            {d.optics.aspectRatio} · {pickLocalizedCopy(ATLAS_PHASE_LABELS[d.cognitiveMarker.phase], locale)} · {d.camera.movement}
          </text>
          <text x={screenX + SCREEN_AREA_W} y={SVG_H - 14} textAnchor="end" fontSize="10" fontWeight="600" fill={theme.fillSoft}>
            {beat.durationSec.toFixed(1)}s
          </text>
        </svg>
      </div>

      {/* Quiet unboxed metadata line */}
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600 dark:text-[var(--text-muted)] tabular-nums">
        <span>
          {pickLocalizedCopy(ATLAS_UI_COPY.focusVectorLabel, locale)}: {Math.round(d.camera.rackFocus * 100)}%
        </span>
        <span aria-hidden="true">·</span>
        <span>
          {pickLocalizedCopy(ATLAS_UI_COPY.maskLabel, locale)}: {Math.round(d.hallLighting.maskTighten * 100)}%
        </span>
        <span aria-hidden="true">·</span>
        <span>
          {pickLocalizedCopy(ATLAS_UI_COPY.roomDimLabel, locale)}: {Math.round(d.hallLighting.roomDimFactor * 100)}%
        </span>
        <span aria-hidden="true">·</span>
        <span>
          {pickLocalizedCopy(ATLAS_UI_COPY.holdLabel, locale)}: {beat.durationSec.toFixed(1)}s
        </span>
      </div>
    </section>
  );
};
