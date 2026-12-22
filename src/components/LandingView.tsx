import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Box,
  Clapperboard,
  Clock,
  Compass,
  Layers,
  MessageCircle,
  Play,
  Search,
  Sparkles,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { DASHBOARD_LESSON_STUBS } from '../data/curriculumIndex';
import { useI18n } from '../context/I18nContext';
import type { CalibrationTrackLevel } from '../engine/retentionEngine';
import type { UiTranslationKey } from '../i18n';
import type { MysteryDropRecord } from '../types/growth';
import type { Lesson, UserProgress } from '../types/learning';
import type { LegalDocTab } from '../types/platega';
import { CatBrandMark } from './CatBrandMark';
import { First60sExperience } from './First60sExperience';
import { GameModePortrait3D } from './GameModePortrait3D';
import type { GameModeId } from '../engine/gamesCatalog';
import { MysteryDropBanner } from './MysteryDropBanner';
import { FooterNavDestination, SiteFooter } from './SiteFooter';
import type { AppTab } from './TopNav';

interface LandingViewProps {
  progress: UserProgress;
  activeMysteryDrop?: MysteryDropRecord | null;
  onDismissMysteryDrop?: () => void;
  onOpenAccountSync?: (prefillReferralCode?: string) => void;
  onOpenHome: (targetTab?: AppTab) => void;
  onOpenQuickSetup?: () => void;
  onSkipToDashboard?: () => void;
  onCompleteWarmup?: (payload: {
    calibratedLevel: CalibrationTrackLevel;
    selectedPromptsCount: number;
    skipped: boolean;
  }) => void;
  onStartLesson?: (lesson: Lesson) => void;
  onOpenPuzzles?: () => void;
  onFooterNavigate?: (destination: FooterNavDestination) => void;
  onOpenTariffs?: () => void;
  onOpenLegalDoc?: (tab: LegalDocTab) => void;
  onMeow: (mood?: 'friendly' | 'happy' | 'curious') => void;
  onSpeak: (text: string) => void;
}

type LandingModeTeaser = {
  id: AppTab | 'puzzles';
  name: string;
  level: string;
  subtitleKey: UiTranslationKey;
  accent: string;
  icon: React.FC<{ className?: string }>;
};

const LANDING_MODE_TEASERS: LandingModeTeaser[] = [
  {
    id: 'multiplayer',
    name: 'Meowhub',
    level: 'A1–C2',
    subtitleKey: 'footer.sub.multiplayer',
    accent: 'text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/70',
    icon: Users,
  },
  {
    id: 'town',
    name: 'Meowland',
    level: 'A1–B2',
    subtitleKey: 'footer.sub.town',
    accent: 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/45 border-emerald-200 dark:border-emerald-800/70',
    icon: Compass,
  },
  {
    id: 'talk',
    name: 'Purrchat',
    level: 'A1–C2',
    subtitleKey: 'footer.sub.talk',
    accent: 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/45 border-emerald-200 dark:border-emerald-800/70',
    icon: MessageCircle,
  },
  {
    id: 'lab',
    name: 'Tinkerdeny',
    level: 'A1–B2',
    subtitleKey: 'footer.sub.lab',
    accent: 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/45 border-emerald-200 dark:border-emerald-800/70',
    icon: Box,
  },
  {
    id: 'detective',
    name: 'Sleuthpawy',
    level: 'A2–C1',
    subtitleKey: 'footer.sub.detective',
    accent: 'text-sky-700 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/40 border-sky-200 dark:border-sky-800/70',
    icon: Search,
  },
  {
    id: 'alphabet',
    name: 'Meowbloxy',
    level: 'Pre-A1–A1',
    subtitleKey: 'footer.sub.alphabet',
    accent: 'text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/70',
    icon: Sparkles,
  },
  {
    id: 'cinema',
    name: 'Meowscreeny',
    level: 'A2–B2',
    subtitleKey: 'footer.sub.cinema',
    accent: 'text-sky-700 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/40 border-sky-200 dark:border-sky-800/70',
    icon: Clapperboard,
  },
  {
    id: 'gambit',
    name: 'Meowclawy',
    level: 'B1–C2',
    subtitleKey: 'footer.sub.gambit',
    accent: 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/35 border-rose-200 dark:border-rose-800/70',
    icon: Zap,
  },
  {
    id: 'meowthon',
    name: 'Meowthon',
    level: 'A1–C2',
    subtitleKey: 'footer.sub.meowthon',
    accent: 'text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/40 border-teal-200 dark:border-teal-800/70',
    icon: Trophy,
  },
  {
    id: 'puzzles',
    name: 'Physics Puzzles',
    level: 'A1–B2',
    subtitleKey: 'footer.sub.puzzles',
    accent: 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/45 border-emerald-200 dark:border-emerald-800/70',
    icon: Layers,
  },
];

