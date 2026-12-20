import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Backpack,
  CheckCircle2,
  ChevronDown,
  Compass,
  MapPin,
  Play,
  Star,
  Users,
} from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { GameModePortrait3D } from './GameModePortrait3D';
import {
  ALL_TOWN_HOTSPOTS,
  countSolvedTownHotspots,
  GRAND_WORLD_DISTRICTS,
  GRAND_WORLD_SPEC,
  TOWN_LEVEL_FILTERS,
  TOWN_LOCATIONS,
  TownCefrFilter,
  TownLocationId,
  TownLocationSpec,
} from '../engine/catTownWorld';

const LEVEL_BADGE_STYLES: Record<string, string> = {
  A1: 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-900 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700/80',
  'A1–A2': 'bg-teal-100 text-teal-900 border-teal-300',
  A2: 'bg-sky-100 dark:bg-sky-900/45 text-sky-900 dark:text-sky-300 border-sky-300',
  'A2–B1': 'bg-amber-100 dark:bg-amber-900/45 text-amber-900 dark:text-amber-300 border-amber-300 dark:border-amber-700/70',
  B1: 'bg-indigo-100 dark:bg-indigo-900/45 text-indigo-900 dark:text-indigo-300 border-indigo-300',
  'B1–B2': 'bg-violet-100 dark:bg-violet-900/45 text-violet-900 dark:text-violet-300 border-violet-300',
  'A1–B2': 'bg-emerald-900 text-[#6ED3A7] border-emerald-700',
  'A1–C2': 'bg-emerald-900 text-[#6ED3A7] border-emerald-700',
  B2: 'bg-slate-900 dark:bg-emerald-600 text-amber-300 border-slate-700',
};

const LAUNCHER_HIGHLIGHTS = [
  {
    id: 'districts',
    title: '7 Biomes + 4 CEFR Islands',
    description:
      'Explore the mainland districts, then board the ferry at Lighthouse Port to sail across Lantern Cove (A1–A2), Compass Atoll (B1), Mist Observatory (B2), and Aurora Citadel (C1–C2).',
    icon: Compass,
    accent: 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-400',
  },
  {
    id: 'bag-quests',
    title: 'Beacons, Quests & Sailor Gear',
    description:
      'Solve island challenges to illuminate crystal beacons, capture stumbles into spaced repetition, and unlock Harbor Sailor outfits.',
    icon: Backpack,
    accent: 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/70 text-amber-700 dark:text-amber-400',
  },
  {
    id: 'friends',
    title: 'Play Solo or With Friends',
    description:
      'Share a live room code or explore with a practice buddy for co-op meetups, emotes, and chat.',
    icon: Users,
    accent: 'bg-sky-50 dark:bg-sky-950/40 border-sky-200 dark:border-sky-800/70 text-sky-700 dark:text-sky-400',
  },
] as const;

interface MeowlandLauncherViewProps {
  guestNickname?: string;
  personaLabel: string;
  equippedCount: number;
  completedIds: string[];
  visitedIds: string[];
  thumbnails: Partial<Record<TownLocationId, string>>;
  levelFilter: TownCefrFilter;
  filteredLocations: TownLocationSpec[];
  onChangeLevelFilter: (filter: TownCefrFilter) => void;
  onPlayGrandWorld: () => void;
  onEnterLocation: (locId: TownLocationId) => void;
  onBackToGames?: () => void;
  reducedMotion?: boolean;
}

