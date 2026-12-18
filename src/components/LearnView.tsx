import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  BookOpenText,
  CheckCircle2,
  Clapperboard,
  Clock,
  Filter,
  Layers,
  MapPin,
  Play,
  RotateCcw,
  Search,
  X,
  Zap,
} from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { peekCurriculumBundle, peekVocabDeckCatalog } from '../data/lazyDatasets';
import { VOCAB_CARD_SUMMARY_ENTRIES } from '../data/vocabCardIndex';
import { WORD_DETECTIVE_CASES } from '../data/wordDetectiveCases';
import {
  filterReadyLessons,
  filterRoadmapTopics,
  getCategoryGroupLabel,
  LEARN_CATEGORY_OPTIONS,
  LEARN_COMPLETION_OPTIONS,
  LearnCategoryFilter,
  LearnCompletionFilter,
  pickContinueLesson,
} from '../engine/learnFilter';
import { computeLevelFromXp, getTodayIso } from '../engine/progressEngine';
import { countDueStumbleItems } from '../engine/retentionEngine';
import { extractVocabularyDeck } from '../engine/vocabDeckEngine';
import { getWorldBridgesForLesson, WorldBridgeTarget } from '../engine/worldBridgeEngine';
import { StaticSceneFallback } from '../three/StaticSceneFallback';
import {
  CefrLevel,
  CurriculumTopicMeta,
  Lesson,
  UserProgress,
  VocabCardEntry,
} from '../types/learning';

export type CatalogFilter = 'all' | 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2' | 'roadmap';

interface LearnViewProps {
  lessons: Lesson[];
  roadmap: CurriculumTopicMeta[];
  progress: UserProgress;
  vocabCatalog?: VocabCardEntry[];
  requestedFilter?: { filter: CatalogFilter; nonce: number } | null;
  onStartLesson: (lesson: Lesson) => void;
  onOpenDetective: () => void;
  onOpenVocabDeck: () => void;
  onOpenDictionary?: (query?: string) => void;
  onOpenQuickSession?: () => void;
  onOpenWorldBridge?: (target: WorldBridgeTarget) => void;
}