export const LandingView: React.FC<LandingViewProps> = ({
  progress,
  activeMysteryDrop,
  onDismissMysteryDrop,
  onOpenAccountSync,
  onOpenHome,
  onOpenQuickSetup,
  onSkipToDashboard,
  onCompleteWarmup,
  onStartLesson,
  onOpenPuzzles,
  onFooterNavigate,
  onOpenTariffs,
  onOpenLegalDoc,
}) => {
  const { t } = useI18n();
  const [selectedLevel, setSelectedLevel] = useState<CalibrationTrackLevel>(
    progress.preferredCefrLevel === 'B1+' ? 'B1-B2' : 'A1'
  );

  const recommendedLessons = useMemo(() => {
    const matches =
      selectedLevel === 'A1'
        ? DASHBOARD_LESSON_STUBS.filter((l) => l.estimatedLevel === 'A1')
        : DASHBOARD_LESSON_STUBS.filter(
            (l) => l.estimatedLevel === 'B1' || l.estimatedLevel === 'B2'
          );
    return (matches.length > 0 ? matches : DASHBOARD_LESSON_STUBS).slice(0, 3);
  }, [selectedLevel]);

  const handleModeSelect = (id: LandingModeTeaser['id']) => {
    if (id === 'puzzles') {
      if (onOpenPuzzles) {
        onOpenPuzzles();
      } else if (onFooterNavigate) {
        onFooterNavigate('puzzles');
      } else {
        onOpenHome('lab');
      }
      return;
    }
    onOpenHome(id);
  };

  const handlePrimaryWarmupCta = () => {
    if (onOpenQuickSetup) {
      onOpenQuickSetup();
      return;
    }
    onOpenHome('dashboard');
  };

  const handleSkipLanding = () => {
    if (onSkipToDashboard) {
      onSkipToDashboard();
      return;
    }
    onOpenHome('dashboard');
  };

  const handleWarmupComplete = (payload: {
    calibratedLevel: CalibrationTrackLevel;
    selectedPromptsCount: number;
    skipped: boolean;
  }) => {
    if (onCompleteWarmup) {
      onCompleteWarmup(payload);
      return;
    }
    onOpenHome('dashboard');
  };

  return (
    <div
      data-testid="landing-view"
      className="min-h-screen bg-[#f8faf9] dark:bg-[var(--surface-canvas)] text-slate-900 dark:text-[var(--text-primary)] overflow-x-clip flex flex-col"
    >
      {/* Minimal First-Screen Header */}
      <header className="sticky top-0 z-30 h-14 sm:h-16 bg-white/95 dark:bg-[var(--stage-control-bg)] border-b border-slate-200/90 dark:border-[var(--border-hairline)]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 rounded-lg"
          >
            <CatBrandMark className="w-7 h-7 sm:w-8 sm:h-8 shrink-0" />
            <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-[var(--text-primary)]">
              {t('brand.name')}
            </span>
          </button>

          <button
            type="button"
            data-testid="landing-header-warmup-btn"
            onClick={handlePrimaryWarmupCta}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t('footer.ctaWarmup')}</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-5 sm:pt-7 pb-8 space-y-10 sm:space-y-12">
        {activeMysteryDrop && onDismissMysteryDrop && (
          <MysteryDropBanner
            drop={activeMysteryDrop}
            incomingRefCode={progress.socialGrowth?.incomingRefCode}
            referredByCode={progress.socialGrowth?.referredByCode}
            showRussian={progress.showRussian}
            onDismiss={onDismissMysteryDrop}
            onOpenOutfitShop={() => onOpenHome('shop')}
            onOpenAccountSync={() =>
              onOpenAccountSync?.(progress.socialGrowth?.incomingRefCode ?? undefined)
            }
          />
        )}

        {/* 1. Hero: Interactive 3D Warm-Up Scene ONLY (Single header CTA replaces hero duplication) */}
        <First60sExperience
          progress={progress}
          variant="hero"
          controlledLevel={selectedLevel}
          onLevelChange={setSelectedLevel}
          onPrimaryCtaClick={handlePrimaryWarmupCta}
          onSkipToDashboard={handleSkipLanding}
          onComplete={handleWarmupComplete}
        />

        {/* 2. Teasers for all 8 Playable Modes + Physics Puzzles */}
        <section
          id="worlds"
          aria-labelledby="landing-modes-heading"
          data-testid="landing-modes-grid"
          className="space-y-5"
        >
          <div className="max-w-2xl space-y-1.5">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-400">
              {t('landing.modesEyebrow')}
            </p>
            <h2
              id="landing-modes-heading"
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-[var(--text-primary)]"
            >
              {t('landing.modesTitle')}
            </h2>
            <p className="text-sm text-slate-600 dark:text-[var(--text-muted)]">{t('landing.modesSubtitle')}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {LANDING_MODE_TEASERS.map((mode) => {
              const portraitModeId: GameModeId = mode.id === 'puzzles' ? 'lab' : (mode.id as GameModeId);
              return (
                <button
                  key={mode.id}
                  type="button"
                  data-testid={`landing-mode-${mode.id}`}
                  onClick={() => handleModeSelect(mode.id)}
                  className="group rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:border-emerald-400 hover:bg-emerald-50/20 p-4 sm:p-5 text-left flex flex-col justify-between gap-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
                >
                  <div className="flex items-center justify-between gap-2">
                    <GameModePortrait3D
                      modeId={portraitModeId}
                      sizeClassName="w-12 h-12 rounded-xl"
                      iconClassName="w-6 h-6"
                      reducedMotion={progress.reducedMotion}
                    />
                    <span className="font-mono text-[11px] font-semibold text-slate-500 dark:text-[var(--text-muted)]">
                      {mode.level}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-[var(--text-primary)] group-hover:text-emerald-700 transition-colors">
                        {mode.name}
                      </h3>
                      <ArrowRight className="w-4 h-4 text-slate-400 dark:text-[var(--text-subtle)] group-hover:text-emerald-700 group-hover:translate-x-0.5 transition-all shrink-0" />
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-[var(--text-muted)] leading-snug">
                      {t(mode.subtitleKey)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. Up to 3 Recommended Lessons Matched to Selected Level */}
        <section
          aria-labelledby="landing-recommended-heading"
          data-testid="landing-recommended-lessons"
          className="space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div className="space-y-1">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-400">
                {t('landing.recommendedEyebrow', {
                  level: selectedLevel === 'A1' ? 'A1' : 'B1–B2',
                })}
              </p>
              <h2
                id="landing-recommended-heading"
                className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-[var(--text-primary)]"
              >
                {t('landing.recommendedTitle')}
              </h2>
              <p className="text-sm text-slate-600 dark:text-[var(--text-muted)]">{t('landing.recommendedSubtitle')}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {recommendedLessons.map((lesson, idx) => (
              <article
                key={lesson.id}
                data-testid={`landing-recommended-lesson-${idx}`}
                className="rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] p-5 flex flex-col justify-between gap-4 hover:border-emerald-300 transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-[var(--text-muted)]">
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                      <BookOpen className="w-3.5 h-3.5" />
                      {lesson.levelLabel ?? lesson.estimatedLevel}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="w-3 h-3" />
                      {lesson.estimatedMinutes} min
                    </span>
                  </div>

                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-[var(--text-primary)] leading-snug">
                    {String(lesson.order).padStart(2, '0')}. {lesson.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-[var(--text-muted)] leading-relaxed">
                    {lesson.subtitle}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-[var(--border-subtle)] flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-[var(--text-muted)]">
                    {lesson.estimatedLevel} · 3D Lesson
                  </span>
                  <button
                    type="button"
                    data-testid={`landing-lesson-cta-${idx}`}
                    onClick={() => {
                      if (onStartLesson) {
                        onStartLesson(lesson);
                      } else {
                        onOpenHome('learn');
                      }
                    }}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Start Lesson
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>

      {/* Preserved Dark Footer */}
      <SiteFooter
        variant="landing"
        reducedMotion={progress.reducedMotion}
        staticSceneMode={progress.staticSceneMode}
        onOpenLegalDoc={(tab) => onOpenLegalDoc?.(tab)}
        onOpenTariffs={() => {
          if (onOpenTariffs) {
            onOpenTariffs();
          } else {
            onOpenHome('shop');
          }
        }}
        onOpenLanding={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        onNavigate={(dest) => {
          if (onFooterNavigate) {
            onFooterNavigate(dest);
            return;
          }
          if (dest === 'warmup') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
          }
          if (dest === 'vocab') {
            onOpenHome('learn');
            return;
          }
          if (dest === 'puzzles') {
            onOpenHome('lab');
            return;
          }
          onOpenHome(dest);
        }}
      />
    </div>
  );
};
