import React from 'react';
import {
  ArrowLeft,
  Compass,
  Layers,
  Play,
  Sparkles,
  Star,
} from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import {
  GameModeSpec,
  getGameModeProgressSummary,
} from '../engine/gamesCatalog';
import type { UserProgress } from '../types/learning';
import { GameModePortrait3D } from './GameModePortrait3D';

interface ModeDetailViewProps {
  mode: GameModeSpec;
  progress: UserProgress;
  activeSubMode?: 'lab' | 'arcade' | 'puzzles';
  onPlay: (subMode?: 'lab' | 'arcade' | 'puzzles') => void;
  onBackToGames: () => void;
}

const HIGHLIGHT_ICONS = [Compass, Layers, Sparkles] as const;

export const ModeDetailView: React.FC<ModeDetailViewProps> = ({
  mode,
  progress,
  activeSubMode,
  onPlay,
  onBackToGames,
}) => {
  const { t } = useI18n();
  const [portraitHovered, setPortraitHovered] = React.useState(false);
  const progressSummary = getGameModeProgressSummary(mode.id, progress);

  return (
    <div
      data-testid={`mode-detail-view-${mode.id}`}
      className="max-w-4xl mx-auto space-y-5"
    >
      {/* App Store-Style Mode Overview Hero */}
      <section
        onMouseEnter={() => setPortraitHovered(true)}
        onMouseLeave={() => setPortraitHovered(false)}
        className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 shadow-xs space-y-6"
      >
        {/* Integrated Card Header Strip */}
        <div className="pb-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            data-testid="mode-detail-back-games"
            onClick={onBackToGames}
            className="min-h-[40px] sm:min-h-[38px] px-2.5 py-1.5 -ml-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>{t('games.allGames')}</span>
          </button>

          <span className="text-xs font-medium text-slate-500 tabular-nums">
            {mode.categoryLabel} · {mode.formatLabel}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <GameModePortrait3D
            modeId={mode.id}
            sizeClassName="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl"
            iconClassName="w-10 h-10 sm:w-11 sm:h-11"
            hovered={portraitHovered}
            reducedMotion={progress.reducedMotion}
          />

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                {mode.title}
              </h1>

              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 border border-amber-200 px-2 py-0.5 text-xs font-bold text-amber-900 tabular-nums">
                <span>{mode.rating}</span>
                <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              </span>

              <span
                className={`inline-flex items-center rounded-lg border px-2 py-0.5 font-mono text-xs font-bold ${mode.badgeAccent}`}
              >
                {mode.levelRange}
              </span>
            </div>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
              {mode.overview}
            </p>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-xs text-slate-500 tabular-nums">
              <span>{mode.formatLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-slate-700">{progressSummary}</span>
            </div>
          </div>
        </div>

        {/* Primary Play CTA + Optional Sub-Mode Launchers (e.g. Tinkerdeny) */}
        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-1">
          <button
            type="button"
            data-testid="mode-detail-play-btn"
            onClick={() => onPlay(activeSubMode)}
            className="w-full sm:w-auto min-h-[50px] px-8 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-base font-bold inline-flex items-center justify-center gap-2 shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current shrink-0" />
            <span>
              {activeSubMode === 'arcade'
                ? 'Play Arcade Mode'
                : activeSubMode === 'puzzles'
                  ? 'Play Physics Puzzles'
                  : mode.primaryPlayLabel}
            </span>
          </button>

          {mode.subLaunchers &&
            mode.subLaunchers.map((sub) => {
              const selected = activeSubMode === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  data-testid={`mode-sublaunch-${sub.id}`}
                  onClick={() => onPlay(sub.id)}
                  className={`w-full sm:w-auto min-h-[50px] px-4 py-2.5 rounded-2xl border text-left sm:text-center transition-colors ${
                    selected
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800'
                  }`}
                >
                  <p className="text-xs font-bold leading-tight whitespace-nowrap">
                    {sub.label}
                  </p>
                  <p
                    className={`text-[11px] leading-tight mt-0.5 ${
                      selected ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {sub.description}
                  </p>
                </button>
              );
            })}
        </div>
      </section>

      {/* 3 Feature Highlights */}
      <section
        aria-label={`${mode.title} highlights`}
        className="grid grid-cols-1 md:grid-cols-3 gap-3.5"
      >
        {mode.highlights.map((item, idx) => {
          const Icon = HIGHLIGHT_ICONS[idx % HIGHLIGHT_ICONS.length];
          return (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5"
            >
              <div className="w-10 h-10 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <h2 className="font-display text-base font-bold text-slate-900">
                {item.title}
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                {item.description}
              </p>
            </div>
          );
        })}
      </section>

      {/* Quick Tips */}
      <section
        aria-label={`${mode.title} quick tips`}
        className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-2.5"
      >
        <h2 className="font-display text-sm font-bold text-slate-900">
          {t('games.quickTipsHeading')}
        </h2>
        <ol className="space-y-1.5 text-xs text-slate-600">
          {mode.tips.map((tip, idx) => (
            <li key={tip} className="flex items-start gap-2">
              <span className="font-mono font-semibold text-emerald-700 tabular-nums shrink-0">
                0{idx + 1}.
              </span>
              <span>{tip}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
};
