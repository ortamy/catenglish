import React from 'react';
import {
  ArrowLeft,
  Blocks,
  Castle,
  ChevronRight,
  ListChecks,
  Play,
  Search,
  Star,
} from 'lucide-react';
import { WORD_DETECTIVE_CASES } from '../data/wordDetectiveCases';
import { UserProgress } from '../types/learning';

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
    accent: 'bg-emerald-50 border-emerald-200 text-emerald-700',
  },
  {
    id: 'castle-brick',
    title: 'Castle & Brick Rooms',
    description: 'Compare live 3D scenes across brick yards and castle props to spot how context shifts.',
    icon: Castle,
    accent: 'bg-amber-50 border-amber-200 text-amber-700',
  },
  {
    id: 'mystery-cases',
    title: 'Mystery Cases',
    description: 'Solve real sentence mysteries from everyday A1–C2 stories and earn XP & coins.',
    icon: Search,
    accent: 'bg-sky-50 border-sky-200 text-sky-700',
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
  const solvedCount = progress.solvedDetectiveIds.length;
  const totalCount = WORD_DETECTIVE_CASES.length;

  return (
    <div
      data-testid="sleuthpawy-intro-view"
      className="max-w-4xl mx-auto space-y-5"
    >
      {onBackToGames && (
        <div className="flex items-center justify-between gap-3 px-1">
          <button
            type="button"
            data-testid="sleuthpawy-back-games-btn"
            onClick={onBackToGames}
            className="min-h-[44px] px-3 py-2 -ml-3 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>All Games</span>
          </button>
          <span className="text-xs font-medium text-slate-500">
            Morphology Detective · 3D Clue Rooms
          </span>
        </div>
      )}

      {/* Play-Store-style App Storefront Hero Card */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          {/* App Emblem */}
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white flex items-center justify-center shrink-0 shadow-sm">
            <Search className="w-10 h-10 sm:w-11 sm:h-11" />
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Sleuthpawy
              </h1>
              <span
                data-testid="sleuthpawy-rating-badge"
                className="inline-flex items-center gap-1 rounded-lg bg-amber-50 border border-amber-200 px-2 py-0.5 text-xs font-bold text-amber-900 tabular-nums"
              >
                <span>4.9</span>
                <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              </span>
              <span
                data-testid="sleuthpawy-cefr-badge"
                className="inline-flex items-center rounded-lg bg-emerald-50 border border-emerald-200 px-2 py-0.5 font-mono text-xs font-bold text-emerald-800"
              >
                A1–C2
              </span>
            </div>

            <p className="text-sm sm:text-base text-slate-600 leading-snug">
              Decode unfamiliar English words through interactive 3D word-block clues and mystery rooms.
            </p>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-xs text-slate-500 tabular-nums">
              <span>{totalCount} Mystery Cases</span>
              <span aria-hidden="true">·</span>
              <span>{solvedCount}/{totalCount} Solved</span>
              <span aria-hidden="true">·</span>
              <span>Word Clue Scanner Included</span>
            </div>
          </div>
        </div>

        {/* Action Buttons: Primary PLAY + Secondary Quick Word/Case View */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
          <button
            type="button"
            data-testid="sleuthpawy-play-btn"
            onClick={onPlayFullscreen}
            className="w-full sm:w-auto min-h-[50px] px-8 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-base font-bold inline-flex items-center justify-center gap-2 shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
          >
            <Play className="w-4 h-4 fill-current shrink-0" />
            <span>PLAY</span>
          </button>

          <button
            type="button"
            data-testid="sleuthpawy-quick-cases-btn"
            onClick={onOpenQuickView}
            className="w-full sm:w-auto min-h-[50px] px-5 py-3 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
          >
            <ListChecks className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>Quick Word &amp; Case View</span>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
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
              className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5"
            >
              <div
                className={`w-10 h-10 rounded-xl border flex items-center justify-center ${item.accent}`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <h2 className="font-display text-base font-bold text-slate-900">{item.title}</h2>
              <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
            </div>
          );
        })}
      </section>

      {/* 3 Compact Player Review Cards */}
      <section aria-label="Player reviews" className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="font-display text-sm font-bold text-slate-800">
            Learner Reviews · 4.9 ★
          </h2>
          <span className="text-xs text-slate-500">Verified players</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {PLAYER_REVIEWS.map((review) => (
            <div
              key={review.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col justify-between gap-2.5"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900">{review.author}</span>
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-700 tabular-nums">
                    {review.rating}
                    <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">“{review.quote}”</p>
              </div>
              <p className="text-[11px] font-medium text-slate-400">{review.tag}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
