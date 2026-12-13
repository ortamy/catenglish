import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  Backpack,
  Cat,
  CheckCircle2,
  ChevronDown,
  Coins,
  Compass,
  MapPin,
  Play,
  ShoppingBag,
  Star,
  Users,
} from 'lucide-react';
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
  A1: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  'A1–A2': 'bg-teal-100 text-teal-900 border-teal-300',
  A2: 'bg-sky-100 text-sky-900 border-sky-300',
  'A2–B1': 'bg-amber-100 text-amber-900 border-amber-300',
  B1: 'bg-indigo-100 text-indigo-900 border-indigo-300',
  'B1–B2': 'bg-violet-100 text-violet-900 border-violet-300',
  'A1–B2': 'bg-emerald-900 text-[#6ED3A7] border-emerald-700',
  'A1–C2': 'bg-emerald-900 text-[#6ED3A7] border-emerald-700',
  B2: 'bg-slate-900 text-amber-300 border-slate-700',
};

const LAUNCHER_HIGHLIGHTS = [
  {
    id: 'districts',
    title: '7 Districts & Biomes',
    description:
      'Explore Fountain Plaza, Cat Café, Sunny Park, Harbor Market, Library, Emerald Cove sea & lighthouse, and Pine Peaks mountains.',
    icon: Compass,
    accent: 'bg-emerald-50 border-emerald-200 text-emerald-700',
  },
  {
    id: 'bag-quests',
    title: 'Bag, Props & A1–C2 Quests',
    description:
      'Collect paw tools, place blankets or signs, and solve curriculum-linked English city missions.',
    icon: Backpack,
    accent: 'bg-amber-50 border-amber-200 text-amber-700',
  },
  {
    id: 'friends',
    title: 'Play Solo or With Friends',
    description:
      'Share a live room code or explore with a practice buddy for co-op meetups, emotes, and chat.',
    icon: Users,
    accent: 'bg-sky-50 border-sky-200 text-sky-700',
  },
] as const;

interface MeowlandLauncherViewProps {
  guestNickname?: string;
  coins: number;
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
  onMeow: () => void;
  onOpenOutfitShop: () => void;
  onBackToGames?: () => void;
}

