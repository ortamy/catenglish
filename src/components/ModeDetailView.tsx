import React from 'react';
import { motion } from 'motion/react';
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
import { QUIET_VIEW_PRESET } from '../engine/quietMotion';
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
    <motion.div
      data-testid={`mode-detail-view-${mode.id}`}
      {...QUIET_VIEW_PRESET}
      className="max-w-4xl mx-auto space-y-3 sm:space-y-5"
    >
      {/* App Store-Style Mode Overview Hero */}
      <section
        onMouseEnter={() => setPortraitHovered(true)}
        onMouseLeave={() => setPortraitHovered(false)}
        className="rounded-3xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] p-4 sm:p-6 lg:p-7 shadow-xs space-y-4 sm:space-y-5"
      >
        {/* Integrated Card Header Strip */}
        <div className="pb-3 border-b border-slate-100 dark:border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            data-testid="mode-detail-back-games"
            onClick={onBackToGames}
            className="min-h-[38px] px-2.5 py-1.5 -ml-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>{t('games.allGames')}</span>
          </button>

          <span className="text-xs font-medium text-slate-500 dark:text-[var(--text-muted)] tabular-nums">
            {mode.categoryLabel} · {mode.formatLabel}
          </span>
        </div>

        <div className="flex items-start gap-3.5 sm:gap-4">
          <div className="flex flex-col items-center shrink-0 w-16 sm:w-20 gap-1 text-center">
            <GameModePortrait3D
              modeId={mode.id}
              sizeClassName="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl sm:rounded-3xl"
              iconClassName="w-8 h-8 sm:w-10 sm:h-10"
              hovered={portraitHovered}
              reducedMotion={progress.reducedMotion}
            />
            <span className="text-[10px] sm:text-[11px] font-semibold text-slate-500 dark:text-[var(--text-muted)] whitespace-nowrap">
              {mode.categoryLabel}
            </span>
          </div>

          <div className="min-w-0 flex-1 space-y-1.5 sm:space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-[var(--text-primary)] whitespace-nowrap">
                {mode.title.split('·')[0].trim()}
              </h1>

              <span className="inline-flex items-center gap-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 px-2 py-0.5 text-xs font-bold text-amber-900 dark:text-amber-300 tabular-nums whitespace-nowrap shrink-0">
                <span>{mode.rating}</span>
                <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              </span>

              <span
                className={`inline-flex items-center rounded-lg border px-2 py-0.5 font-mono text-xs font-bold whitespace-nowrap shrink-0 ${mode.badgeAccent}`}
              >
                {mode.levelRange}
              </span>
            </div>

            <p className="text-xs sm:text-sm text-slate-600 dark:text-[var(--text-muted)] leading-snug line-clamp-2">
              {mode.overview}
            </p>

            <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-xs text-slate-600 dark:text-[var(--text-muted)] tabular-nums">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] whitespace-nowrap shrink-0 text-[11px] sm:text-xs font-medium">
                <Compass className="w-3 h-3 text-emerald-600 shrink-0" />
                <span>{mode.formatLabel}</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] whitespace-nowrap shrink-0 text-[11px] sm:text-xs font-medium">
                <Sparkles className="w-3 h-3 text-amber-600 shrink-0" />
                <span>{progressSummary}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Primary Play CTA + Optional Sub-Mode Launchers (e.g. Tinkerdeny) */}
        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
          <button
            type="button"
            data-testid="mode-detail-play-btn"
            onClick={() => onPlay()}
            className="w-full sm:w-auto min-h-[46px] sm:min-h-[50px] px-8 py-2.5 sm:py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-base font-bold inline-flex items-center justify-center gap-2 shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 whitespace-nowrap shrink-0"
          >
            <Play className="w-4 h-4 fill-current shrink-0" />
            <span>{mode.primaryPlayLabel}</span>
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
                      ? 'border-slate-900 dark:border-emerald-500 bg-slate-900 dark:bg-emerald-600 text-white'
                      : 'border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-slate-800 dark:text-[var(--text-primary)]'
                  }`}
                >
                  <p className="text-xs font-bold leading-tight whitespace-nowrap">
                    {sub.label}
                  </p>
                  <p
                    className={`text-[11px] leading-tight mt-0.5 ${
                      selected ? 'text-slate-300' : 'text-slate-500 dark:text-[var(--text-muted)]'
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
              className="rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] p-4 space-y-2.5"
            >
              <div className="w-10 h-10 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/45 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-[var(--text-primary)]">
                {item.title}
              </h2>
              <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] leading-relaxed">
                {item.description}
              </p>
            </div>
          );
        })}
      </section>

      {/* Quick Tips */}
      <section
        aria-label={`${mode.title} quick tips`}
        className="rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] p-4 sm:p-5 space-y-2.5"
      >
        <h2 className="font-display text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
          {t('games.quickTipsHeading')}
        </h2>
        <ol className="space-y-1.5 text-xs text-slate-600 dark:text-[var(--text-muted)]">
          {mode.tips.map((tip, idx) => (
            <li key={tip} className="flex items-start gap-2">
              <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0">
                0{idx + 1}.
              </span>
              <span>{tip}</span>
            </li>
          ))}
        </ol>
      </section>
    </motion.div>
  );
};
