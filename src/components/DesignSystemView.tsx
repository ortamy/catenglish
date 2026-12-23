import React from 'react';
import { ArrowLeft, Check, Coins, Flame, Sparkles, Trophy, Volume2 } from 'lucide-react';

interface DesignSystemViewProps {
  onBack: () => void;
}

export const DesignSystemView: React.FC<DesignSystemViewProps> = ({ onBack }) => {
  return (
    <div
      className="min-h-screen bg-[#f8faf9] dark:bg-[var(--surface-canvas)] text-slate-900 dark:text-[var(--text-primary)] px-5 sm:px-8 py-10"
      data-testid="design-system-view"
    >
      <div className="max-w-4xl mx-auto space-y-10">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-sm font-semibold transition-colors cursor-pointer"
            data-testid="design-system-back-btn"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Back</span>
          </button>
          <div className="inline-flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span className="font-display font-bold text-lg tracking-tight">Catenglish Design System</span>
          </div>
        </div>

        {/* 1. Color Palette */}
        <section className="rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] p-6 sm:p-8 space-y-4">
          <h2 className="font-display font-semibold text-xl tracking-tight">1. Color Tokens &amp; Palette (60-30-10)</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Clean neutral canvas with dark graphite depth, hairline structural boundaries, and strict emerald accent budget for primary CTAs.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
            <div className="rounded-xl p-4 bg-[#f8faf9] dark:bg-[var(--surface-canvas)] border border-slate-200 dark:border-[var(--border-hairline)]">
              <p className="font-mono text-xs font-bold text-slate-500">Canvas (60%)</p>
              <p className="mt-2 text-sm font-semibold">#f8faf9 / #0b0d10</p>
            </div>
            <div className="rounded-xl p-4 bg-white dark:bg-[var(--surface-card)] border border-slate-200 dark:border-[var(--border-hairline)]">
              <p className="font-mono text-xs font-bold text-slate-500">Surface (30%)</p>
              <p className="mt-2 text-sm font-semibold">White / Surface Card</p>
            </div>
            <div className="rounded-xl p-4 bg-emerald-600 text-white">
              <p className="font-mono text-xs font-bold text-emerald-100">Accent (10%)</p>
              <p className="mt-2 text-sm font-semibold">Emerald #059669</p>
            </div>
            <div className="rounded-xl p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-300">
              <p className="font-mono text-xs font-bold">Reward</p>
              <p className="mt-2 text-sm font-semibold">Amber Coin / XP</p>
            </div>
          </div>
        </section>

        {/* 2. Header Pills & Height Contract */}
        <section className="rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] p-6 sm:p-8 space-y-4">
          <h2 className="font-display font-semibold text-xl tracking-tight">2. Uniform Header Pills &amp; Badge Height Contract</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            All pills, badges, and action buttons in top rows share strict fixed heights (`h-9` mobile / `h-10` desktop) with tabular numerals and leading icons.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="h-9 sm:h-10 px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] text-xs font-semibold inline-flex items-center gap-1.5 leading-none tabular-nums whitespace-nowrap shrink-0 box-border">
              <Flame className="w-4 h-4 text-amber-500 shrink-0" aria-hidden="true" />
              <span>1d streak</span>
            </div>
            <div className="h-9 sm:h-10 px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] text-xs font-semibold inline-flex items-center gap-1.5 leading-none tabular-nums whitespace-nowrap shrink-0 box-border">
              <Trophy className="w-4 h-4 text-indigo-500 shrink-0" aria-hidden="true" />
              <span>201 XP</span>
            </div>
            <div className="h-9 sm:h-10 px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] text-xs font-semibold inline-flex items-center gap-1.5 leading-none tabular-nums whitespace-nowrap shrink-0 box-border">
              <Coins className="w-4 h-4 text-amber-500 shrink-0" aria-hidden="true" />
              <span>96</span>
            </div>
            <button
              type="button"
              className="h-9 sm:h-10 px-3 rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 text-xs font-bold inline-flex items-center gap-1.5 leading-none tabular-nums whitespace-nowrap shrink-0 box-border cursor-pointer"
            >
              <Coins className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Earn 96</span>
            </button>
          </div>
        </section>

        {/* 3. Typography Hierarchy */}
        <section className="rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] p-6 sm:p-8 space-y-4">
          <h2 className="font-display font-semibold text-xl tracking-tight">3. Typography Hierarchy</h2>
          <div className="space-y-3 pt-2">
            <div>
              <p className="font-mono text-xs text-slate-500">Hero Headline (Outfit / Plus Jakarta Sans)</p>
              <h3 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-slate-900 dark:text-slate-50">
                English you can see. Words you can use.
              </h3>
            </div>
            <div>
              <p className="font-mono text-xs text-slate-500">Section Title</p>
              <h4 className="font-display font-bold text-2xl tracking-tight text-slate-900 dark:text-slate-100">
                Play talks. Games teach.
              </h4>
            </div>
            <div>
              <p className="font-mono text-xs text-slate-500">Body Prose</p>
              <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                See the sentence in context, listen to natural speech, and say it out loud before worrying about heavy grammar rules.
              </p>
            </div>
          </div>
        </section>

        {/* 4. Action Buttons */}
        <section className="rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] p-6 sm:p-8 space-y-4">
          <h2 className="font-display font-semibold text-xl tracking-tight">4. Action Buttons &amp; Interactive Controls</h2>
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              type="button"
              className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <span>Continue learning</span>
              <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-full bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-medium text-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Listen</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
