import React, { Suspense, useMemo, useState } from 'react';
import { m } from 'motion/react';
import { ArrowRight, CheckCircle2, Coins, Gamepad2, Sparkles } from 'lucide-react';
import { isMeowboundEnabled } from '../config/featureFlags';
import { lazyWithRetry } from '../utils/lazyWithRetry';
import { Skeleton } from './Skeleton';

const MeowboundView = lazyWithRetry(() =>
  import('./MeowboundView').then((m) => ({ default: m.MeowboundView }))
);
import {
  GAME_MODE_CATEGORIES,
  GameModeCategory,
  GameModeId,
  getDailyGameSpotlight,
  getGameModeProgressSummary,
  getOrderedGameModes,
  getRecommendedModeIds,
} from '../engine/gamesCatalog';
import { getTodayIso } from '../engine/progressEngine';
import { useI18n } from '../context/I18nContext';
import { QUIET_VIEW_PRESET } from '../engine/quietMotion';
import {
  filterGameModesForKids,
  getKidsGameCopy,
  isKidsHubMode,
} from '../engine/kidsHubEngine';
import type { UserProgress } from '../types/learning';
import { GameModePortrait3D } from './GameModePortrait3D';

interface GamesHubViewProps {
  progress: UserProgress;
  onSelectMode: (modeId: GameModeId) => void;
  onOpenLanding?: () => void;
}

