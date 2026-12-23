import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Compass,
  Filter,
  GitBranch,
  Layers,
  RotateCcw,
  Search,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { QUIET_PANEL_PRESET } from '../engine/quietMotion';
import {
  playDictionaryFilterToggle,
  playMorphemeBlockClick,
  speakEnglishPhrase,
  stopSpeaking,
} from '../audio/soundEffects';
import { useI18n } from '../context/I18nContext';
import { DICTIONARY_ENTRIES, DICTIONARY_ROOT_FAMILIES } from '../data/dictionaryAtlas';
import { VOCAB_CARD_SUMMARY_ENTRIES } from '../data/vocabCardIndex';
import {
  buildDictionaryVocabContext,
  DEFAULT_DICTIONARY_FILTERS,
  DICTIONARY_CEFR_LEVELS,
  DICTIONARY_WORLD_OPTIONS,
  filterDictionaryEntries,
  findClosestDictionaryEntry,
  getEntriesSharingMorpheme,
  getFamilyMembers,
  getMorphemeDirectory,
  getRootFamilyById,
  isDictionaryEntrySaved,
  toDictionaryWordLookupEntry,
} from '../engine/dictionaryAtlasEngine';
import {
  isLookupWordSavedInFlashcards,
  type VocabCaptureSourceContext,
} from '../engine/vocabDeckEngine';
import {
  describeWordMorphology,
  lookupWord,
  type WordLookupEntry,
} from '../engine/wordLookupEngine';
import {
  type DictionaryEntry,
  type DictionaryFilterState,
  type DictionaryWorldMode,
  type LocalizedCopy,
  type MorphKind,
  pickLocalizedCopy,
} from '../types/dictionary';
import type { UserProgress, VocabCardEntry } from '../types/learning';
import { DictionaryVisualCue } from './DictionaryVisualCue';
import { InteractiveText } from './InteractiveText';
import type { AppTab } from './TopNav';

const SemanticAtlasView = React.lazy(() => import('./SemanticAtlasView'));

type DictionarySubMode = 'anatomy' | 'clusters';

interface DictionaryViewProps {
  progress: UserProgress;
  vocabCatalog?: VocabCardEntry[];
  initialQuery?: { query: string; nonce: number } | null;
  onToggleSaveWord: (
    entry: WordLookupEntry,
    sentenceEn?: string,
    sourceContext?: VocabCaptureSourceContext
  ) => void;
  onOpenVocabDeck: () => void;
  onSelectTab: (tab: AppTab) => void;
}

const MORPH_STYLE_BY_KIND: Record<MorphKind, string> = {
  prefix:
    'border-amber-300 bg-amber-50 text-amber-950 hover:border-amber-400 dark:border-amber-500/35 dark:bg-[#1e2124] dark:text-amber-100 dark:hover:border-amber-400/60',
  root:
    'border-emerald-300 bg-emerald-50 text-emerald-950 hover:border-emerald-400 dark:border-emerald-500/40 dark:bg-[#152420] dark:text-emerald-100 dark:hover:border-emerald-400/65',
  suffix:
    'border-sky-300 bg-sky-50 text-sky-950 hover:border-sky-400 dark:border-sky-500/35 dark:bg-[#16212b] dark:text-sky-100 dark:hover:border-sky-400/60',
  particle:
    'border-violet-300 bg-violet-50 text-violet-950 hover:border-violet-400 dark:border-violet-500/35 dark:bg-[#1d1c29] dark:text-violet-100 dark:hover:border-violet-400/60',
};

const MORPH_ACTIVE_RING: Record<MorphKind, string> = {
  prefix:
    'ring-1 ring-amber-500 border-amber-500 bg-amber-100 dark:bg-[#2a2722] dark:border-amber-400 dark:ring-amber-400/70',
  root:
    'ring-1 ring-emerald-600 border-emerald-600 bg-emerald-100 dark:bg-[#183029] dark:border-emerald-400 dark:ring-emerald-400/70',
  suffix:
    'ring-1 ring-sky-500 border-sky-500 bg-sky-100 dark:bg-[#192b3b] dark:border-sky-400 dark:ring-sky-400/70',
  particle:
    'ring-1 ring-violet-500 border-violet-500 bg-violet-100 dark:bg-[#252238] dark:border-violet-400 dark:ring-violet-400/70',
};

const MORPH_GLOW_OVERLAY: Record<MorphKind, string> = {
  prefix: 'bg-amber-500/[0.06] dark:bg-amber-400/[0.05]',
  root: 'bg-emerald-500/[0.06] dark:bg-emerald-400/[0.06]',
  suffix: 'bg-sky-500/[0.06] dark:bg-sky-400/[0.05]',
  particle: 'bg-violet-500/[0.06] dark:bg-violet-400/[0.05]',
};

const MORPH_KIND_BADGE_ACTIVE: Record<MorphKind, string> = {
  prefix: 'bg-amber-200 text-amber-950 dark:bg-amber-500/20 dark:text-amber-100 opacity-100',
  root: 'bg-emerald-200 text-emerald-950 dark:bg-emerald-500/20 dark:text-emerald-100 opacity-100',
  suffix: 'bg-sky-200 text-sky-950 dark:bg-sky-500/20 dark:text-sky-100 opacity-100',
  particle: 'bg-violet-200 text-violet-950 dark:bg-violet-500/20 dark:text-violet-100 opacity-100',
};

const MORPH_SPRING = {
  type: 'spring' as const,
  stiffness: 460,
  damping: 24,
  mass: 0.75,
};

