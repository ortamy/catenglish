import React from 'react';
import {
  ArrowLeft,
  Blocks,
  Castle,
  CheckCircle2,
  ChevronRight,
  ListChecks,
  Play,
  Search,
  Star,
} from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { WORD_DETECTIVE_CASES } from '../data/wordDetectiveCases';
import { UserProgress } from '../types/learning';
import { GameModePortrait3D } from './GameModePortrait3D';

interface SleuthpawyIntroViewProps {
  progress: UserProgress;
  onPlayFullscreen: () => void;
  onOpenQuickView: () => void;
  onBackToGames?: () => void;
}

const FEATURE_HIGHLIGHTS = [
  {
    id: 'word-blocks',
    title: 'Word-Block Clues',
    description: 'Tap and assemble 3D prefix, root, and suffix blocks to decode unfamiliar words.',
    icon: Blocks,
    accent: 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-400',
  },
  {
    id: 'castle-brick',
    title: 'Castle & Brick Rooms',
    description: 'Compare live 3D scenes across brick yards and castle props to spot how context shifts.',
    icon: Castle,
    accent: 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/70 text-amber-700 dark:text-amber-400',
  },
  {
    id: 'mystery-cases',
    title: 'Mystery Cases',
    description: 'Solve real sentence mysteries from everyday A1–C2 stories and earn XP & coins.',
    icon: Search,
    accent: 'bg-sky-50 dark:bg-sky-950/40 border-sky-200 dark:border-sky-800/70 text-sky-700 dark:text-sky-400',
  },
] as const;

const PLAYER_REVIEWS = [
  {
    id: 'rev-1',
    author: 'Mina K.',
    tag: 'B1 Learner',
    rating: '5.0',
    quote: 'Snapping prefixes onto 3D root blocks made tricky vocabulary click right away.',
  },
  {
    id: 'rev-2',
    author: 'Leo T.',
    tag: 'Teen Track',
    rating: '4.9',
    quote: 'Way better than dry flashcards—the brick and castle clue scenes stay in my head.',
  },
  {
    id: 'rev-3',
    author: 'Elena P.',
    tag: 'English Tutor',
    rating: '5.0',
    quote: 'Students love solving quick mystery cases and testing their own words live.',
  },
] as const;

