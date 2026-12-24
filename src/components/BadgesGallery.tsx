import React, { useMemo, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { ArrowRight, CheckCircle2, Lock } from 'lucide-react';
import { BADGE_DEFINITIONS } from '../data/badges';
import {
  BadgeActionTarget,
  BadgeGalleryFilter,
  computeBadgesGalleryState,
  filterBadgesGalleryItems,
} from '../engine/badgesEngine';
import {
  QUIET_CANVAS_SAFE_CARD_PRESET,
  QUIET_PANEL_PRESET,
  QUIET_TAB_INDICATOR_TRANSITION,
} from '../engine/quietMotion';
import { UserProgress } from '../types/learning';
import { CatBadgeEmblem } from './CatBadgeEmblem';

interface BadgesGalleryProps {
  progress: UserProgress;
  onActionTarget?: (target: BadgeActionTarget) => void;
}

const FILTER_TABS: { id: BadgeGalleryFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'unlocked', label: 'Unlocked' },
  { id: 'explorer', label: 'Explorer' },
  { id: 'accuracy', label: 'Precision' },
  { id: 'streak', label: 'Routine' },
  { id: 'mastery', label: 'Mastery' },
];

export const BadgesGallery: React.FC<BadgesGalleryProps> = ({
  progress,
  onActionTarget,
}) => {
  const [filter, setFilter] = useState<BadgeGalleryFilter>('all');
  const [selectedBadgeId, setSelectedBadgeId] = useState<string>('early-bird');
  const [hoveredBadgeId, setHoveredBadgeId] = useState<string | null>(null);

  const gallery = useMemo(
    () => computeBadgesGalleryState(progress, BADGE_DEFINITIONS),
    [progress]
  );

  const visibleItems = useMemo(
    () => filterBadgesGalleryItems(gallery.items, filter),
    [gallery.items, filter]
  );

  const spotlightItem = useMemo(() => {
    const matchInVisible = visibleItems.find((i) => i.badge.id === selectedBadgeId);
    if (matchInVisible) return matchInVisible;
    const matchAll = gallery.items.find((i) => i.badge.id === selectedBadgeId);
    return visibleItems[0] ?? matchAll ?? gallery.items[0];
  }, [visibleItems, gallery.items, selectedBadgeId]);

  return (
    <section
      aria-labelledby="badges-gallery-heading"
      data-testid="badges-gallery"
      className="space-y-4 pt-2 scroll-mt-20"
    >
      {/* Header + Filter Bar */}
      <div className="flex flex-col gap-3">
        <div className="min-w-0">
          <h2
            id="badges-gallery-heading"
            className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-[var(--text-primary)]"
          >
            Cat Badges Gallery
          </h2>
          <p
            data-testid="badges-gallery-summary"
            className="text-xs sm:text-sm text-slate-600 dark:text-[var(--text-muted)] mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums"
          >
            <span>
              <strong className="font-semibold text-slate-900 dark:text-[var(--text-primary)]">
                {gallery.totalUnlocked} / {gallery.totalBadges}
              </strong>{' '}
              unlocked
            </span>
            <span aria-hidden="true">·</span>
            <span>{gallery.completionPercent}% collected</span>
            {gallery.nextClosestBadge && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  Next up: {gallery.nextClosestBadge.badge.title} (
                  {gallery.nextClosestBadge.progressText})
                </span>
              </>
            )}
          </p>
        </div>

        {/* Category / Status Filter Control */}
        <div
          role="group"
          aria-label="Filter badges"
          className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-[var(--surface-muted)] rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] self-start max-w-full"
        >
          {FILTER_TABS.map((tab) => {
            const active = filter === tab.id;
            const count = gallery.countsByFilter[tab.id];
            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`badges-filter-${tab.id}`}
                onClick={() => setFilter(tab.id)}
                aria-pressed={active}
                className={`relative min-h-[34px] px-2.5 sm:px-3 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  active
                    ? 'text-slate-900 dark:text-[var(--text-primary)]'
                    : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
                }`}
              >
                {active && (
                  <m.span
                    layoutId="badges-active-filter-pill"
                    transition={QUIET_TAB_INDICATOR_TRANSITION}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-lg bg-white dark:bg-[var(--surface-card)] shadow-sm"
                  />
                )}
                <span className="relative z-10">
                  {tab.label} ({count})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Focused Badge Spotlight Panel */}
      {spotlightItem && (
        <div
          data-testid="badge-spotlight"
          className="bg-white dark:bg-[var(--surface-card)] rounded-3xl border border-slate-200/70 shadow-xs p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <CatBadgeEmblem
              badgeId={spotlightItem.badge.id}
              unlocked={spotlightItem.unlocked}
              size="lg"
              interactive={true}
              reducedMotion={progress.reducedMotion}
              staticSceneMode={progress.staticSceneMode}
            />

            <AnimatePresence mode="wait" initial={false}>
              <m.div
                key={spotlightItem.badge.id}
                {...QUIET_PANEL_PRESET}
                className="min-w-0 space-y-1.5"
              >
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                  <span className="font-semibold text-slate-500 dark:text-[var(--text-muted)] whitespace-nowrap">
                    {spotlightItem.categoryLabel}
                  </span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap ${
                      spotlightItem.unlocked ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-[var(--text-muted)]'
                    }`}
                  >
                    {spotlightItem.unlocked ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Unlocked
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        Locked
                      </>
                    )}
                  </span>
                  <span className="text-slate-600 dark:text-[var(--text-muted)] tabular-nums font-medium whitespace-nowrap">
                    ({spotlightItem.progressText})
                  </span>
                </div>

                <h3
                  data-testid="badge-spotlight-title"
                  className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-[var(--text-primary)]"
                >
                  {spotlightItem.badge.title}
                </h3>

                <p className="text-xs sm:text-sm text-slate-600 dark:text-[var(--text-muted)] leading-relaxed max-w-2xl">
                  {spotlightItem.unlocked
                    ? spotlightItem.catStory
                    : spotlightItem.unlockRequirement}
                </p>

                <div className="pt-1 max-w-md">
                  <div className="h-1.5 bg-slate-100 dark:bg-[var(--surface-muted)] rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        spotlightItem.unlocked ? 'bg-emerald-500' : 'bg-[#6ED3A7]'
                      }`}
                      style={{ width: `${spotlightItem.progressPercent}%` }}
                    />
                  </div>
                </div>
              </m.div>
            </AnimatePresence>
          </div>

          {onActionTarget && (
            <button
              type="button"
              data-testid="badge-spotlight-cta"
              onClick={() => onActionTarget(spotlightItem.ctaTarget)}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-900 dark:text-[var(--text-primary)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-center transition-colors"
            >
              <span>{spotlightItem.ctaLabel}</span>
              <ArrowRight className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
            </button>
          )}
        </div>
      )}

      {/* Badge Tiles Grid */}
      {visibleItems.length === 0 ? (
        <div
          data-testid="badges-empty-filter"
          className="bg-white dark:bg-[var(--surface-card)] rounded-3xl border border-slate-200/70 shadow-xs p-5 text-center space-y-2"
        >
          <p className="font-display text-base font-bold text-slate-900 dark:text-[var(--text-primary)]">
            No unlocked badges yet
          </p>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-[var(--text-muted)] max-w-md mx-auto">
            Complete your first lesson or answer 5 Spatial Quiz scenes at 80%+ accuracy to unlock your first cat medallion.
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              Show All
            </button>
          </div>
        </div>
      ) : (
        <div
          data-testid="badges-grid"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5"
        >
          {visibleItems.map((item) => {
            const isSelected = spotlightItem?.badge.id === item.badge.id;
            return (
              <m.button
                key={item.badge.id}
                type="button"
                data-testid={`badge-card-${item.badge.id}`}
                data-unlocked={item.unlocked ? 'true' : 'false'}
                {...QUIET_CANVAS_SAFE_CARD_PRESET}
                onClick={() => setSelectedBadgeId(item.badge.id)}
                onMouseEnter={() => setHoveredBadgeId(item.badge.id)}
                onMouseLeave={() =>
                  setHoveredBadgeId((cur) => (cur === item.badge.id ? null : cur))
                }
                aria-pressed={isSelected}
                className={`text-left rounded-3xl border p-3.5 flex flex-col justify-between gap-2 transition-colors ${
                  isSelected
                    ? 'bg-emerald-50/35 dark:bg-[#122420] border-emerald-400/70 dark:border-emerald-500/70 ring-1 ring-emerald-500/20 shadow-sm'
                    : item.unlocked
                      ? 'bg-white dark:bg-[#161e24] border-slate-200/70 dark:border-white/10 shadow-xs hover:border-slate-300/80 dark:hover:border-white/20 hover:shadow-sm'
                      : 'bg-slate-50/90 dark:bg-[#1a232b] border-slate-200/60 dark:border-white/10 shadow-xs hover:border-slate-300/75 dark:hover:border-white/20'
                }`}
              >
                {/* Compact 1-row Header: Category + Status */}
                <div className="flex items-center justify-between gap-2 w-full min-w-0">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-[var(--text-muted)] truncate">
                    {item.categoryLabel}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                      item.unlocked ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-600 dark:text-[var(--text-muted)]'
                    }`}
                  >
                    {item.unlocked ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Earned
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        Locked
                      </>
                    )}
                  </span>
                </div>

                {/* Tight Medallion + Title + Description lockup */}
                <div className="flex items-center gap-2.5 min-w-0">
                  <CatBadgeEmblem
                    badgeId={item.badge.id}
                    unlocked={item.unlocked}
                    size="md"
                    hovered={hoveredBadgeId === item.badge.id}
                    reducedMotion={progress.reducedMotion}
                    staticSceneMode={progress.staticSceneMode}
                  />
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-display text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] leading-tight">
                      {item.badge.title}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] line-clamp-2 leading-snug">
                      {item.badge.description}
                    </p>
                  </div>
                </div>

                {/* Compact Progress Footer */}
                <div className="pt-1.5 border-t border-slate-100/80 dark:border-white/10 space-y-1">
                  <div className="flex items-center justify-between text-[11px] tabular-nums">
                    <span className="text-slate-600 dark:text-[var(--text-muted)] truncate">{item.progressText}</span>
                    <span className="font-semibold text-slate-700 dark:text-[var(--text-secondary)] shrink-0 ml-1">
                      {item.progressPercent}%
                    </span>
                  </div>
                  <div className="h-1.5 bg-slate-200/75 dark:bg-[#24303a] rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        item.unlocked ? 'bg-emerald-500' : 'bg-[#6ED3A7]'
                      }`}
                      style={{ width: `${item.progressPercent}%` }}
                    />
                  </div>
                </div>
              </m.button>
            );
          })}
        </div>
      )}
    </section>
  );
};