export const MeowlandLauncherView: React.FC<MeowlandLauncherViewProps> = ({
  guestNickname,
  personaLabel,
  equippedCount,
  completedIds,
  visitedIds,
  thumbnails,
  levelFilter,
  filteredLocations,
  onChangeLevelFilter,
  onPlayGrandWorld,
  onEnterLocation,
  onBackToGames,
  reducedMotion = false,
}) => {
  const { t } = useI18n();
  const [neighborhoodsOpen, setNeighborhoodsOpen] = useState(false);
  const [portraitHovered, setPortraitHovered] = useState(false);

  const visitedCount = TOWN_LOCATIONS.filter((l) => visitedIds.includes(l.id)).length;
  const grandSolvedCount = GRAND_WORLD_SPEC.hotspots.filter((h) =>
    completedIds.includes(h.id)
  ).length;
  const grandTotalCount = GRAND_WORLD_SPEC.hotspots.length;
  const grandThumb = thumbnails['grand-world'];
  const grandAllDone = grandSolvedCount === grandTotalCount && grandTotalCount > 0;
  const worldSolvedCount = countSolvedTownHotspots(completedIds);

  return (
    <div className="max-w-5xl mx-auto space-y-3 sm:space-y-5" data-testid="cat-town-view">
      {/* App Store-Style Showcase / Launcher Card */}
      <section
        data-testid="town-grand-world-hero"
        aria-label="Meowland Grand Open World"
        onMouseEnter={() => setPortraitHovered(true)}
        onMouseLeave={() => setPortraitHovered(false)}
        className="rounded-3xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] overflow-hidden shadow-xs grid grid-cols-1 lg:grid-cols-12"
      >
        {/* Integrated Card Top Header Strip */}
        <div className="lg:col-span-12 px-4 sm:px-6 lg:px-7 py-2.5 sm:py-3 border-b border-slate-100 dark:border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2.5">
          {onBackToGames ? (
            <button
              type="button"
              data-testid="town-back-games-btn"
              onClick={onBackToGames}
              className="min-h-[38px] px-2.5 py-1.5 -ml-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>{t('games.allGames')}</span>
            </button>
          ) : (
            <span aria-hidden="true" />
          )}

          <p className="text-xs font-medium text-slate-500 dark:text-[var(--text-muted)] tabular-nums">
            {guestNickname ? `${guestNickname} · ` : ''}
            {personaLabel}
            {equippedCount > 0 ? ` · ${equippedCount} equipped` : ''}
            {' · '}
            {t('games.worldTasksSolved', {
              solved: worldSolvedCount,
              total: ALL_TOWN_HOTSPOTS.length,
            })}
          </p>
        </div>

        <div className="lg:col-span-7 p-4 sm:p-6 lg:p-7 flex flex-col justify-between gap-4 sm:gap-5">
          <div className="space-y-3 sm:space-y-4">
            <div className="flex items-start gap-3 sm:gap-4">
              {/* Left Column: 3D Portrait + Short Mode Caption below it */}
              <div className="flex flex-col items-center shrink-0 w-16 sm:w-20 lg:w-24 gap-1 text-center">
                <GameModePortrait3D
                  modeId="town"
                  sizeClassName="w-16 h-16 sm:w-20 sm:h-20 lg:w-24 lg:h-24 rounded-2xl sm:rounded-3xl"
                  iconClassName="w-8 h-8 sm:w-9 sm:h-9 lg:w-10 lg:h-10"
                  hovered={portraitHovered}
                  reducedMotion={reducedMotion}
                />
                <span className="text-[10px] sm:text-[11px] font-semibold text-slate-500 dark:text-[var(--text-muted)] whitespace-nowrap">
                  3D Open World
                </span>
              </div>

              {/* Right Column: Title Row, Clamped Description, and Tight Metadata Chip Row */}
              <div className="min-w-0 flex-1 space-y-1.5 sm:space-y-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="font-display text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-slate-900 dark:text-[var(--text-primary)] whitespace-nowrap">
                    Meowland
                  </h1>
                  <span className="inline-flex items-center gap-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 px-2 py-0.5 text-xs font-bold text-amber-900 dark:text-amber-300 tabular-nums whitespace-nowrap shrink-0">
                    <span>4.9</span>
                    <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                  </span>
                  <span className="inline-flex items-center rounded-lg bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-800/70 px-2 py-0.5 font-mono text-xs font-bold text-emerald-800 dark:text-emerald-300 whitespace-nowrap shrink-0">
                    {GRAND_WORLD_SPEC.level}
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-slate-600 dark:text-[var(--text-muted)] leading-snug line-clamp-2">
                  Speak, walk, and sail from Lighthouse Port across a 3D archipelago of A1–C2 islands, sandy coves, and mountain peaks.
                </p>

                {/* Tight Metadata Chip Row with Icons */}
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-xs text-slate-600 dark:text-[var(--text-muted)] tabular-nums">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] whitespace-nowrap shrink-0 text-[11px] sm:text-xs font-medium">
                    <Compass className="w-3 h-3 text-emerald-600 shrink-0" />
                    <span>{GRAND_WORLD_DISTRICTS.length} Districts &amp; 4 Islands</span>
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] whitespace-nowrap shrink-0 text-[11px] sm:text-xs font-medium">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                    <span>{grandSolvedCount}/{grandTotalCount} Tasks</span>
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] whitespace-nowrap shrink-0 text-[11px] sm:text-xs font-medium">
                    <Users className="w-3 h-3 text-amber-600 shrink-0" />
                    <span>Ferry &amp; Voice</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Compact District Highlights: Single-row horizontal scroll on mobile with tighter gap */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 -mx-1 px-1">
              {GRAND_WORLD_DISTRICTS.map((d) => (
                <span
                  key={d.id}
                  className="px-2.5 py-0.5 rounded-md bg-slate-100/80 dark:bg-[var(--surface-muted)] border border-slate-200/80 dark:border-[var(--border-hairline)] text-[11px] sm:text-xs font-medium text-slate-700 dark:text-[var(--text-secondary)] whitespace-nowrap shrink-0"
                >
                  {d.shortName}
                </span>
              ))}
            </div>
          </div>

          {/* Primary PLAY CTA + Secondary Standalone Neighborhoods Toggle */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
            <button
              type="button"
              data-testid="town-enter-grand-world"
              onClick={onPlayGrandWorld}
              className="w-full sm:w-auto min-h-[46px] sm:min-h-[50px] px-8 py-2.5 sm:py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-base font-bold inline-flex items-center justify-center gap-2 shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 whitespace-nowrap shrink-0"
            >
              <Play className="w-4 h-4 fill-current shrink-0" />
              <span>{t('games.playNow')}</span>
            </button>

            <button
              type="button"
              data-testid="town-open-neighborhoods-btn"
              onClick={() => setNeighborhoodsOpen((v) => !v)}
              aria-expanded={neighborhoodsOpen}
              className="w-full sm:w-auto min-h-[46px] sm:min-h-[50px] px-5 py-2.5 sm:py-3 rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-slate-800 dark:text-[var(--text-primary)] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <MapPin className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <span>
                {t('games.standaloneWorldsCount', { count: TOWN_LOCATIONS.length })}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 dark:text-[var(--text-subtle)] transition-transform shrink-0 ${
                  neighborhoodsOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>
        </div>

        {/* 3D City Showcase Preview */}
        <div className="lg:col-span-5 relative aspect-[16/10] lg:aspect-auto lg:min-h-[290px] bg-[#eef5f1] dark:bg-[var(--stage-backdrop)] border-t lg:border-t-0 lg:border-l border-slate-100 dark:border-[var(--border-subtle)] overflow-hidden">
          {grandThumb ? (
            <img
              src={grandThumb}
              alt="Meowland Grand Open World 3D diorama preview"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
              <Compass className="w-9 h-9 text-emerald-600 mb-2" />
              <span className="text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)]">
                Meowland Grand Open World 3D City
              </span>
            </div>
          )}

          <span
            data-testid="town-grand-world-progress"
            className={`absolute top-3.5 right-3.5 px-2.5 py-1 rounded-lg text-[11px] font-bold tabular-nums inline-flex items-center gap-1 ${
              grandAllDone
                ? 'bg-emerald-600 text-white'
                : 'bg-white/95 dark:bg-[var(--stage-control-bg)] text-slate-800 dark:text-[var(--text-primary)] border border-slate-200 dark:border-[var(--border-hairline)]'
            }`}
          >
            {grandAllDone ? (
              <CheckCircle2 className="w-3 h-3" />
            ) : (
              <Award className="w-3 h-3 text-emerald-600" />
            )}
            {grandSolvedCount}/{grandTotalCount} solved
          </span>
        </div>
      </section>

      {/* 3 Compact Feature Highlights */}
      <section aria-label="Meowland highlights" className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {LAUNCHER_HIGHLIGHTS.map((item) => {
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

      {/* Collapsible Standalone Neighborhoods Drawer (tucked by default for zero clutter) */}
      {neighborhoodsOpen && (
        <section
          aria-label="Standalone 3D neighborhood worlds"
          className="rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] p-4 sm:p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-[var(--text-primary)]">
                Standalone CEFR Practice Worlds
              </h2>
              <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] tabular-nums">
                {visitedCount}/{TOWN_LOCATIONS.length} neighborhoods explored · showing{' '}
                {filteredLocations.length}
              </p>
            </div>

            <div
              className="flex flex-wrap items-center gap-1.5"
              role="region"
              aria-label="Filter Meowland locations by CEFR difficulty"
            >
              {TOWN_LEVEL_FILTERS.map((f) => {
                const active = levelFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    data-testid={`town-filter-${f.id}`}
                    onClick={() => onChangeLevelFilter(f.id)}
                    className={`min-h-[36px] px-3 py-1 rounded-xl border text-xs font-semibold whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                        : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            data-testid="town-location-grid"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {filteredLocations.map((loc) => {
              const solvedInLoc = loc.hotspots.filter((h) => completedIds.includes(h.id)).length;
              const totalInLoc = loc.hotspots.length;
              const allDone = solvedInLoc === totalInLoc && totalInLoc > 0;
              const thumb = thumbnails[loc.id];
              const isDarkScene = loc.atmosphere !== 'day';

              return (
                <button
                  key={loc.id}
                  type="button"
                  data-testid={`town-location-card-${loc.id}`}
                  onClick={() => onEnterLocation(loc.id)}
                  className="group text-left bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] hover:border-emerald-400 hover:shadow-md overflow-hidden flex flex-col transition-all"
                >
                  <div
                    className={`relative w-full aspect-[5/3] overflow-hidden border-b border-slate-100 dark:border-[var(--border-subtle)] ${
                      isDarkScene ? 'bg-slate-900' : 'bg-[#eef5f1] dark:bg-[var(--stage-backdrop)]'
                    }`}
                  >
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={`${loc.title} 3D diorama preview`}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center">
                        <MapPin
                          className={`w-7 h-7 mb-1.5 ${
                            isDarkScene ? 'text-amber-300' : 'text-emerald-600'
                          }`}
                        />
                        <span
                          className={`text-xs font-semibold ${
                            isDarkScene ? 'text-slate-200' : 'text-slate-700 dark:text-[var(--text-secondary)]'
                          }`}
                        >
                          {loc.shortName} 3D World
                        </span>
                      </div>
                    )}

                    <span
                      className={`absolute top-2.5 left-2.5 px-2 py-0.5 rounded-lg border text-[11px] font-bold tracking-wide shadow-xs ${
                        LEVEL_BADGE_STYLES[loc.level] ??
                        'bg-white dark:bg-[var(--surface-card)] text-slate-800 dark:text-[var(--text-primary)] border-slate-200 dark:border-[var(--border-hairline)]'
                      }`}
                    >
                      {loc.level}
                    </span>

                    <span
                      className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded-lg text-[11px] font-bold tabular-nums shadow-xs inline-flex items-center gap-1 ${
                        allDone
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white/95 dark:bg-[var(--stage-control-bg)] text-slate-800 dark:text-[var(--text-primary)] border border-slate-200 dark:border-[var(--border-hairline)]'
                      }`}
                    >
                      {allDone && <CheckCircle2 className="w-3 h-3" />}
                      {solvedInLoc}/{totalInLoc} solved
                    </span>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-2.5">
                    <div className="space-y-1">
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-[var(--text-primary)] group-hover:text-emerald-800 transition-colors">
                        {loc.title}
                      </h3>
                      <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">{loc.focusLabel}</p>
                      <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] leading-relaxed line-clamp-2">
                        {loc.description}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-[var(--border-subtle)] flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] truncate">
                        {loc.grammarTags.slice(0, 3).join(' · ')}
                      </span>
                      <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 group-hover:translate-x-0.5 transition-transform inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                        Play
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