export const LearnView: React.FC<LearnViewProps> = ({
  lessons,
  roadmap,
  progress,
  vocabCatalog,
  requestedFilter,
  onStartLesson,
  onOpenDetective,
  onOpenVocabDeck,
  onOpenDictionary,
  onOpenQuickSession,
  onOpenWorldBridge,
}) => {
  const { t } = useI18n();
  const dueStumbleCount = useMemo(() => countDueStumbleItems(progress), [progress]);
  const [filter, setFilter] = useState<CatalogFilter>(requestedFilter?.filter ?? 'all');
  const [categoryFilter, setCategoryFilter] = useState<LearnCategoryFilter>('all');
  const [completionFilter, setCompletionFilter] = useState<LearnCompletionFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [roadmapLevel, setRoadmapLevel] = useState<CefrLevel | 'all'>('A1');
  const [selectedTopic, setSelectedTopic] = useState<CurriculumTopicMeta | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filterPopoverRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!requestedFilter) return;
    setFilter(requestedFilter.filter);
    setSelectedTopic(null);
    if (requestedFilter.filter === 'roadmap') {
      setRoadmapLevel('all');
    }
  }, [requestedFilter]);

  useEffect(() => {
    if (!filtersOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        filterPopoverRef.current &&
        !filterPopoverRef.current.contains(event.target as Node)
      ) {
        setFiltersOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setFiltersOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [filtersOpen]);

  const levelInfo = computeLevelFromXp(progress.xp);
  const resolvedVocabCatalog =
    vocabCatalog ?? peekVocabDeckCatalog() ?? VOCAB_CARD_SUMMARY_ENTRIES;
  const vocabStats = useMemo(
    () => extractVocabularyDeck(progress, resolvedVocabCatalog, getTodayIso()).stats,
    [progress, resolvedVocabCatalog]
  );
  const dailyPercent = Math.min(
    100,
    Math.round((progress.todayXp / Math.max(1, progress.dailyGoalXp)) * 100)
  );
  const completedCount = Object.keys(progress.lessonRecords).length;
  const completedPercent = Math.round(
    (completedCount / Math.max(1, lessons.length)) * 100
  );

  const continueTarget = useMemo(
    () => pickContinueLesson(lessons, progress.lessonRecords),
    [lessons, progress.lessonRecords]
  );

  const continueWorldBridges = useMemo(
    () => getWorldBridgesForLesson(continueTarget.lesson),
    [continueTarget.lesson]
  );

  const dueLessons = useMemo(
    () => lessons.filter((l) => progress.lessonRecords[l.id]?.needsReview),
    [lessons, progress.lessonRecords]
  );

  const hasSearch = searchQuery.trim().length > 0;
  const activeFilterCount =
    (filter !== 'all' ? 1 : 0) +
    (categoryFilter !== 'all' ? 1 : 0) +
    (filter !== 'roadmap' && completionFilter !== 'all' ? 1 : 0);

  const filteredLessons = useMemo(() => {
    const level = filter === 'all' || filter === 'roadmap' ? 'all' : filter;
    return filterReadyLessons(lessons, {
      level,
      category: categoryFilter,
      completionStatus: completionFilter,
      lessonRecords: progress.lessonRecords,
      query: searchQuery,
    });
  }, [
    lessons,
    filter,
    categoryFilter,
    completionFilter,
    progress.lessonRecords,
    searchQuery,
  ]);

  const matchingComingSoonFromSearch = useMemo(() => {
    if (!hasSearch || filter === 'roadmap' || completionFilter !== 'all') return [];
    const level = filter === 'all' ? 'all' : filter;
    return filterRoadmapTopics(roadmap, {
      level,
      category: categoryFilter,
      query: searchQuery,
      status: 'coming-soon',
    });
  }, [roadmap, filter, categoryFilter, completionFilter, searchQuery, hasSearch]);

  const filteredRoadmapAllLevels = useMemo(
    () =>
      filterRoadmapTopics(roadmap, {
        level: 'all',
        category: categoryFilter,
        query: searchQuery,
      }),
    [roadmap, categoryFilter, searchQuery]
  );

  const roadmapByLevel = useMemo(() => {
    if (roadmapLevel === 'all') return filteredRoadmapAllLevels;
    return filteredRoadmapAllLevels.filter((t) => t.estimatedLevel === roadmapLevel);
  }, [filteredRoadmapAllLevels, roadmapLevel]);

  const clearFacetFilters = () => {
    setCategoryFilter('all');
    setCompletionFilter('all');
    setFilter('all');
  };

  const resetLessonFilters = () => {
    setSearchQuery('');
    setCategoryFilter('all');
    setCompletionFilter('all');
    if (filter !== 'roadmap') {
      setFilter('all');
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFiltersOpen(false);
    if (filter === 'roadmap' && searchQuery.trim().length > 0) {
      setRoadmapLevel('all');
    }
    searchInputRef.current?.focus();
  };

  const resultCountLabel =
    filter === 'roadmap'
      ? `${filteredRoadmapAllLevels.length} roadmap topics`
      : `${filteredLessons.length} ${
          filteredLessons.length === 1 ? 'lesson' : 'lessons'
        }${
          matchingComingSoonFromSearch.length > 0
            ? ` · ${matchingComingSoonFromSearch.length} roadmap`
            : ''
        }`;

  const continueVerb =
    continueTarget.mode === 'start'
      ? 'Start'
      : continueTarget.mode === 'review'
        ? 'Review'
        : 'Continue';

  return (
    <div data-testid="lessons-directory-view" className="space-y-4">
      {/* Full-Width Continue Learning Banner */}
      <section
        data-testid="lessons-continue-banner"
        className="bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-5">
          <div className="min-w-0 flex-1 space-y-2 sm:space-y-2.5">
            <div className="flex flex-wrap items-center gap-x-2.5 sm:gap-x-3 gap-y-1 text-xs font-medium text-slate-600 tabular-nums">
              <span className="font-semibold text-slate-900">
                {completedCount}/{lessons.length} lessons ({completedPercent}%)
              </span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span>
                Rank {levelInfo.level}
              </span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="text-emerald-700 font-semibold">
                {progress.todayXp}/{progress.dailyGoalXp} XP today ({dailyPercent}%)
              </span>
            </div>

            <div className="space-y-1">
              <h1 className="font-display text-xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Continue Learning
              </h1>

              <p className="hidden sm:block text-sm text-slate-600 max-w-2xl">
                Browse all {lessons.length} interactive 3D cat lessons across A1–C2. Click any lesson card to launch its live 3D scene and exercises.
              </p>
            </div>

            {/* Daily XP Progress Bar */}
            <div className="max-w-md">
              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#6ED3A7] transition-all duration-300"
                  style={{ width: `${dailyPercent}%` }}
                />
              </div>
            </div>

            {/* Secondary Quick-Access Actions (left side, below subtitle & progress bar) */}
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2 pt-0.5">
              {dueLessons.length > 0 && (
                <button
                  type="button"
                  data-testid="lessons-due-review-btn"
                  onClick={() => onStartLesson(dueLessons[0])}
                  className="col-span-2 sm:col-span-1 w-full sm:w-auto min-h-[42px] sm:min-h-[40px] px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 hover:border-amber-400 text-amber-900 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                >
                  <AlertCircle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                  Review Due ({dueLessons.length})
                </button>
              )}

              <button
                type="button"
                data-testid="lessons-quick-detective-btn"
                onClick={onOpenDetective}
                className="w-full sm:w-auto min-h-[42px] sm:min-h-[40px] px-3 py-2 rounded-xl bg-[#e8f8f0] border border-emerald-200 hover:border-emerald-400 text-slate-900 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              >
                <Search className="w-3.5 h-3.5 text-emerald-800 shrink-0" />
                Sleuthpawy ({progress.solvedDetectiveIds.length}/{WORD_DETECTIVE_CASES.length})
              </button>

              <button
                type="button"
                data-testid="open-vocab-deck-btn"
                onClick={onOpenVocabDeck}
                className="w-full sm:w-auto min-h-[42px] sm:min-h-[40px] px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              >
                <Layers className="w-3.5 h-3.5 text-[#6ED3A7] shrink-0" />
                <span>
                  Vocab Deck ({vocabStats.dueCount}
                  {vocabStats.challengingCount > 0 ? ` · ${vocabStats.challengingCount} hard` : ''})
                </span>
              </button>

              {onOpenDictionary && (
                <button
                  type="button"
                  data-testid="learn-open-dictionary-btn"
                  onClick={() => onOpenDictionary()}
                  className="w-full sm:w-auto min-h-[42px] sm:min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 bg-white hover:border-emerald-400 hover:bg-emerald-50/40 text-slate-900 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                >
                  <BookOpenText className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span>{t('nav.dictionary')}</span>
                </button>
              )}

              {onOpenQuickSession && (
                <button
                  type="button"
                  data-testid="learn-quick-session-btn"
                  onClick={onOpenQuickSession}
                  className="w-full sm:w-auto min-h-[42px] sm:min-h-[40px] px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                >
                  <Zap className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {dueStumbleCount > 0
                      ? t('quickSession.ctaReviewDue', { count: dueStumbleCount })
                      : t('quickSession.ctaStart')}
                  </span>
                </button>
              )}

              {onOpenWorldBridge &&
                continueWorldBridges
                  .filter((b) => b.kind === 'town' || b.kind === 'cinema')
                  .slice(0, 2)
                  .map((bridge) => (
                    <button
                      key={bridge.id}
                      type="button"
                      data-testid={`lessons-bridge-${bridge.kind}`}
                      onClick={() => onOpenWorldBridge(bridge)}
                      className="w-full sm:w-auto min-h-[42px] sm:min-h-[40px] px-3 py-2 rounded-xl bg-white border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/40 text-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                    >
                      {bridge.kind === 'town' ? (
                        <MapPin className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                      ) : (
                        <Clapperboard className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                      )}
                      <span>
                        {bridge.kind === 'town'
                          ? `Meowland ${continueTarget.lesson.estimatedLevel}`
                          : `Cinema ${continueTarget.lesson.estimatedLevel}`}
                      </span>
                    </button>
                  ))}
            </div>
          </div>

          {/* Single Prominent Green Primary CTA on the Right */}
          <div className="flex items-center lg:justify-end shrink-0">
            <button
              type="button"
              data-testid="lessons-continue-cta"
              onClick={() => onStartLesson(continueTarget.lesson)}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-[48px] px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 shadow-xs"
            >
              <Play className="w-4 h-4 fill-current shrink-0" />
              <span className="truncate max-w-[260px] sm:max-w-[320px]">
                {continueVerb}: {continueTarget.lesson.title}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Search & Compact Funnel Filter Bar */}
      <section
        aria-label="Search and filter lessons"
        className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-3.5"
      >
        <form
          onSubmit={handleSearchSubmit}
          className="relative flex flex-col sm:flex-row sm:items-center gap-2.5"
        >
          {/* Search Input */}
          <div className="relative flex-1 min-w-0">
            <label htmlFor="curriculum-search" className="sr-only">
              Search lessons, grammar topics, tags, or vocabulary words
            </label>
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              id="curriculum-search"
              data-testid="curriculum-search-input"
              type="text"
              inputMode="search"
              value={searchQuery}
              onChange={(e) => {
                const next = e.target.value;
                setSearchQuery(next);
                if (filter === 'roadmap' && next.trim().length > 0) {
                  setRoadmapLevel('all');
                }
              }}
              placeholder="Search titles, grammar topics, tags, or words inside lessons..."
              className="w-full min-h-[44px] pl-10 pr-10 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 transition-colors"
            />
            {hasSearch && (
              <button
                type="button"
                data-testid="curriculum-search-clear-btn"
                onClick={() => {
                  setSearchQuery('');
                  searchInputRef.current?.focus();
                }}
                aria-label="Clear search query"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-200/60"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Right Controls: Funnel Filter Popover Trigger + Search Button */}
          <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
            <div ref={filterPopoverRef} className="flex-1 sm:flex-initial sm:relative">
              <button
                type="button"
                data-testid="lessons-filter-toggle-btn"
                aria-expanded={filtersOpen}
                aria-controls="lessons-filters-popover"
                onClick={() => setFiltersOpen((prev) => !prev)}
                className={`w-full sm:w-auto min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors ${
                  filtersOpen || activeFilterCount > 0
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900 hover:bg-emerald-100/70'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <Filter className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Filter</span>
                {activeFilterCount > 0 && (
                  <span
                    data-testid="lessons-filter-badge"
                    className="min-w-[20px] h-5 px-1.5 rounded-full bg-emerald-700 text-white text-[11px] font-bold tabular-nums inline-flex items-center justify-center"
                  >
                    {activeFilterCount}
                  </span>
                )}
              </button>

              {filtersOpen && (
                <div
                  id="lessons-filters-popover"
                  data-testid="lessons-filters-panel"
                  role="region"
                  aria-label="Lesson filters"
                  className="fixed inset-x-3 bottom-[calc(4rem+env(safe-area-inset-bottom))] sm:inset-x-auto sm:bottom-auto sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[460px] md:w-[520px] max-h-[72dvh] overflow-y-auto z-50 bg-white rounded-2xl border border-slate-200 shadow-2xl sm:shadow-xl p-4 sm:p-5 space-y-4"
                >
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <Filter className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                      <h2 className="font-display text-sm font-bold text-slate-900">
                        Filter Lessons
                      </h2>
                      {activeFilterCount > 0 && (
                        <span className="text-xs font-medium text-emerald-700 tabular-nums">
                          · {activeFilterCount} active
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {activeFilterCount > 0 && (
                        <button
                          type="button"
                          data-testid="popover-clear-filters-btn"
                          onClick={clearFacetFilters}
                          className="min-h-[40px] px-2.5 rounded-lg text-xs font-semibold text-emerald-800 hover:bg-emerald-50 inline-flex items-center gap-1 whitespace-nowrap"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Clear
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setFiltersOpen(false)}
                        aria-label="Close filters"
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* CEFR Level */}
                  <div className="space-y-1.5">
                    <span className="block text-xs font-semibold text-slate-700">
                      CEFR Level
                    </span>
                    <div
                      role="tablist"
                      aria-label="Filter lessons by estimated level"
                      className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-xl"
                    >
                      {(
                        [
                          { id: 'all', label: `All (${lessons.length})` },
                          { id: 'A1', label: 'A1' },
                          { id: 'A2', label: 'A2' },
                          { id: 'B1', label: 'B1' },
                          { id: 'B2', label: 'B2' },
                          { id: 'C1', label: 'C1' },
                          { id: 'C2', label: 'C2' },
                          { id: 'roadmap', label: `Roadmap (${roadmap.length})` },
                        ] as { id: CatalogFilter; label: string }[]
                      ).map((tab) => {
                        const active = filter === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            data-testid={`level-filter-${tab.id}`}
                            aria-selected={active}
                            onClick={() => setFilter(tab.id)}
                            className={`min-h-[40px] px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                              active
                                ? 'bg-white text-slate-900 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Lesson Type */}
                  <div className="space-y-1.5">
                    <span className="block text-xs font-semibold text-slate-700">
                      Lesson Type
                    </span>
                    <div
                      role="group"
                      aria-label="Filter by lesson type"
                      className="flex flex-wrap items-center gap-1.5"
                    >
                      {LEARN_CATEGORY_OPTIONS.map((opt) => {
                        const active = categoryFilter === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            data-testid={`category-filter-${opt.id}`}
                            aria-pressed={active}
                            onClick={() => {
                              setCategoryFilter(opt.id);
                              if (filter === 'roadmap' && opt.id !== 'all') {
                                setRoadmapLevel('all');
                              }
                            }}
                            className={`min-h-[40px] px-3 py-1 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                              active
                                ? 'bg-slate-900 border-slate-900 text-white'
                                : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Completion Status */}
                  {filter !== 'roadmap' && (
                    <div className="space-y-1.5">
                      <span className="block text-xs font-semibold text-slate-700">
                        Completion Status
                      </span>
                      <div
                        role="group"
                        aria-label="Filter by completion status"
                        className="flex flex-wrap items-center gap-1.5"
                      >
                        {LEARN_COMPLETION_OPTIONS.map((opt) => {
                          const active = completionFilter === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              data-testid={`completion-filter-${opt.id}`}
                              aria-pressed={active}
                              onClick={() => setCompletionFilter(opt.id)}
                              className={`min-h-[40px] px-3 py-1 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                                active
                                  ? 'bg-emerald-700 border-emerald-700 text-white'
                                  : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="pt-2.5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <span
                      data-testid="lessons-result-count"
                      className="text-xs font-medium text-slate-500 tabular-nums"
                    >
                      {resultCountLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => setFiltersOpen(false)}
                      className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap transition-colors"
                    >
                      Done
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              data-testid="lessons-search-submit-btn"
              className="flex-1 sm:flex-initial min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Search</span>
            </button>
          </div>
        </form>
      </section>

      {/* Multi-Column Responsive Lesson Card Grid */}
      {filter !== 'roadmap' ? (
        <section aria-label="Lessons directory grid" className="space-y-4">
          {filteredLessons.length === 0 && matchingComingSoonFromSearch.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 px-6 py-12 text-center space-y-3">
              <p className="font-display text-lg font-bold text-slate-900">
                No lessons match your current search or filters
              </p>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                Try another keyword, switch completion status, or reset filters to browse all {lessons.length} interactive lessons.
              </p>
              <button
                type="button"
                data-testid="empty-reset-filters-btn"
                onClick={resetLessonFilters}
                className="w-full sm:w-auto min-h-[44px] px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div
              data-testid="lessons-card-grid"
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
            >
              {filteredLessons.map((lesson) => {
                const record = progress.lessonRecords[lesson.id];
                const isDone = Boolean(record);
                const needsRev = Boolean(record?.needsReview);

                return (
                  <button
                    key={lesson.id}
                    type="button"
                    data-testid={`lesson-card-${lesson.id}`}
                    onClick={() => onStartLesson(lesson)}
                    className={`group text-left bg-white rounded-2xl border p-4 sm:p-5 flex flex-col justify-between gap-4 transition-colors hover:border-emerald-400 hover:bg-emerald-50/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                      needsRev
                        ? 'border-amber-300'
                        : isDone
                          ? 'border-emerald-200'
                          : 'border-slate-200'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-500">
                        <span className="truncate text-emerald-800">
                          {lesson.levelLabel ?? lesson.estimatedLevel} ·{' '}
                          {getCategoryGroupLabel(lesson.category)}
                        </span>
                        <span className="tabular-nums whitespace-nowrap shrink-0 text-slate-500">
                          {lesson.estimatedMinutes} min
                        </span>
                      </div>

                      <div className="space-y-1">
                        <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 leading-snug line-clamp-2 group-hover:text-emerald-950">
                          {lesson.title}
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-2">
                          {lesson.subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0 text-xs font-semibold tabular-nums">
                        {isDone ? (
                          needsRev ? (
                            <>
                              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                              <span className="text-amber-800 truncate">
                                Needs review · Best {record.bestAccuracy}%
                              </span>
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              <span className="text-emerald-800 truncate">
                                Completed · Best {record.bestAccuracy}%
                              </span>
                            </>
                          )
                        ) : (
                          <span className="text-slate-500 truncate">
                            Lesson {String(lesson.order).padStart(2, '0')}
                          </span>
                        )}
                      </div>

                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 group-hover:text-emerald-800 whitespace-nowrap shrink-0">
                        {isDone ? 'Practice' : 'Start'}
                        <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {matchingComingSoonFromSearch.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-700">
                  Matching Roadmap Topics · Coming soon ({matchingComingSoonFromSearch.length})
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setRoadmapLevel('all');
                    setFilter('roadmap');
                  }}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
                >
                  Open in Roadmap
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {matchingComingSoonFromSearch.slice(0, 6).map((topic) => (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => setSelectedTopic(topic)}
                    className="text-left bg-slate-50/70 rounded-xl border border-slate-200 hover:border-emerald-400 p-3.5 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-500">
                        {topic.estimatedLevel} · {getCategoryGroupLabel(topic.category)} · Coming soon
                      </span>
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </div>
                    <p className="text-sm font-bold text-slate-900 mt-1 truncate">
                      {topic.title}
                    </p>
                    <p className="text-xs text-slate-600 truncate mt-0.5">{topic.subtitle}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      ) : (
        /* Full-Width A1–C2 Roadmap Directory */
        <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Full A1–C2 Syllabus ({roadmapByLevel.length} of {roadmap.length} topics)
            </h2>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setRoadmapLevel('all')}
                className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-bold tabular-nums transition-colors ${
                  roadmapLevel === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                }`}
              >
                All ({filteredRoadmapAllLevels.length})
              </button>
              {(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as CefrLevel[]).map((lvl) => {
                const count = filteredRoadmapAllLevels.filter(
                  (t) => t.estimatedLevel === lvl
                ).length;
                const active = roadmapLevel === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setRoadmapLevel(lvl)}
                    className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-bold tabular-nums transition-colors ${
                      active
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {lvl} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {roadmapByLevel.length === 0 ? (
            <div className="py-8 text-center space-y-2.5">
              <p className="text-sm font-semibold text-slate-700">
                No roadmap topics match this search or category.
              </p>
              <button
                type="button"
                onClick={() => {
                  resetLessonFilters();
                  setRoadmapLevel('all');
                }}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-4 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
              >
                Reset roadmap filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {roadmapByLevel.map((topic) => {
                const readyLesson =
                  topic.status === 'ready'
                    ? lessons.find((l) => l.id === topic.id)
                    : undefined;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => {
                      if (readyLesson) {
                        onStartLesson(readyLesson);
                      } else {
                        setSelectedTopic(topic);
                      }
                    }}
                    className="p-3.5 text-left rounded-xl border border-slate-200 hover:border-emerald-400 hover:bg-slate-50 transition-colors flex flex-col justify-between gap-2"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                        <span className="text-slate-500">
                          {topic.estimatedLevel} · {getCategoryGroupLabel(topic.category)}
                        </span>
                        <span
                          className={
                            topic.status === 'ready' ? 'text-emerald-700' : 'text-slate-400'
                          }
                        >
                          {topic.status === 'ready' ? 'Ready' : 'Coming soon'}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {String(topic.order).padStart(3, '0')} · {topic.title}
                      </p>
                      <p className="text-xs text-slate-500 line-clamp-2">{topic.subtitle}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Preview Modal for Coming-Soon Roadmap Topics (lightweight static preview, zero WebGL overhead) */}
      {selectedTopic && (() => {
        const curriculumBundle = peekCurriculumBundle();
        const structure = curriculumBundle?.getComplexGrammarStructure(selectedTopic.id);
        const previewSceneSpec = curriculumBundle?.getComplexGrammarPreviewScene(
          selectedTopic.id
        );
        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="roadmap-topic-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/50"
          >
            <div className="relative w-full max-w-md bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4 shadow-xl max-h-[90dvh] overflow-y-auto">
              <button
                type="button"
                onClick={() => setSelectedTopic(null)}
                aria-label="Close topic preview"
                className="absolute top-3.5 right-3.5 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>

              <div>
                <p className="text-xs font-bold text-emerald-700">
                  {selectedTopic.estimatedLevel} Roadmap · Coming soon
                </p>
                <h3
                  id="roadmap-topic-title"
                  className="font-display text-xl font-bold text-slate-900 mt-0.5 pr-8"
                >
                  {selectedTopic.title}
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">{selectedTopic.subtitle}</p>
              </div>

              {previewSceneSpec && (
                <div className="rounded-xl overflow-hidden border border-slate-200 h-44">
                  <StaticSceneFallback scene={previewSceneSpec} />
                </div>
              )}

              {selectedTopic.explanations[0] && (
                <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 rounded-xl p-3 border border-slate-200">
                  {selectedTopic.explanations[0]}
                </p>
              )}

              {structure && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
                    <p className="text-[11px] font-bold text-slate-700">
                      {structure.understand.contrastA.label}
                    </p>
                    <p className="text-xs font-medium text-slate-900 mt-0.5">
                      “{structure.understand.contrastA.example}”
                    </p>
                  </div>
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-2.5">
                    <p className="text-[11px] font-bold text-emerald-800">
                      {structure.understand.contrastB.label}
                    </p>
                    <p className="text-xs font-medium text-slate-900 mt-0.5">
                      “{structure.understand.contrastB.example}”
                    </p>
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <p className="text-xs font-bold text-slate-800">Learning objectives</p>
                <ul className="text-xs text-slate-600 space-y-1 list-disc pl-4">
                  {selectedTopic.objectives.map((obj, idx) => (
                    <li key={idx}>{obj}</li>
                  ))}
                </ul>
              </div>

              {selectedTopic.examples.length > 0 && (
                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-800">Target examples</p>
                  {selectedTopic.examples.map((ex, i) => (
                    <p key={i} className="text-xs font-medium text-slate-700">
                      “{ex}”
                    </p>
                  ))}
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1 min-w-0">
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    Prerequisites: {selectedTopic.prerequisites.join(', ') || 'None'}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedTopic(null)}
                  className="w-full sm:w-auto sm:ml-auto min-h-[44px] sm:min-h-[40px] px-4 rounded-xl bg-slate-900 text-white text-xs font-semibold inline-flex items-center justify-center"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