export const SleuthpawyIntroView: React.FC<SleuthpawyIntroViewProps> = ({
  progress,
  onPlayFullscreen,
  onOpenQuickView,
  onBackToGames,
}) => {
  const { t } = useI18n();
  const [portraitHovered, setPortraitHovered] = React.useState(false);
  const solvedCount = progress.solvedDetectiveIds.length;
  const totalCount = WORD_DETECTIVE_CASES.length;

  return (
    <div
      data-testid="sleuthpawy-intro-view"
      className="max-w-4xl mx-auto space-y-3 sm:space-y-5"
    >
      {/* Play-Store-style App Storefront Hero Card */}
      <section
        onMouseEnter={() => setPortraitHovered(true)}
        onMouseLeave={() => setPortraitHovered(false)}
        className="rounded-3xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] p-4 sm:p-6 lg:p-7 shadow-xs space-y-4 sm:space-y-5"
      >
        {/* Integrated Card Header Strip */}
        <div className="pb-3 border-b border-slate-100 dark:border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2.5">
          {onBackToGames ? (
            <button
              type="button"
              data-testid="sleuthpawy-back-games-btn"
              onClick={onBackToGames}
              className="min-h-[38px] px-2.5 py-1.5 -ml-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>{t('games.allGames')}</span>
            </button>
          ) : (
            <span aria-hidden="true" />
          )}

          <span className="text-xs font-medium text-slate-500 dark:text-[var(--text-muted)]">
            Morphology Detective · 3D Clue Rooms
          </span>
        </div>

        <div className="flex items-start gap-3.5 sm:gap-4">
          {/* Dynamic 3D Detective Cat Portrait with Caption Below */}
          <div className="flex flex-col items-center shrink-0 w-16 sm:w-20 gap-1 text-center">
            <GameModePortrait3D
              modeId="detective"
              sizeClassName="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl sm:rounded-3xl"
              iconClassName="w-8 h-8 sm:w-10 sm:h-10"
              hovered={portraitHovered}
              reducedMotion={progress.reducedMotion}
            />
            <span className="text-[10px] sm:text-[11px] font-semibold text-slate-500 dark:text-[var(--text-muted)] whitespace-nowrap">
              Morphology 3D
            </span>
          </div>

          <div className="min-w-0 flex-1 space-y-1.5 sm:space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-[var(--text-primary)] whitespace-nowrap">
                Sleuthpawy
              </h1>
              <span
                data-testid="sleuthpawy-rating-badge"
                className="inline-flex items-center gap-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 px-2 py-0.5 text-xs font-bold text-amber-900 dark:text-amber-300 tabular-nums whitespace-nowrap shrink-0"
              >
                <span>4.9</span>
                <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              </span>
              <span
                data-testid="sleuthpawy-cefr-badge"
                className="inline-flex items-center rounded-lg bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-800/70 px-2 py-0.5 font-mono text-xs font-bold text-emerald-800 dark:text-emerald-300 whitespace-nowrap shrink-0"
              >
                A1–C2
              </span>
            </div>

            <p className="text-xs sm:text-sm text-slate-600 dark:text-[var(--text-muted)] leading-snug line-clamp-2">
              Decode unfamiliar English words through interactive 3D word-block clues and mystery rooms.
            </p>

            <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-xs text-slate-600 dark:text-[var(--text-muted)] tabular-nums">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] whitespace-nowrap shrink-0 text-[11px] sm:text-xs font-medium">
                <Search className="w-3 h-3 text-emerald-600 shrink-0" />
                <span>{totalCount} Mystery Cases</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] whitespace-nowrap shrink-0 text-[11px] sm:text-xs font-medium">
                <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                <span>{solvedCount}/{totalCount} Solved</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] whitespace-nowrap shrink-0 text-[11px] sm:text-xs font-medium">
                <Blocks className="w-3 h-3 text-amber-600 shrink-0" />
                <span>Scanner Included</span>
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons: Primary PLAY + Secondary Quick Word/Case View */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
          <button
            type="button"
            data-testid="sleuthpawy-play-btn"
            onClick={onPlayFullscreen}
            className="w-full sm:w-auto min-h-[46px] sm:min-h-[50px] px-8 py-2.5 sm:py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-base font-bold inline-flex items-center justify-center gap-2 shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 whitespace-nowrap shrink-0"
          >
            <Play className="w-4 h-4 fill-current shrink-0" />
            <span>{t('games.playNow')}</span>
          </button>

          <button
            type="button"
            data-testid="sleuthpawy-quick-cases-btn"
            onClick={onOpenQuickView}
            className="w-full sm:w-auto min-h-[46px] sm:min-h-[50px] px-5 py-2.5 sm:py-3 rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-slate-800 dark:text-[var(--text-primary)] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
          >
            <ListChecks className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
            <span>Quick Word &amp; Case View</span>
            <ChevronRight className="w-4 h-4 text-slate-400 dark:text-[var(--text-subtle)] shrink-0" />
          </button>
        </div>
      </section>

      {/* 3 Feature Highlights */}
      <section aria-label="Sleuthpawy highlights" className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {FEATURE_HIGHLIGHTS.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] p-4 space-y-2.5"
            >
              <div
                className={`w-10 h-10 rounded-xl border flex items-center justify-center ${item.accent}`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-[var(--text-primary)]">{item.title}</h2>
              <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] leading-relaxed">{item.description}</p>
            </div>
          );
        })}
      </section>

      {/* 3 Compact Player Review Cards */}
      <section aria-label="Player reviews" className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="font-display text-sm font-bold text-slate-800 dark:text-[var(--text-primary)]">
            Learner Reviews · 4.9 ★
          </h2>
          <span className="text-xs text-slate-500 dark:text-[var(--text-muted)]">Verified players</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {PLAYER_REVIEWS.map((review) => (
            <div
              key={review.id}
              className="rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] p-4 flex flex-col justify-between gap-2.5"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">{review.author}</span>
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                    {review.rating}
                    <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] leading-relaxed">“{review.quote}”</p>
              </div>
              <p className="text-[11px] font-medium text-slate-400 dark:text-[var(--text-subtle)]">{review.tag}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