export const GamesHubView: React.FC<GamesHubViewProps> = ({
  progress,
  onSelectMode,
  onOpenLanding,
}) => {
  const { locale, t } = useI18n();
  const kidsMode = isKidsHubMode(progress.track);
  const [showAllKidsGames, setShowAllKidsGames] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<'all' | GameModeCategory>('all');
  const [hoveredModeId, setHoveredModeId] = useState<GameModeId | null>(null);
  const [showMeowbound, setShowMeowbound] = useState(false);
  const meowboundFlagOn = useMemo(() => isMeowboundEnabled(), []);

  const orderedModes = useMemo(() => getOrderedGameModes(progress), [progress]);
  const recommendedIds = useMemo(() => getRecommendedModeIds(progress), [progress]);
  const todayIso = getTodayIso();
  const dailySpotlight = useMemo(
    () => getDailyGameSpotlight(todayIso, progress),
    [progress, todayIso]
  );

  const kidsSimpleView = kidsMode && !showAllKidsGames;
  const kidsLocale: 'en' | 'ru' | 'es' =
    locale === 'ru' ? 'ru' : locale === 'es' ? 'es' : 'en';

  const filteredModes = useMemo(() => {
    if (kidsSimpleView) {
      return filterGameModesForKids(orderedModes, false);
    }
    if (categoryFilter === 'all') return orderedModes;
    return orderedModes.filter((mode) => mode.category === categoryFilter);
  }, [categoryFilter, kidsSimpleView, orderedModes]);

  if (meowboundFlagOn && showMeowbound) {
    return (
      <Suspense fallback={<Skeleton variant="card" count={2} />}>
        <MeowboundView progress={progress} onBack={() => setShowMeowbound(false)} />
      </Suspense>
    );
  }

  return (
      <m.div
        data-testid="games-hub-view"
        data-kids-mode={kidsSimpleView ? 'true' : 'false'}
        {...QUIET_VIEW_PRESET}
        className="max-w-5xl mx-auto space-y-4 sm:space-y-5"
      >
        {/* Header & Interactive Category Filter Card */}
        <section
          data-testid="games-header-card"
          className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] px-4 sm:px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3.5 sm:gap-4 shadow-xs"
        >
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2">
              <Gamepad2 className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-[var(--text-primary)]">
                {t('games.title')}
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-[var(--text-muted)] max-w-2xl leading-relaxed">
              {kidsSimpleView ? t('games.kids.subtitle') : t('games.subtitle')}
            </p>
          </div>

          {kidsMode ? (
            <div className="flex items-center gap-2 self-start md:self-auto shrink-0">
              <button
                type="button"
                data-testid="games-kids-toggle-all"
                onClick={() => {
                  setShowAllKidsGames((prev) => !prev);
                  setCategoryFilter('all');
                }}
                className="h-9 px-3.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs font-bold text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center justify-center whitespace-nowrap shrink-0 transition-colors"
              >
                {showAllKidsGames ? t('games.kids.showLess') : t('games.kids.showAll')}
              </button>
            </div>
          ) : null}

          {!kidsSimpleView && (
            <div
              role="region"
              aria-label={t('games.title')}
              className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[var(--surface-muted)] border border-slate-200 dark:border-[var(--border-hairline)] self-start md:self-auto overflow-x-auto no-scrollbar max-w-full shrink-0"
            >
              {GAME_MODE_CATEGORIES.map((cat) => {
                const active = categoryFilter === cat.id;
                const filterLabel =
                  cat.id === 'all'
                    ? t('games.filter.all')
                    : cat.id === 'worlds'
                      ? t('games.filter.worlds')
                      : cat.id === 'speaking'
                        ? t('games.filter.speaking')
                        : cat.id === 'labs'
                          ? t('games.filter.labs')
                          : t('games.filter.challenges');
                return (
                  <button
                    key={cat.id}
                    type="button"
                    data-testid={`games-filter-${cat.id}`}
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`h-9 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center leading-none whitespace-nowrap shrink-0 box-border transition-colors ${
                      active
                        ? 'bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] shadow-xs'
                        : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {filterLabel}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Daily Game Spotlight Loop */}
        {!kidsSimpleView && (
        <section
          data-testid="games-daily-spotlight"
          className="rounded-2xl border border-amber-200 dark:border-amber-500/40 bg-amber-50/75 dark:bg-[#231d12] px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
        <div className="flex items-center gap-3 min-w-0">
          <GameModePortrait3D
            modeId={dailySpotlight.mode.id}
            sizeClassName="w-12 h-12 rounded-xl"
            iconClassName="w-5 h-5"
            hovered={hoveredModeId === dailySpotlight.mode.id}
            reducedMotion={progress.reducedMotion}
          />
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300 whitespace-nowrap shrink-0">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>{t('games.spotlightBadge')}</span>
              </span>
              <span className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">
                {dailySpotlight.mode.title}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] leading-snug">
              {dailySpotlight.claimed
                ? t('games.spotlightDone')
                : t('games.spotlightGoal', {
                    mode: dailySpotlight.mode.title,
                    xp: dailySpotlight.xpReward,
                    coins: dailySpotlight.coinReward,
                  })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
          <span
            data-testid="games-spotlight-status"
            className={`h-9 px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 tabular-nums ${
              dailySpotlight.claimed
                ? 'border-emerald-300 dark:border-emerald-600/50 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300'
                : 'border-amber-300 dark:border-amber-500/45 bg-white dark:bg-[var(--surface-card)] text-amber-900 dark:text-amber-200'
            }`}
          >
            {dailySpotlight.claimed ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : (
              <Coins className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            )}
            <span>
              {dailySpotlight.claimed
                ? t('games.spotlightReward', {
                    xp: dailySpotlight.xpReward,
                    coins: dailySpotlight.coinReward,
                  })
                : t('games.spotlightReward', {
                    xp: dailySpotlight.xpReward,
                    coins: dailySpotlight.coinReward,
                  })}
            </span>
          </span>

          <button
            type="button"
            data-testid="games-spotlight-play"
            onClick={() => onSelectMode(dailySpotlight.mode.id)}
            className="h-9 px-3.5 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1 leading-none whitespace-nowrap shrink-0 box-border transition-colors"
          >
            <span>{t('common.open')}</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      </section>
        )}

      {/* Optional feature-flagged Meowbound P0 entry (hidden by default when flag is off) */}
      {meowboundFlagOn && (
        <section
          data-testid="games-meowbound-entry"
          className="rounded-2xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 p-4 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Sparkles className="w-5 h-5 text-emerald-600 shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-bold text-[var(--text-primary)]">{t('meowbound.title')}</p>
              <p className="text-xs text-[var(--text-muted)]">{t('meowbound.subtitle')}</p>
            </div>
          </div>
          <button
            type="button"
            data-testid="games-open-meowbound-btn"
            onClick={() => setShowMeowbound(true)}
            className="h-10 px-4 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center leading-none whitespace-nowrap shrink-0 box-border"
          >
            {t('common.open')}
          </button>
        </section>
      )}

      {/* App Store-Style Mode Directory Grid */}
      <section
        aria-label="Available Catenglish game modes"
        data-testid="games-hub-grid"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
      >
        {filteredModes.map((mode) => {
          const progressText = getGameModeProgressSummary(mode.id, progress);
          const isBestMatch =
            Boolean(progress.onboardingConfirmed) && recommendedIds.has(mode.id);
          const kidsCopy = kidsSimpleView ? getKidsGameCopy(mode.id, kidsLocale) : null;

          return (
            <article
              key={mode.id}
              data-testid={`games-card-${mode.id}`}
              onMouseEnter={() => setHoveredModeId(mode.id)}
              onMouseLeave={() => setHoveredModeId((curr) => (curr === mode.id ? null : curr))}
              onFocus={() => setHoveredModeId(mode.id)}
              onBlur={() => setHoveredModeId((curr) => (curr === mode.id ? null : curr))}
              className="rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] p-5 flex flex-col justify-between gap-4 hover:border-emerald-400 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-start gap-3.5">
                  <GameModePortrait3D
                    modeId={mode.id}
                    sizeClassName={kidsSimpleView ? 'w-20 h-20 rounded-2xl' : 'w-16 h-16 rounded-2xl'}
                    iconClassName={kidsSimpleView ? 'w-8 h-8' : 'w-7 h-7'}
                    hovered={hoveredModeId === mode.id}
                    reducedMotion={progress.reducedMotion}
                  />

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h2
                        className={`font-display font-bold text-slate-900 dark:text-[var(--text-primary)] truncate ${
                          kidsSimpleView ? 'text-xl' : 'text-lg'
                        }`}
                      >
                        {kidsCopy?.title ?? mode.title}
                      </h2>
                    </div>

                    {!kidsSimpleView && (
                      <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                        {isBestMatch && (
                          <>
                            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                              {t('games.bestMatch')}
                            </span>
                            <span aria-hidden="true">·</span>
                          </>
                        )}
                        <span className="font-semibold text-slate-700 dark:text-[var(--text-secondary)]">{mode.levelRange}</span>
                        <span aria-hidden="true">·</span>
                        <span>{mode.categoryLabel}</span>
                      </p>
                    )}
                  </div>
                </div>

                <p className={kidsSimpleView ? 'text-base font-medium text-slate-700 dark:text-[var(--text-secondary)] leading-snug' : 'text-sm text-slate-600 dark:text-[var(--text-muted)] leading-snug line-clamp-2'}>
                  {kidsCopy?.tagline ?? mode.tagline}
                </p>
              </div>

              <div
                className={
                  kidsSimpleView
                    ? 'pt-3 border-t border-slate-100 dark:border-[var(--border-subtle)]'
                    : 'pt-3 border-t border-slate-100 dark:border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5'
                }
              >
                {!kidsSimpleView && (
                  <span className="text-xs font-medium text-slate-500 dark:text-[var(--text-muted)] tabular-nums truncate">
                    {progressText}
                  </span>
                )}

                <button
                  type="button"
                  data-testid={`games-open-${mode.id}`}
                  onClick={() => onSelectMode(mode.id)}
                  className={`rounded-xl hover:bg-emerald-700 text-white font-bold inline-flex items-center justify-center gap-1.5 leading-none whitespace-nowrap shrink-0 box-border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                    kidsSimpleView
                      ? 'w-full h-12 px-5 text-sm bg-emerald-600'
                      : 'w-full sm:w-auto h-10 px-4 text-xs bg-slate-900 dark:bg-emerald-600'
                  }`}
                >
                  <span>{kidsSimpleView ? t('games.kids.play') : t('common.open')}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </article>
          );
        })}
      </section>

      {onOpenLanding && (
        <div className="pt-2 flex justify-center md:hidden">
          <button
            type="button"
            data-testid="games-open-landing"
            onClick={onOpenLanding}
            className="h-10 px-4 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] text-xs font-semibold text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] inline-flex items-center justify-center leading-none whitespace-nowrap shrink-0 box-border transition-colors"
          >
            {t('nav.landingFull')}
          </button>
        </div>
      )}
    </m.div>
  );
};