export const MeowlandLauncherView: React.FC<MeowlandLauncherViewProps> = ({
  guestNickname,
  coins,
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
  onMeow,
  onOpenOutfitShop,
  onBackToGames,
}) => {
  const [neighborhoodsOpen, setNeighborhoodsOpen] = useState(false);

  const visitedCount = TOWN_LOCATIONS.filter((l) => visitedIds.includes(l.id)).length;
  const grandSolvedCount = GRAND_WORLD_SPEC.hotspots.filter((h) =>
    completedIds.includes(h.id)
  ).length;
  const grandTotalCount = GRAND_WORLD_SPEC.hotspots.length;
  const grandThumb = thumbnails['grand-world'];
  const grandAllDone = grandSolvedCount === grandTotalCount && grandTotalCount > 0;

  return (
    <div className="max-w-5xl mx-auto space-y-5" data-testid="cat-town-view">
      {/* Compact Storefront Utility Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="flex flex-wrap items-center gap-3">
          {onBackToGames && (
            <button
              type="button"
              data-testid="town-back-games-btn"
              onClick={onBackToGames}
              className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ArrowRight className="w-3.5 h-3.5 rotate-180 shrink-0" />
              <span>All Games</span>
            </button>
          )}
          <p className="text-xs font-medium text-slate-500 tabular-nums">
            {guestNickname ? `${guestNickname} · ` : ''}
            {personaLabel}
            {equippedCount > 0 ? ` · ${equippedCount} equipped` : ''}
            {' · '}
            {countSolvedTownHotspots(completedIds)}/{ALL_TOWN_HOTSPOTS.length} world tasks solved
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            data-testid="town-coin-balance"
            className="min-h-[38px] px-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-900 tabular-nums inline-flex items-center gap-1.5"
          >
            <Coins className="w-3.5 h-3.5 text-amber-600" />
            {coins}
          </span>

          <button
            type="button"
            data-testid="town-meow-btn"
            onClick={onMeow}
            className="min-h-[38px] px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Cat className="w-3.5 h-3.5 text-emerald-700" />
            Meow
          </button>

          <button
            type="button"
            data-testid="town-open-shop"
            onClick={onOpenOutfitShop}
            className="min-h-[38px] px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-[#6ED3A7]" />
            Outfit Shop
          </button>
        </div>
      </div>

      {/* App Store-Style Showcase / Launcher Card */}
      <section
        data-testid="town-grand-world-hero"
        aria-label="Meowland Grand Open World"
        className="rounded-3xl border border-slate-200 bg-white overflow-hidden shadow-xs grid grid-cols-1 lg:grid-cols-12"
      >
        <div className="lg:col-span-7 p-5 sm:p-7 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-start gap-4">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white flex items-center justify-center shrink-0 shadow-sm">
                <Compass className="w-8 h-8 sm:w-10 sm:h-10" />
              </div>

              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                    {GRAND_WORLD_SPEC.title}
                  </h1>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 border border-amber-200 px-2 py-0.5 text-xs font-bold text-amber-900 tabular-nums">
                    <span>4.9</span>
                    <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                  </span>
                  <span className="inline-flex items-center rounded-lg bg-emerald-50 border border-emerald-200 px-2 py-0.5 font-mono text-xs font-bold text-emerald-800">
                    {GRAND_WORLD_SPEC.level}
                  </span>
                </div>

                <p className="text-sm sm:text-base text-slate-600 leading-snug">
                  Speak, walk, and interact across a living 3D city, sandy beach &amp; lighthouse seafront, and mountain peaks.
                </p>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 tabular-nums">
                  <span>{GRAND_WORLD_DISTRICTS.length} Districts &amp; Biomes</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {grandSolvedCount}/{grandTotalCount} Tasks Solved
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Voice &amp; Touch Ready</span>
                </div>
              </div>
            </div>

            {/* Compact District Highlights (clean un-pill boxes) */}
            <div className="flex flex-wrap items-center gap-1.5">
              {GRAND_WORLD_DISTRICTS.map((d) => (
                <span
                  key={d.id}
                  className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700"
                >
                  {d.shortName}
                </span>
              ))}
            </div>
          </div>

          {/* Primary PLAY CTA + Secondary Standalone Neighborhoods Toggle */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
            <button
              type="button"
              data-testid="town-enter-grand-world"
              onClick={onPlayGrandWorld}
              className="w-full sm:w-auto min-h-[50px] px-8 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-base font-bold inline-flex items-center justify-center gap-2 shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current shrink-0" />
              <span>PLAY</span>
            </button>

            <button
              type="button"
              data-testid="town-open-neighborhoods-btn"
              onClick={() => setNeighborhoodsOpen((v) => !v)}
              aria-expanded={neighborhoodsOpen}
              className="w-full sm:w-auto min-h-[50px] px-5 py-3 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <MapPin className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>
                Standalone Worlds ({TOWN_LOCATIONS.length})
              </span>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 transition-transform shrink-0 ${
                  neighborhoodsOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>
        </div>

        {/* 3D City Showcase Preview */}
        <div className="lg:col-span-5 relative aspect-[16/10] lg:aspect-auto lg:min-h-[290px] bg-[#eef5f1] border-t lg:border-t-0 lg:border-l border-slate-100 overflow-hidden">
          {grandThumb ? (
            <img
              src={grandThumb}
              alt="Meowland Grand Open World 3D diorama preview"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
              <Compass className="w-9 h-9 text-emerald-600 mb-2" />
              <span className="text-xs font-semibold text-slate-700">
                Meowland Grand Open World 3D City
              </span>
            </div>
          )}

          <span
            data-testid="town-grand-world-progress"
            className={`absolute top-3.5 right-3.5 px-2.5 py-1 rounded-lg text-[11px] font-bold tabular-nums inline-flex items-center gap-1 ${
              grandAllDone
                ? 'bg-emerald-600 text-white'
                : 'bg-white/95 text-slate-800 border border-slate-200'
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

      {/* Collapsible Standalone Neighborhoods Drawer (tucked by default for zero clutter) */}
      {neighborhoodsOpen && (
        <section
          aria-label="Standalone 3D neighborhood worlds"
          className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Standalone CEFR Practice Worlds
              </h2>
              <p className="text-xs text-slate-500 tabular-nums">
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
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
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
                  className="group text-left bg-white rounded-2xl border border-slate-200 hover:border-emerald-400 hover:shadow-md overflow-hidden flex flex-col transition-all"
                >
                  <div
                    className={`relative w-full aspect-[5/3] overflow-hidden border-b border-slate-100 ${
                      isDarkScene ? 'bg-slate-900' : 'bg-[#eef5f1]'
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
                            isDarkScene ? 'text-slate-200' : 'text-slate-700'
                          }`}
                        >
                          {loc.shortName} 3D World
                        </span>
                      </div>
                    )}

                    <span
                      className={`absolute top-2.5 left-2.5 px-2 py-0.5 rounded-lg border text-[11px] font-bold tracking-wide shadow-xs ${
                        LEVEL_BADGE_STYLES[loc.level] ??
                        'bg-white text-slate-800 border-slate-200'
                      }`}
                    >
                      {loc.level}
                    </span>

                    <span
                      className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded-lg text-[11px] font-bold tabular-nums shadow-xs inline-flex items-center gap-1 ${
                        allDone
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white/95 text-slate-800 border border-slate-200'
                      }`}
                    >
                      {allDone && <CheckCircle2 className="w-3 h-3" />}
                      {solvedInLoc}/{totalInLoc} solved
                    </span>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-2.5">
                    <div className="space-y-1">
                      <h3 className="font-display text-base font-bold text-slate-900 group-hover:text-emerald-800 transition-colors">
                        {loc.title}
                      </h3>
                      <p className="text-xs font-semibold text-emerald-700">{loc.focusLabel}</p>
                      <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                        {loc.description}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-500 truncate">
                        {loc.grammarTags.slice(0, 3).join(' · ')}
                      </span>
                      <span className="text-xs font-bold text-emerald-700 group-hover:translate-x-0.5 transition-transform inline-flex items-center gap-1 whitespace-nowrap shrink-0">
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