export const DictionaryView: React.FC<DictionaryViewProps> = ({
  progress,
  vocabCatalog,
  initialQuery,
  onToggleSaveWord,
  onOpenVocabDeck,
  onSelectTab,
}) => {
  const { locale, scaffolding, t } = useI18n();
  const resolvedCatalog = vocabCatalog ?? VOCAB_CARD_SUMMARY_ENTRIES;

  const [filters, setFilters] = useState<DictionaryFilterState>(() => {
    const q = initialQuery?.query?.trim() ?? '';
    const matched = q ? findClosestDictionaryEntry(q, DICTIONARY_ENTRIES) : null;
    return {
      ...DEFAULT_DICTIONARY_FILTERS,
      query: matched ? '' : q,
    };
  });

  const [selectedId, setSelectedId] = useState<string>(() => {
    const q = initialQuery?.query?.trim() ?? '';
    const matched = q ? findClosestDictionaryEntry(q, DICTIONARY_ENTRIES) : null;
    return matched?.id ?? DICTIONARY_ENTRIES[0].id;
  });

  const [audioNotice, setAudioNotice] = useState(false);
  const [clickedMorphPulse, setClickedMorphPulse] = useState<{
    blockId: string;
    nonce: number;
  } | null>(null);

  const [atlasMode, setAtlasMode] = useState<DictionarySubMode>('anatomy');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filterPopoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!filtersOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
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
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [filtersOpen]);

  useEffect(() => {
    if (!initialQuery) return;
    const clean = initialQuery.query.trim();
    if (!clean) return;
    setAtlasMode('anatomy');
    const matched = findClosestDictionaryEntry(clean, DICTIONARY_ENTRIES);
    if (matched) {
      setFilters(DEFAULT_DICTIONARY_FILTERS);
      setSelectedId(matched.id);
    } else {
      setFilters({
        ...DEFAULT_DICTIONARY_FILTERS,
        query: clean,
      });
    }
  }, [initialQuery]);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const topMorphemes = useMemo(
    () => getMorphemeDirectory(DICTIONARY_ENTRIES).slice(0, 12),
    []
  );

  const filteredEntries = useMemo(
    () => filterDictionaryEntries(DICTIONARY_ENTRIES, filters, progress, resolvedCatalog),
    [filters, progress, resolvedCatalog]
  );

  const activeEntry: DictionaryEntry | null = useMemo(() => {
    if (filteredEntries.length === 0) return null;
    const exact = filteredEntries.find((e) => e.id === selectedId);
    return exact ?? filteredEntries[0];
  }, [filteredEntries, selectedId]);

  const activeFamily = useMemo(
    () => (activeEntry ? getRootFamilyById(activeEntry.familyId) : undefined),
    [activeEntry]
  );

  const allFamilyMembers = useMemo(
    () =>
      activeEntry
        ? DICTIONARY_ENTRIES.filter((entry) => entry.familyId === activeEntry.familyId)
        : [],
    [activeEntry]
  );

  const familySiblings = useMemo(
    () =>
      activeEntry
        ? getFamilyMembers(activeEntry.familyId, activeEntry.id, DICTIONARY_ENTRIES)
        : [],
    [activeEntry]
  );

  const sharingMorphemeEntries = useMemo(() => {
    if (!activeEntry || filters.morphKey === 'all') return [];
    return getEntriesSharingMorpheme(
      filters.morphKey,
      activeEntry.id,
      DICTIONARY_ENTRIES
    );
  }, [activeEntry, filters.morphKey]);

  const activeSaved = useMemo(
    () =>
      activeEntry
        ? isDictionaryEntrySaved(progress, activeEntry, resolvedCatalog)
        : false,
    [activeEntry, progress, resolvedCatalog]
  );

  const fallbackLookupEntry = useMemo<WordLookupEntry | null>(() => {
    const cleanQuery = filters.query.trim();
    if (filteredEntries.length > 0 || !cleanQuery) return null;
    return lookupWord(cleanQuery);
  }, [filteredEntries.length, filters.query]);

  const fallbackMorphology = useMemo(() => {
    if (!fallbackLookupEntry) return null;
    return describeWordMorphology(filters.query.trim(), fallbackLookupEntry);
  }, [fallbackLookupEntry, filters.query]);

  const fallbackSaved = useMemo(
    () =>
      fallbackLookupEntry
        ? isLookupWordSavedInFlashcards(progress, fallbackLookupEntry, resolvedCatalog)
        : false,
    [fallbackLookupEntry, progress, resolvedCatalog]
  );

  const activeFacetFilterCount = useMemo(() => {
    let count = 0;
    if (filters.cefr !== 'all') count++;
    if (filters.world !== 'all') count++;
    if (filters.familyId !== 'all') count++;
    if (filters.morphKey !== 'all') count++;
    if (filters.savedOnly) count++;
    if (filters.idiomsOnly) count++;
    return count;
  }, [filters]);

  const hasActiveFilters =
    filters.query.trim().length > 0 ||
    filters.cefr !== 'all' ||
    filters.world !== 'all' ||
    filters.familyId !== 'all' ||
    filters.morphKey !== 'all' ||
    filters.savedOnly ||
    filters.idiomsOnly;

  const pickStudyCopy = (copy: LocalizedCopy): string =>
    scaffolding.englishImmersionOnly ? copy.en : pickLocalizedCopy(copy, locale);

  const getNativeGloss = (translations: { ru: string; es: string }): string | null => {
    if (scaffolding.englishImmersionOnly) return null;
    if (locale === 'ru') return translations.ru;
    if (locale === 'es') return translations.es;
    if (progress.showRussian) return translations.ru;
    return null;
  };

  const handlePlayAudio = (text: string, slow = false) => {
    setAudioNotice(false);
    void speakEnglishPhrase(text, progress.voiceEnabled, {
      slow,
      onUnavailable: () => setAudioNotice(true),
    });
  };

  const handleToggleSaveEntry = (entry: DictionaryEntry) => {
    const lookupEntry = toDictionaryWordLookupEntry(entry, locale);
    const context = buildDictionaryVocabContext(entry, locale);
    onToggleSaveWord(lookupEntry, entry.examples[0]?.sentence, context);
  };

  const handleClickMorphemeBlock = (
    morphKey: string,
    blockId?: string,
    kind: MorphKind = 'root'
  ) => {
    const willActivate = filters.morphKey.toLowerCase() !== morphKey.toLowerCase();
    playMorphemeBlockClick(progress.soundEnabled, kind, willActivate);
    if (blockId) {
      setClickedMorphPulse((prev) => ({
        blockId,
        nonce: (prev?.nonce ?? 0) + 1,
      }));
    }
    setFilters((prev) => ({
      ...prev,
      morphKey: prev.morphKey === morphKey ? 'all' : morphKey,
    }));
  };

  const handleSelectCefrFilter = (nextCefr: DictionaryFilterState['cefr']) => {
    if (filters.cefr !== nextCefr) {
      playDictionaryFilterToggle(progress.soundEnabled, 'cefr', nextCefr !== 'all');
    }
    setFilters((prev) => ({ ...prev, cefr: nextCefr }));
  };

  const handleSelectRootFamily = (nextFamilyId: string) => {
    if (filters.familyId !== nextFamilyId) {
      playDictionaryFilterToggle(progress.soundEnabled, 'family', nextFamilyId !== 'all');
    }
    setFilters((prev) => ({ ...prev, familyId: nextFamilyId }));
  };

  const handleToggleQuickRootFamilyFilter = (familyId: string) => {
    const willActivate = filters.familyId !== familyId;
    playDictionaryFilterToggle(progress.soundEnabled, 'family', willActivate);
    setFilters((prev) => ({
      ...prev,
      familyId: prev.familyId === familyId ? 'all' : familyId,
      morphKey: prev.familyId === familyId ? prev.morphKey : 'all',
    }));
  };

  const handleJumpToEntry = (entry: DictionaryEntry) => {
    setSelectedId(entry.id);
    // Ensure target remains visible while preserving matching root family filter
    setFilters((prev) => {
      const stillVisible = filterDictionaryEntries(
        [entry],
        prev,
        progress,
        resolvedCatalog
      ).length > 0;
      if (stillVisible) return prev;
      if (prev.familyId === entry.familyId) {
        return {
          ...DEFAULT_DICTIONARY_FILTERS,
          familyId: entry.familyId,
        };
      }
      return DEFAULT_DICTIONARY_FILTERS;
    });
  };

  const handleNavigateWorld = (mode: DictionaryWorldMode) => {
    if (mode === 'vocab') {
      onOpenVocabDeck();
      return;
    }
    onSelectTab(mode);
  };

  const resetAllFilters = () => {
    setFilters(DEFAULT_DICTIONARY_FILTERS);
  };

  return (
    <div data-testid="dictionary-atlas-view" className="space-y-4 sm:space-y-5">
      {/* Header Banner Card */}
      <section
        data-testid="dictionary-header-banner"
        aria-label="Dictionary header"
        className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5 shadow-xs"
      >
        <div className="space-y-1 min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-emerald-600 shrink-0" />
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-[var(--text-primary)]">
              {t('dictionary.title')}
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-[var(--text-muted)] max-w-2xl leading-relaxed">
            {t('dictionary.subtitle')}
          </p>
        </div>

        <div className="pt-2.5 border-t border-slate-100 dark:border-[var(--border-subtle)] sm:pt-0 sm:border-t-0 flex items-center justify-between sm:justify-end gap-2 shrink-0">
          <span
            data-testid="dictionary-result-count"
            className="text-xs font-semibold text-slate-500 dark:text-[var(--text-muted)] tabular-nums"
          >
            {t('dictionary.entriesShown', {
              shown: filteredEntries.length,
              total: DICTIONARY_ENTRIES.length,
            })}
          </span>
          <button
            type="button"
            data-testid="dictionary-open-vocab-deck-btn"
            onClick={onOpenVocabDeck}
            className="h-9 px-3.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs font-semibold text-slate-800 dark:text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 leading-none whitespace-nowrap box-border transition-colors"
          >
            <Layers className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
            <span>{t('dictionary.openDeck')}</span>
          </button>
        </div>
      </section>

      {/* Compact mode switch: Word Anatomy (default) vs lazy-loaded Verb Clusters */}
      <div
        role="tablist"
        aria-label="Dictionary view mode"
        className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[var(--surface-subtle)] border border-slate-200/80 dark:border-[var(--border-hairline)]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={atlasMode === 'anatomy'}
          data-testid="dictionary-mode-anatomy-btn"
          onClick={() => setAtlasMode('anatomy')}
          className={`h-9 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center leading-none whitespace-nowrap shrink-0 box-border transition-colors ${
            atlasMode === 'anatomy'
              ? 'bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] shadow-xs'
              : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
          }`}
        >
          {pickLocalizedCopy(
            { en: 'Word Anatomy', ru: 'Морфемы', es: 'Morfemas' },
            scaffolding.mode === 'english-only' ? 'en' : locale
          )}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={atlasMode === 'clusters'}
          data-testid="dictionary-mode-clusters-btn"
          onClick={() => setAtlasMode('clusters')}
          className={`h-9 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center leading-none whitespace-nowrap shrink-0 box-border transition-colors ${
            atlasMode === 'clusters'
              ? 'bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] shadow-xs'
              : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
          }`}
        >
          {pickLocalizedCopy(
            { en: 'Verb Clusters', ru: 'Кластеры', es: 'Clústeres' },
            scaffolding.mode === 'english-only' ? 'en' : locale
          )}
        </button>
      </div>

      {atlasMode === 'clusters' ? (
        <Suspense
          fallback={
            <div
              data-testid="semantic-atlas-loading"
              className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-6 text-center text-xs font-medium text-slate-500 dark:text-[var(--text-muted)]"
            >
              {pickLocalizedCopy(
                {
                  en: 'Loading Verb Clusters...',
                  ru: 'Загрузка кластеров глаголов...',
                  es: 'Cargando clústeres verbales...',
                },
                scaffolding.mode === 'english-only' ? 'en' : locale
              )}
            </div>
          }
        >
          <SemanticAtlasView onBack={() => setAtlasMode('anatomy')} />
        </Suspense>
      ) : (
      <>
      {/* Search & Compact Funnel Filter Bar */}
      <section
        aria-label="Search and filter dictionary entries"
        className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-2.5 sm:p-3 space-y-2 shadow-xs"
      >
        <div className="relative flex flex-col sm:flex-row sm:items-center gap-2">
          {/* Search Input */}
          <div className="relative flex-1 min-w-0">
            <label htmlFor="dictionary-search-input" className="sr-only">
              {t('dictionary.searchPlaceholder')}
            </label>
            <Search
              className="w-4 h-4 text-slate-400 dark:text-[var(--text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="dictionary-search-input"
              data-testid="dictionary-search-input"
              type="text"
              inputMode="search"
              value={filters.query}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, query: e.target.value }))
              }
              placeholder={t('dictionary.searchPlaceholder')}
              className="w-full h-10 pl-10 pr-9 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] focus:bg-white dark:focus:bg-[var(--surface-card)] text-base sm:text-sm text-slate-900 dark:text-[var(--text-primary)] placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 box-border transition-colors"
            />
            {filters.query && (
              <button
                type="button"
                data-testid="dictionary-search-clear-btn"
                onClick={() => setFilters((prev) => ({ ...prev, query: '' }))}
                aria-label={t('common.clear')}
                className="absolute right-1 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg text-slate-400 dark:text-[var(--text-subtle)] hover:text-slate-800 dark:hover:text-[var(--text-primary)] hover:bg-slate-200/60 inline-flex items-center justify-center leading-none box-border"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Filter Popover Trigger */}
          <div ref={filterPopoverRef} className="flex-1 sm:flex-initial sm:relative">
            <button
              type="button"
              data-testid="dictionary-filter-toggle-btn"
              aria-expanded={filtersOpen}
              aria-controls="dictionary-filters-popover"
              onClick={() => setFiltersOpen((prev) => !prev)}
              className={`w-full sm:w-auto h-10 px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-2 leading-none whitespace-nowrap shrink-0 box-border transition-colors ${
                filtersOpen || activeFacetFilterCount > 0
                  ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-300 dark:border-emerald-700/80 text-emerald-900 dark:text-emerald-300 hover:bg-emerald-100/70 dark:hover:bg-emerald-900/60'
                  : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:border-slate-300 hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
              }`}
            >
              <Filter className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <span>{t('shop.filter.button')}</span>
              {activeFacetFilterCount > 0 && (
                <span
                  data-testid="dictionary-filter-badge"
                  className="min-w-[20px] h-5 px-1.5 rounded-full bg-emerald-600 text-white text-[11px] font-bold inline-flex items-center justify-center tabular-nums"
                >
                  {activeFacetFilterCount}
                </span>
              )}
            </button>

            {/* Filter Popover Panel */}
            <AnimatePresence>
              {filtersOpen && (
                <motion.div
                  key="dictionary-filters-popover"
                  {...QUIET_PANEL_PRESET}
                  id="dictionary-filters-popover"
                  data-testid="dictionary-filters-panel"
                  role="region"
                  aria-label="Dictionary filters"
                  className="fixed inset-x-3 bottom-[calc(4rem+env(safe-area-inset-bottom))] sm:inset-x-auto sm:bottom-auto sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 w-auto sm:w-[480px] md:w-[520px] max-h-[72dvh] overflow-y-auto z-50 bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] shadow-2xl sm:shadow-xl p-4 sm:p-5 space-y-4"
                >
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-[var(--border-subtle)]">
                    <div className="flex items-center gap-2">
                      <Filter className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                      <h2 className="font-display text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
                        {t('shop.filter.title')}
                      </h2>
                      {activeFacetFilterCount > 0 && (
                        <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 tabular-nums">
                          · {activeFacetFilterCount} active
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {hasActiveFilters && (
                        <button
                          type="button"
                          data-testid="dictionary-reset-filters-btn"
                          onClick={resetAllFilters}
                          className="h-9 px-2.5 rounded-lg text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 inline-flex items-center justify-center gap-1 leading-none whitespace-nowrap box-border"
                        >
                          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                          <span>{t('dictionary.clearFilters')}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setFiltersOpen(false)}
                        aria-label="Close filters"
                        className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-[var(--text-primary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-muted)] leading-none box-border"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* CEFR Level filter group */}
                  <div className="space-y-1.5">
                    <span className="text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)]">
                      {t('dictionary.allLevels')}
                    </span>
                    <div
                      role="group"
                      aria-label="Filter dictionary by CEFR level"
                      className="flex flex-wrap items-center gap-1"
                    >
                      <button
                        type="button"
                        data-testid="dictionary-cefr-all"
                        aria-pressed={filters.cefr === 'all'}
                        onClick={() => handleSelectCefrFilter('all')}
                        className={`h-9 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center leading-none whitespace-nowrap shrink-0 box-border transition-colors ${
                          filters.cefr === 'all'
                            ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                            : 'bg-slate-100 dark:bg-[var(--surface-muted)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-200/70'
                        }`}
                      >
                        {t('dictionary.allLevels')}
                      </button>
                      {DICTIONARY_CEFR_LEVELS.map((lvl) => {
                        const active = filters.cefr === lvl;
                        return (
                          <button
                            key={lvl}
                            type="button"
                            data-testid={`dictionary-cefr-${lvl}`}
                            aria-pressed={active}
                            onClick={() => handleSelectCefrFilter(lvl)}
                            className={`h-9 px-2.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center leading-none tabular-nums whitespace-nowrap shrink-0 box-border transition-colors ${
                              active
                                ? 'bg-emerald-700 text-white'
                                : 'bg-slate-100 dark:bg-[var(--surface-muted)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-200/70'
                            }`}
                          >
                            {lvl}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* World & Root Family Dropdowns */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label htmlFor="dictionary-world-select" className="text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)]">
                        {t('dictionary.allWorlds')}
                      </label>
                      <select
                        id="dictionary-world-select"
                        data-testid="dictionary-world-select"
                        value={filters.world}
                        onChange={(e) =>
                          setFilters((prev) => ({
                            ...prev,
                            world: e.target.value as DictionaryFilterState['world'],
                          }))
                        }
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] text-xs font-semibold text-slate-800 dark:text-[var(--text-primary)] box-border focus:outline-none focus:border-emerald-500"
                      >
                        <option value="all">{t('dictionary.allWorlds')}</option>
                        {DICTIONARY_WORLD_OPTIONS.map((w) => (
                          <option key={w.id} value={w.id}>
                            {w.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="dictionary-family-select" className="text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)]">
                        {t('dictionary.allRootFamilies')}
                      </label>
                      <select
                        id="dictionary-family-select"
                        data-testid="dictionary-family-select"
                        value={filters.familyId}
                        onChange={(e) => handleSelectRootFamily(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] box-border focus:outline-none focus:border-emerald-500"
                      >
                        <option value="all">{t('dictionary.allRootFamilies')}</option>
                        {DICTIONARY_ROOT_FAMILIES.map((fam) => (
                          <option key={fam.id} value={fam.id}>
                            {fam.rootLabel} ({fam.origin})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Saved & Idioms Toggle Buttons */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      data-testid="dictionary-saved-filter"
                      aria-pressed={filters.savedOnly}
                      onClick={() =>
                        setFilters((prev) => ({ ...prev, savedOnly: !prev.savedOnly }))
                      }
                      className={`flex-1 h-10 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 leading-none whitespace-nowrap box-border transition-colors ${
                        filters.savedOnly
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:border-slate-300'
                      }`}
                    >
                      <BookmarkCheck className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{t('dictionary.filterSaved')}</span>
                    </button>

                    <button
                      type="button"
                      data-testid="dictionary-idioms-filter"
                      aria-pressed={filters.idiomsOnly}
                      onClick={() =>
                        setFilters((prev) => ({ ...prev, idiomsOnly: !prev.idiomsOnly }))
                      }
                      className={`flex-1 h-10 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 leading-none whitespace-nowrap box-border transition-colors ${
                        filters.idiomsOnly
                          ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                          : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:border-slate-300'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{t('dictionary.filterIdioms')}</span>
                    </button>
                  </div>

                  {/* Morpheme Directory Chips */}
                  <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-[var(--border-subtle)]">
                    <p className="text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)]">
                      {t('dictionary.anatomyHeading')}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs max-h-28 overflow-y-auto">
                      {topMorphemes.map((item) => {
                        const active = filters.morphKey.toLowerCase() === item.morphKey.toLowerCase();
                        return (
                          <button
                            key={item.morphKey}
                            type="button"
                            data-testid={`dictionary-morph-chip-${item.morphKey}`}
                            aria-pressed={active}
                            onClick={() => handleClickMorphemeBlock(item.morphKey)}
                            className={`min-h-[28px] px-2.5 rounded-lg border font-mono text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors tabular-nums ${
                              active
                                ? 'bg-emerald-700 border-emerald-700 text-white'
                                : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:border-emerald-400 hover:bg-white dark:hover:bg-[var(--surface-elevated)]'
                            }`}
                          >
                            {item.displayText} ({item.count})
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Active Filter Chips Strip (Under Search Input) */}
        {activeFacetFilterCount > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-[var(--text-muted)] mr-1">
              Active:
            </span>
            {filters.cefr !== 'all' && (
              <span className="h-8 inline-flex items-center gap-1 px-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-300 font-semibold text-xs leading-none whitespace-nowrap box-border">
                <span>{filters.cefr}</span>
                <button
                  type="button"
                  onClick={() => handleSelectCefrFilter('all')}
                  aria-label={`Remove level ${filters.cefr} filter`}
                  className="hover:text-emerald-950 dark:hover:text-white inline-flex items-center justify-center"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {filters.world !== 'all' && (
              <span className="h-8 inline-flex items-center gap-1 px-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-300 font-semibold text-xs leading-none whitespace-nowrap box-border">
                <span>
                  {DICTIONARY_WORLD_OPTIONS.find((w) => w.id === filters.world)?.label || filters.world}
                </span>
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, world: 'all' }))}
                  aria-label="Remove world filter"
                  className="hover:text-emerald-950 dark:hover:text-white inline-flex items-center justify-center"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {filters.familyId !== 'all' && (
              <span className="h-8 inline-flex items-center gap-1 px-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-300 font-semibold text-xs leading-none whitespace-nowrap box-border">
                <span>
                  Family: {DICTIONARY_ROOT_FAMILIES.find((f) => f.id === filters.familyId)?.rootLabel || filters.familyId}
                </span>
                <button
                  type="button"
                  onClick={() => handleSelectRootFamily('all')}
                  aria-label="Remove root family filter"
                  className="hover:text-emerald-950 dark:hover:text-white inline-flex items-center justify-center"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {filters.morphKey !== 'all' && (
              <span className="h-8 inline-flex items-center gap-1 px-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-300 font-semibold text-xs leading-none whitespace-nowrap box-border">
                <span>Morph: {filters.morphKey}</span>
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, morphKey: 'all' }))}
                  aria-label="Remove morpheme filter"
                  className="hover:text-emerald-950 dark:hover:text-white inline-flex items-center justify-center"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {filters.savedOnly && (
              <span className="h-8 inline-flex items-center gap-1 px-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-300 font-semibold text-xs leading-none whitespace-nowrap box-border">
                <span>{t('dictionary.filterSaved')}</span>
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, savedOnly: false }))}
                  aria-label="Remove saved words filter"
                  className="hover:text-emerald-950 dark:hover:text-white inline-flex items-center justify-center"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {filters.idiomsOnly && (
              <span className="h-8 inline-flex items-center gap-1 px-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-300 font-semibold text-xs leading-none whitespace-nowrap box-border">
                <span>{t('dictionary.filterIdioms')}</span>
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, idiomsOnly: false }))}
                  aria-label="Remove idioms filter"
                  className="hover:text-emerald-950 dark:hover:text-white inline-flex items-center justify-center"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            <button
              type="button"
              onClick={resetAllFilters}
              className="h-8 px-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center justify-center leading-none whitespace-nowrap box-border"
            >
              {t('dictionary.clearFilters')}
            </button>
          </div>
        )}

        {scaffolding.englishImmersionOnly && (
          <p className="text-xs font-medium text-emerald-800 dark:text-emerald-300 pt-1">
            {t('dictionary.immersionNotice')}
          </p>
        )}
      </section>

      {/* Main Two-Zone Atlas Workspace */}
      {filteredEntries.length === 0 || !activeEntry ? (
        fallbackLookupEntry ? (
          <section
            data-testid="dictionary-fallback-card"
            className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-emerald-200 dark:border-emerald-800/70 p-5 sm:p-6 space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-[var(--border-subtle)]">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300">
                    Quick Lookup
                  </span>
                  <span className="text-[11px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-md bg-slate-100 dark:bg-[var(--surface-muted)] text-slate-700 dark:text-[var(--text-secondary)]">
                    {fallbackLookupEntry.level}
                  </span>
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    {fallbackLookupEntry.partOfSpeech}
                  </span>
                  {fallbackLookupEntry.isPhrase && (
                    <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-amber-800 dark:text-amber-300">
                      phrase
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-baseline gap-2.5">
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-[var(--text-primary)]">
                    {filters.query.trim()}
                  </h2>
                  {fallbackLookupEntry.lemma.toLowerCase() !==
                    filters.query.trim().toLowerCase() && (
                    <span className="text-xs font-semibold text-slate-600 dark:text-[var(--text-muted)] bg-slate-100 dark:bg-[var(--surface-muted)] border border-slate-200 dark:border-[var(--border-hairline)] rounded-md px-2 py-0.5">
                      lemma: <strong className="text-slate-900 dark:text-[var(--text-primary)]">{fallbackLookupEntry.lemma}</strong>
                    </span>
                  )}
                  {fallbackLookupEntry.phonetic && (
                    <span className="font-mono text-sm text-slate-500 dark:text-[var(--text-muted)]">
                      {fallbackLookupEntry.phonetic}
                    </span>
                  )}
                </div>

                {!scaffolding.englishImmersionOnly && (
                  <p className="text-base font-bold text-emerald-900 dark:text-emerald-300">
                    {fallbackLookupEntry.ruTranslation}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  data-testid="dictionary-fallback-speak-btn"
                  onClick={() => handlePlayAudio(fallbackLookupEntry.word, false)}
                  className="h-10 px-3.5 rounded-xl border border-[#6ED3A7] bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-xs font-semibold inline-flex items-center justify-center gap-1.5 leading-none whitespace-nowrap shrink-0 box-border transition-colors"
                >
                  <Volume2 className="w-3.5 h-3.5 shrink-0" />
                  {t('common.speak')}
                </button>
                <button
                  type="button"
                  data-testid="dictionary-fallback-save-btn"
                  aria-pressed={fallbackSaved}
                  onClick={() =>
                    onToggleSaveWord(fallbackLookupEntry, fallbackLookupEntry.example, {
                      originMode: 'dictionary',
                      originLabel: 'Dictionary',
                      originDetail: fallbackLookupEntry.level,
                      visualTag: fallbackLookupEntry.partOfSpeech,
                    })
                  }
                  className={`h-10 px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 leading-none whitespace-nowrap shrink-0 box-border transition-colors ${
                    fallbackSaved
                      ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-400 text-emerald-900 dark:text-emerald-300'
                      : 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white hover:bg-slate-800 dark:hover:bg-emerald-500'
                  }`}
                >
                  {fallbackSaved ? (
                    <>
                      <BookmarkCheck className="w-3.5 h-3.5 shrink-0" />
                      Saved
                    </>
                  ) : (
                    <>
                      <Bookmark className="w-3.5 h-3.5 shrink-0" />
                      Save
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl bg-slate-50/80 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] p-4 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-[var(--text-muted)]">
                  Meaning
                </p>
                <p className="text-sm text-slate-800 dark:text-[var(--text-primary)] leading-relaxed">
                  {progress.track === 'kids'
                    ? fallbackLookupEntry.kidsDefinition
                    : fallbackLookupEntry.definition}
                </p>
                {fallbackLookupEntry.physicsTip && (
                  <p className="text-xs text-emerald-900 dark:text-emerald-300 bg-emerald-50/75 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 rounded-lg px-2.5 py-2 leading-snug">
                    <Sparkles className="w-3.5 h-3.5 inline mr-1 -mt-0.5 text-emerald-600" />
                    {fallbackLookupEntry.physicsTip}
                  </p>
                )}
              </div>

              <div className="rounded-xl bg-slate-50/80 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] p-4 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-[var(--text-muted)]">
                  Morphology
                </p>
                {fallbackMorphology && (
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-900 dark:text-[var(--text-primary)]">
                      {fallbackMorphology.label}
                    </p>
                    {!scaffolding.englishImmersionOnly && (
                      <p className="text-xs text-slate-600 dark:text-[var(--text-muted)]">
                        {fallbackMorphology.ruLabel}
                      </p>
                    )}
                  </div>
                )}
                <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] pt-1">
                  Full Word Anatomy article is not yet curated for this entry — quick lookup details are shown from the core lexicon.
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50/70 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-[var(--text-muted)]">
                  {t('dictionary.examplesHeading')}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handlePlayAudio(fallbackLookupEntry.example, false)}
                    className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] text-[11px] font-semibold text-slate-800 dark:text-[var(--text-primary)] inline-flex items-center justify-center gap-1 leading-none whitespace-nowrap box-border"
                  >
                    <Volume2 className="w-3 h-3 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    <span>{t('audio.normalSpeed')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePlayAudio(fallbackLookupEntry.example, true)}
                    className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] text-[11px] font-semibold text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center justify-center gap-1 leading-none whitespace-nowrap box-border"
                  >
                    <Volume2 className="w-3 h-3 text-slate-600 dark:text-[var(--text-muted)] shrink-0" />
                    <span>{t('audio.slowSpeed')}</span>
                  </button>
                </div>
              </div>
              <p className="text-sm font-semibold text-slate-900 dark:text-[var(--text-primary)] leading-relaxed">
                “
                <InteractiveText
                  as="span"
                  text={fallbackLookupEntry.example}
                  highlightTerms={[filters.query.trim(), fallbackLookupEntry.lemma]}
                  track={progress.track}
                  showRussian={!scaffolding.englishImmersionOnly && progress.showRussian}
                  onSpeak={(word) => handlePlayAudio(word, false)}
                />
                ”
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                data-testid="dictionary-empty-reset-btn"
                onClick={resetAllFilters}
                className="h-10 px-4 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-800 dark:text-[var(--text-primary)] text-xs font-semibold inline-flex items-center justify-center leading-none whitespace-nowrap shrink-0 box-border transition-colors"
              >
                {t('dictionary.clearFilters')}
              </button>
              <button
                type="button"
                onClick={onOpenVocabDeck}
                className="h-10 px-4 rounded-xl text-emerald-700 dark:text-emerald-400 hover:underline text-xs font-semibold inline-flex items-center justify-center gap-1 leading-none whitespace-nowrap shrink-0 box-border"
              >
                <span>{t('nav.vocabDeck')}</span>
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            </div>
          </section>
        ) : (
          <section className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] px-6 py-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mx-auto">
              <BookOpen className="w-6 h-6" />
            </div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-[var(--text-primary)]">
              {t('dictionary.emptyTitle')}
            </h2>
            <p className="text-sm text-slate-600 dark:text-[var(--text-muted)] max-w-md mx-auto">
              {t('dictionary.emptyDesc')}
            </p>
            <button
              type="button"
              data-testid="dictionary-empty-reset-btn"
              onClick={resetAllFilters}
              className="min-h-[42px] px-5 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              {t('dictionary.clearFilters')}
            </button>
          </section>
        )
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
          {/* Left Column: Scannable Word Atlas Index */}
          <aside
            aria-label="Dictionary entries"
            data-testid="dictionary-entry-list"
            className="lg:col-span-5 bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] overflow-hidden"
          >
            {(filters.morphKey !== 'all' || filters.familyId !== 'all') && (
              <div className="px-4 py-2.5 bg-emerald-50/70 dark:bg-emerald-950/40 border-b border-emerald-200 dark:border-emerald-800/70 flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-emerald-950 dark:text-emerald-300 truncate">
                  {filters.morphKey !== 'all'
                    ? t('dictionary.morphemeFilterActive', { morph: filters.morphKey })
                    : t('dictionary.familyFilterActive', {
                        root:
                          getRootFamilyById(filters.familyId)?.rootLabel ??
                          filters.familyId,
                      })}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (filters.familyId !== 'all') {
                      playDictionaryFilterToggle(progress.soundEnabled, 'family', false);
                    }
                    setFilters((prev) => ({
                      ...prev,
                      morphKey: 'all',
                      familyId: 'all',
                    }));
                  }}
                  className="text-emerald-800 dark:text-emerald-300 hover:text-emerald-950 font-semibold whitespace-nowrap shrink-0"
                >
                  {t('common.clear')}
                </button>
              </div>
            )}

            <div className="divide-y divide-slate-100 dark:divide-[var(--border-subtle)] max-h-[340px] lg:max-h-[760px] overflow-y-auto">
              {filteredEntries.map((entry) => {
                const isSelected = activeEntry.id === entry.id;
                const saved = isDictionaryEntrySaved(
                  progress,
                  entry,
                  resolvedCatalog
                );
                const fam = getRootFamilyById(entry.familyId);
                return (
                  <button
                    key={entry.id}
                    type="button"
                    data-testid={`dictionary-item-${entry.id}`}
                    aria-current={isSelected ? 'true' : undefined}
                    onClick={() => setSelectedId(entry.id)}
                    className={`w-full text-left px-4 py-3 flex items-start justify-between gap-3 transition-colors ${
                      isSelected
                        ? 'bg-emerald-50/80 dark:bg-emerald-950/45'
                        : 'bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50/90'
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-baseline gap-2 min-w-0">
                        <span className="font-display text-base font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">
                          {entry.word}
                        </span>
                        <span className="font-mono text-xs text-slate-500 dark:text-[var(--text-muted)] shrink-0">
                          {entry.phonetic}
                        </span>
                      </div>

                      <p className="text-[11px] font-medium text-slate-500 dark:text-[var(--text-muted)] truncate tabular-nums">
                        <span className="font-semibold text-emerald-800 dark:text-emerald-300">
                          {entry.cefr}
                        </span>
                        <span className="mx-1.5 text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span>{entry.partOfSpeech}</span>
                        {fam && (
                          <>
                            <span className="mx-1.5 text-slate-300" aria-hidden="true">
                              ·
                            </span>
                            <span>{fam.rootLabel}</span>
                          </>
                        )}
                      </p>

                      <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] line-clamp-1">
                        {entry.coreMeaning}
                      </p>
                    </div>

                    {saved && (
                      <BookmarkCheck
                        className="w-4 h-4 text-emerald-600 shrink-0 mt-1"
                        aria-label={t('dictionary.savedInDeck')}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Column: Interactive Word Anatomy Studio */}
          <article
            data-testid="dictionary-detail-studio"
            className="lg:col-span-7 bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 sm:p-6 space-y-5"
          >
            {/* Entry Header: Word, Phonetics, Metadata, Audio 1.0x/0.78x & Save to Deck */}
            <header className="pb-4 border-b border-slate-100 dark:border-[var(--border-subtle)] space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-medium text-slate-500 dark:text-[var(--text-muted)] flex flex-wrap items-center gap-x-1.5 gap-y-0.5 tabular-nums">
                    <span className="font-bold text-emerald-800 dark:text-emerald-300">
                      {activeEntry.cefr}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{activeEntry.partOfSpeech}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeEntry.register}</span>
                    {activeFamily && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-700 dark:text-[var(--text-secondary)] font-semibold">
                          {activeFamily.origin}: {activeFamily.rootLabel}
                        </span>
                      </>
                    )}
                  </p>

                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <h2
                      data-testid="dictionary-active-word"
                      className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-[var(--text-primary)]"
                    >
                      {activeEntry.word}
                    </h2>
                    <span className="font-mono text-sm text-slate-500 dark:text-[var(--text-muted)]">
                      {activeEntry.phonetic}
                    </span>
                  </div>
                </div>

                {/* Audio 1.0x / 0.78x + Save to Vocab Deck */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    data-testid="dictionary-speak-normal"
                    onClick={() => handlePlayAudio(activeEntry.word, false)}
                    className="h-9 px-3 rounded-xl border border-[#6ED3A7] bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-1.5 leading-none whitespace-nowrap box-border transition-colors"
                  >
                    <Volume2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{t('audio.normalSpeed')}</span>
                  </button>

                  <button
                    type="button"
                    data-testid="dictionary-speak-slow"
                    onClick={() => handlePlayAudio(activeEntry.word, true)}
                    className="h-9 px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-800 dark:text-[var(--text-primary)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 leading-none whitespace-nowrap box-border transition-colors"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    <span>{t('audio.slowSpeed')}</span>
                  </button>

                  <button
                    type="button"
                    data-testid="dictionary-save-vocab-btn"
                    aria-pressed={activeSaved}
                    onClick={() => handleToggleSaveEntry(activeEntry)}
                    className={`h-9 px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 leading-none whitespace-nowrap box-border transition-colors ${
                      activeSaved
                        ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-400 text-emerald-900 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
                        : 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white hover:bg-slate-800 dark:hover:bg-emerald-500'
                    }`}
                  >
                    {activeSaved ? (
                      <>
                        <BookmarkCheck className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                        <span>{t('dictionary.savedInDeck')}</span>
                      </>
                    ) : (
                      <>
                        <Bookmark className="w-3.5 h-3.5 shrink-0" />
                        <span>{t('dictionary.saveToDeck')}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {audioNotice && (
                <p
                  role="status"
                  className="text-xs font-medium text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-xl px-3 py-2"
                >
                  {t('dictionary.audioUnavailable')}
                </p>
              )}

              <div className="space-y-1">
                <p className="text-sm sm:text-base font-medium text-slate-800 dark:text-[var(--text-primary)] leading-relaxed">
                  {activeEntry.coreMeaning}
                </p>
                {(() => {
                  const gloss = getNativeGloss(activeEntry.translations);
                  if (!gloss) return null;
                  return (
                    <p
                      data-testid="dictionary-native-gloss"
                      className="text-xs sm:text-sm font-semibold text-emerald-800 dark:text-emerald-300"
                    >
                      {gloss}
                    </p>
                  );
                })()}
              </div>
            </header>

            {/* Quick Root Family Filter & Same-Root Word Jumpers */}
            {activeFamily && allFamilyMembers.length > 0 && (
              <section
                data-testid="dictionary-quick-root-family-bar"
                aria-label={t('dictionary.quickFamilyBarHeading')}
                className="rounded-xl border border-emerald-200/80 dark:border-emerald-800/70 bg-emerald-50/40 dark:bg-emerald-950/30 px-3.5 py-3 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">
                      <GitBranch className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                      <span>{t('dictionary.quickFamilyBarHeading')}</span>
                    </span>
                    <span className="text-[11px] font-mono font-semibold text-emerald-800 dark:text-emerald-300 bg-white/90 dark:bg-[var(--surface-card-alpha)] border border-emerald-200 dark:border-emerald-800/70 rounded-md px-2 py-0.5">
                      {activeFamily.origin}: {activeFamily.rootLabel}
                    </span>
                  </div>

                  <button
                    type="button"
                    data-testid="dictionary-quick-family-filter-btn"
                    aria-pressed={filters.familyId === activeEntry.familyId}
                    onClick={() => handleToggleQuickRootFamilyFilter(activeEntry.familyId)}
                    className={`h-8 px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 leading-none whitespace-nowrap box-border transition-colors ${
                      filters.familyId === activeEntry.familyId
                        ? 'bg-emerald-700 border-emerald-700 text-white shadow-2xs'
                        : 'bg-white dark:bg-[var(--surface-card)] border-emerald-200 dark:border-emerald-800/70 text-emerald-900 dark:text-emerald-300 hover:border-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60'
                    }`}
                  >
                    <span>
                      {filters.familyId === activeEntry.familyId
                        ? t('dictionary.quickFamilyFilterActive', {
                            root: activeFamily.rootLabel,
                          })
                        : t('dictionary.quickFamilyFilterOn', {
                            count: allFamilyMembers.length,
                          })}
                    </span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {allFamilyMembers.map((member) => {
                    const isCurrent = member.id === activeEntry.id;
                    return (
                      <motion.button
                        key={member.id}
                        type="button"
                        data-testid={`dictionary-quick-family-word-${member.id}`}
                        aria-current={isCurrent ? 'true' : undefined}
                        onClick={() => handleJumpToEntry(member)}
                        whileHover={
                          progress.reducedMotion || isCurrent
                            ? undefined
                            : { y: -2, scale: 1.03 }
                        }
                        whileTap={
                          progress.reducedMotion
                            ? undefined
                            : { y: 0, scale: 0.97 }
                        }
                        transition={
                          progress.reducedMotion ? { duration: 0 } : MORPH_SPRING
                        }
                        className={`h-8 px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center justify-center gap-1.5 leading-none whitespace-nowrap box-border transition-colors cursor-pointer ${
                          isCurrent
                            ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white shadow-xs'
                            : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-800 dark:text-[var(--text-primary)] hover:border-emerald-500 hover:bg-emerald-50/80 dark:hover:bg-[var(--surface-hover)]'
                        }`}
                      >
                        <span>{member.word}</span>
                        <span
                          className={`text-[10px] font-bold tabular-nums ${
                            isCurrent ? 'text-[#6ED3A7]' : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {member.cefr}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Section 1: Interactive Word Anatomy Blocks */}
            <section className="space-y-2.5" aria-label={t('dictionary.anatomyHeading')}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
                  {t('dictionary.anatomyHeading')}
                </h3>
                <span className="text-[11px] text-slate-500 dark:text-[var(--text-muted)]">
                  {t('dictionary.anatomyHint')}
                </span>
              </div>

              <div
                data-testid="dictionary-morpheme-blocks"
                className="flex flex-wrap items-stretch gap-2"
              >
                {activeEntry.morphemes.map((block, index) => {
                  const isFilteredMorph =
                    filters.morphKey.toLowerCase() === block.morphKey.toLowerCase();
                  const isJustClicked = clickedMorphPulse?.blockId === block.id;
                  return (
                    <React.Fragment key={block.id}>
                      {index > 0 && (
                        <span
                          aria-hidden="true"
                          className="self-center text-slate-300 font-bold text-sm select-none"
                        >
                          +
                        </span>
                      )}
                      <motion.button
                        type="button"
                        data-testid={`dictionary-morph-block-${block.id}`}
                        data-morph-kind={block.kind}
                        data-morph-glow={isFilteredMorph ? 'active' : 'idle'}
                        aria-pressed={isFilteredMorph}
                        onClick={() =>
                          handleClickMorphemeBlock(block.morphKey, block.id, block.kind)
                        }
                        whileHover={
                          progress.reducedMotion
                            ? undefined
                            : { y: -4, scale: 1.028 }
                        }
                        whileTap={
                          progress.reducedMotion
                            ? undefined
                            : { y: 0, scale: 0.965 }
                        }
                        animate={
                          progress.reducedMotion
                            ? undefined
                            : isFilteredMorph
                              ? { y: -2, scale: 1.018 }
                              : { y: 0, scale: 1 }
                        }
                        transition={
                          progress.reducedMotion ? { duration: 0 } : MORPH_SPRING
                        }
                        className={`relative overflow-hidden text-left rounded-xl border px-3 py-2 min-w-[120px] flex-1 sm:flex-initial cursor-pointer transition-[background-color,border-color,box-shadow,color] duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                          MORPH_STYLE_BY_KIND[block.kind]
                        } ${isFilteredMorph ? MORPH_ACTIVE_RING[block.kind] : ''}`}
                      >
                        <motion.span
                          aria-hidden="true"
                          initial={false}
                          animate={{ opacity: isFilteredMorph ? 1 : 0 }}
                          transition={{
                            duration: progress.reducedMotion ? 0 : 0.28,
                            ease: 'easeOut',
                          }}
                          className={`pointer-events-none absolute inset-0 rounded-xl ${MORPH_GLOW_OVERLAY[block.kind]}`}
                        />

                        <AnimatePresence>
                          {isJustClicked && !progress.reducedMotion && (
                            <motion.span
                              key={`pulse-${clickedMorphPulse.nonce}`}
                              aria-hidden="true"
                              initial={{ scale: 0.65, opacity: 0.72 }}
                              animate={{ scale: 1.32, opacity: 0 }}
                              exit={{ opacity: 0 }}
                              transition={{ duration: 0.48, ease: 'easeOut' }}
                              className={`pointer-events-none absolute inset-0 rounded-xl ${MORPH_GLOW_OVERLAY[block.kind]}`}
                            />
                          )}
                        </AnimatePresence>

                        <div className="relative z-10 flex items-center justify-between gap-2">
                          <span className="font-mono text-sm font-bold">
                            {block.text}
                          </span>
                          <span
                            className={`text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded-md transition-colors duration-300 ${
                              isFilteredMorph
                                ? MORPH_KIND_BADGE_ACTIVE[block.kind]
                                : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {t(`dictionary.morphKind.${block.kind}`)}
                          </span>
                        </div>
                        <p className="relative z-10 text-xs font-semibold mt-0.5 leading-snug">
                          {pickStudyCopy(block.literalMeaning)}
                        </p>
                        <p className="relative z-10 text-[11px] text-slate-700 dark:text-slate-300 mt-0.5 leading-snug">
                          {pickStudyCopy(block.functionNote)}
                        </p>
                      </motion.button>
                    </React.Fragment>
                  );
                })}
              </div>

              {sharingMorphemeEntries.length > 0 && (
                <motion.div
                  data-testid="dictionary-sharing-morpheme-list"
                  initial={progress.reducedMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: progress.reducedMotion ? 0 : 0.22, ease: 'easeOut' }}
                  className="pt-1 flex flex-wrap items-center gap-1.5 text-xs"
                >
                  <span className="font-semibold text-slate-600 dark:text-[var(--text-muted)] mr-1">
                    {t('dictionary.sharingMorphemeLabel', {
                      morph: filters.morphKey,
                    })}
                  </span>
                  {sharingMorphemeEntries.map((sib) => (
                    <button
                      key={sib.id}
                      type="button"
                      onClick={() => handleJumpToEntry(sib)}
                      className="h-8 px-2.5 rounded-lg border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-950 dark:text-emerald-300 font-semibold inline-flex items-center justify-center leading-none whitespace-nowrap box-border transition-colors"
                    >
                      {sib.word} ({sib.cefr})
                    </button>
                  ))}
                </motion.div>
              )}
            </section>

            {/* Section 2: Lightweight Visual Cue & Etymology Hook */}
            <section className="space-y-2.5" aria-label={t('dictionary.etymologyHeading')}>
              <DictionaryVisualCue
                motif={activeEntry.visualCue.motif}
                formula={activeEntry.visualCue.formula}
                caption={pickStudyCopy(activeEntry.visualCue.caption)}
                reducedMotion={progress.reducedMotion}
              />

              <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] px-3.5 py-2.5 space-y-1">
                <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">
                  {t('dictionary.etymologyHeading')}
                </p>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-[var(--text-secondary)] leading-relaxed">
                  {pickStudyCopy(activeEntry.etymologyHook)}
                </p>
              </div>
            </section>

            {/* Section 3: Watch Out / Nuance Contrast */}
            <section
              data-testid="dictionary-nuance-callout"
              className="rounded-xl border border-amber-200 dark:border-amber-500/25 bg-amber-50 dark:bg-[#1f1c18] p-3.5 sm:p-4 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-xs sm:text-sm font-bold text-amber-950 dark:text-amber-300 inline-flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>{t('dictionary.nuanceHeading')}</span>
                </h3>
                <span className="text-xs font-semibold text-amber-900 dark:text-amber-300">
                  {t('dictionary.nuanceCompare', {
                    word: activeEntry.nuanceContrast.compareWord,
                  })}
                </span>
              </div>

              <div className="space-y-1 text-xs text-slate-800 dark:text-[var(--text-primary)] leading-relaxed">
                <p>
                  <strong className="font-semibold text-amber-950 dark:text-amber-300">
                    {t('dictionary.nuanceTrap')}{' '}
                  </strong>
                  {pickStudyCopy(activeEntry.nuanceContrast.literalTrap)}
                </p>
                <p>
                  <strong className="font-semibold text-emerald-900 dark:text-emerald-300">
                    {t('dictionary.nuanceReal')}{' '}
                  </strong>
                  {pickStudyCopy(activeEntry.nuanceContrast.realUsage)}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <div className="rounded-lg border border-amber-200/80 dark:border-amber-800/70 bg-white dark:bg-[var(--surface-card)] px-3 py-2 text-xs text-slate-700 dark:text-[var(--text-secondary)]">
                  “
                  <InteractiveText
                    as="span"
                    text={activeEntry.nuanceContrast.exampleA}
                    track={progress.track}
                    showRussian={!scaffolding.englishImmersionOnly && progress.showRussian}
                    onSpeak={(word) => handlePlayAudio(word, false)}
                  />
                  ”
                </div>
                <div className="rounded-lg border border-emerald-200 dark:border-emerald-800/70 bg-white dark:bg-[var(--surface-card)] px-3 py-2 text-xs font-medium text-slate-900 dark:text-[var(--text-primary)]">
                  “
                  <InteractiveText
                    as="span"
                    text={activeEntry.nuanceContrast.exampleB}
                    highlightTerms={[activeEntry.word, activeEntry.lemma]}
                    track={progress.track}
                    showRussian={!scaffolding.englishImmersionOnly && progress.showRussian}
                    onSpeak={(word) => handlePlayAudio(word, false)}
                  />
                  ”
                </div>
              </div>
            </section>

            {/* Section 4: Comprehensible Input (i + 1) Examples with 1.0x / 0.78x Audio */}
            <section className="space-y-2.5" aria-label={t('dictionary.examplesHeading')}>
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
                {t('dictionary.examplesHeading')}
              </h3>

              <div className="space-y-2.5">
                {activeEntry.examples.map((ex, idx) => {
                  const exGloss = getNativeGloss(ex.translations);
                  return (
                    <div
                      key={`${activeEntry.id}-ex-${idx}`}
                      className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/60 dark:bg-[var(--surface-subtle)] p-3.5 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-slate-500 dark:text-[var(--text-muted)]">
                          {pickStudyCopy(ex.contextLabel)}
                          <span className="mx-1.5 text-slate-300" aria-hidden="true">
                            ·
                          </span>
                          <span className="font-mono text-emerald-800 dark:text-emerald-300">
                            {ex.iPlusOneFocus}
                          </span>
                        </span>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            data-testid={`dictionary-example-normal-${idx}`}
                            onClick={() => handlePlayAudio(ex.sentence, false)}
                            className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-[11px] font-semibold text-slate-800 dark:text-[var(--text-primary)] inline-flex items-center justify-center gap-1 leading-none whitespace-nowrap box-border"
                          >
                            <Volume2 className="w-3 h-3 text-emerald-700 dark:text-emerald-400 shrink-0" />
                            <span>{t('audio.normalSpeed')}</span>
                          </button>
                          <button
                            type="button"
                            data-testid={`dictionary-example-slow-${idx}`}
                            onClick={() => handlePlayAudio(ex.sentence, true)}
                            className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-[11px] font-semibold text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center justify-center gap-1 leading-none whitespace-nowrap box-border"
                          >
                            <Volume2 className="w-3 h-3 text-slate-600 dark:text-[var(--text-muted)] shrink-0" />
                            <span>{t('audio.slowSpeed')}</span>
                          </button>
                        </div>
                      </div>

                      <p className="text-sm font-semibold text-slate-900 dark:text-[var(--text-primary)] leading-relaxed">
                        “
                        <InteractiveText
                          as="span"
                          text={ex.sentence}
                          sentenceRu={
                            !scaffolding.englishImmersionOnly && exGloss
                              ? exGloss
                              : undefined
                          }
                          highlightTerms={[activeEntry.word, activeEntry.lemma]}
                          track={progress.track}
                          showRussian={
                            !scaffolding.englishImmersionOnly && progress.showRussian
                          }
                          onSpeak={(word) => handlePlayAudio(word, false)}
                        />
                        ”
                      </p>

                      {exGloss && (
                        <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] leading-relaxed">
                          {exGloss}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Section 5: Root Family Members & Part-of-Speech Shifts */}
            {(familySiblings.length > 0 || (activeEntry.posShifts?.length ?? 0) > 0) && (
              <section
                data-testid="dictionary-root-family-section"
                className="pt-4 border-t border-slate-100 dark:border-[var(--border-subtle)] space-y-3"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
                    {t('dictionary.familyHeading')}
                  </h3>
                  {activeFamily && (
                    <span className="text-xs text-slate-500 dark:text-[var(--text-muted)]">
                      {activeFamily.rootLabel} · {t('dictionary.familyRelatedCount', { count: familySiblings.length })}
                    </span>
                  )}
                </div>

                {activeEntry.posShifts && activeEntry.posShifts.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-[var(--text-muted)] uppercase tracking-wide">
                      {t('dictionary.posShiftsLabel')}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {activeEntry.posShifts.map((shift) => (
                        <div
                          key={`${shift.word}-${shift.partOfSpeech}`}
                          className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] px-3 py-2"
                        >
                          <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">
                            {shift.word}
                          </p>
                          <p className="text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
                            {shift.partOfSpeech}
                          </p>
                          <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)] mt-0.5">
                            {shift.meaning}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {familySiblings.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    {familySiblings.map((sib) => (
                      <button
                        key={sib.id}
                        type="button"
                        data-testid={`dictionary-family-jump-${sib.id}`}
                        onClick={() => handleJumpToEntry(sib)}
                        className="h-9 px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:border-emerald-400 hover:bg-emerald-50/40 dark:hover:bg-[var(--surface-hover)] text-xs font-semibold text-slate-800 dark:text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 leading-none whitespace-nowrap shrink-0 box-border transition-colors"
                      >
                        <span>{sib.word}</span>
                        <span className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] tabular-nums">
                          {sib.cefr}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Section 6: Explore in Catenglish Worlds */}
            {activeEntry.worldConnections.length > 0 && (
              <section className="pt-4 border-t border-slate-100 dark:border-[var(--border-subtle)] space-y-2.5">
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
                  {t('dictionary.exploreWorldsHeading')}
                </h3>
                <div className="flex flex-wrap items-center gap-2">
                  {activeEntry.worldConnections.map((conn, idx) => (
                    <button
                      key={`${conn.mode}-${idx}`}
                      type="button"
                      data-testid={`dictionary-world-link-${conn.mode}`}
                      onClick={() => handleNavigateWorld(conn.mode)}
                      className="min-h-[38px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:border-emerald-400 hover:bg-emerald-50/40 dark:hover:bg-[var(--surface-hover)] text-left inline-flex items-center gap-2 transition-colors"
                    >
                      <span className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">
                        {pickLocalizedCopy(conn.label, locale)}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-[var(--text-muted)]">
                        · {conn.detail}
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    </button>
                  ))}
                </div>
              </section>
            )}
          </article>
        </div>
      )}
      </>
      )}
    </div>
  );
};
