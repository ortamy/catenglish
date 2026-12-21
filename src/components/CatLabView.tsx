import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  Gauge,
  Glasses,
  Play,
  Search,
  Volume2,
  X,
} from 'lucide-react';
import {
  CAT_LAB_PRESETS,
  filterLabPresets,
  LAB_CATEGORY_OPTIONS,
  LabCategory,
  LabPreset,
} from '../data/catLabCatalog';
import { DASHBOARD_LESSON_STUBS } from '../data/curriculumIndex';
import { SlowMoPlaybackRate } from '../engine/slowMoPhysicsEngine';
import { AgeTrack, Lesson, SceneSpec } from '../types/learning';

interface CatLabViewProps {
  activeScene: SceneSpec;
  track: AgeTrack;
  showRussian: boolean;
  professorAccessories: boolean;
  playbackRate: SlowMoPlaybackRate;
  onSelectScene: (scene: SceneSpec) => void;
  onReplayScene: () => void;
  onToggleProfessor: () => void;
  onTogglePlaybackRate: () => void;
  onChangePlaybackRate?: (rate: SlowMoPlaybackRate) => void;
  onSpeak: (text: string) => void;
  onStartLesson: (lesson: Lesson) => void;
}

export const CatLabView: React.FC<CatLabViewProps> = ({
  activeScene,
  track,
  showRussian,
  professorAccessories,
  playbackRate,
  onSelectScene,
  onReplayScene,
  onToggleProfessor,
  onTogglePlaybackRate,
  onChangePlaybackRate,
  onSpeak,
  onStartLesson,
}) => {
  const [selectedPresetId, setSelectedPresetId] = useState<string>(() => {
    const match = CAT_LAB_PRESETS.find(
      (p) =>
        p.scene.sceneId === activeScene.sceneId && p.scene.action === activeScene.action
    );
    return match?.id ?? CAT_LAB_PRESETS[0].id;
  });
  const [category, setCategory] = useState<LabCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const current: LabPreset = useMemo(
    () =>
      CAT_LAB_PRESETS.find((p) => p.id === selectedPresetId) ??
      CAT_LAB_PRESETS.find(
        (p) =>
          p.scene.sceneId === activeScene.sceneId && p.scene.action === activeScene.action
      ) ??
      CAT_LAB_PRESETS[0],
    [selectedPresetId, activeScene.sceneId, activeScene.action]
  );

  const contrastPreset = useMemo(
    () =>
      current.contrastId
        ? CAT_LAB_PRESETS.find((p) => p.id === current.contrastId)
        : undefined,
    [current.contrastId]
  );

  const relatedLesson = useMemo(
    () =>
      current.relatedLessonId
        ? DASHBOARD_LESSON_STUBS.find((l) => l.id === current.relatedLessonId)
        : undefined,
    [current.relatedLessonId]
  );

  const filteredPresets = useMemo(
    () =>
      filterLabPresets(CAT_LAB_PRESETS, {
        category,
        query: searchQuery,
      }),
    [category, searchQuery]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<LabCategory, number> = {
      all: CAT_LAB_PRESETS.length,
      'action-verbs': 0,
      'space-vectors': 0,
      perspective: 0,
      'senses-mind': 0,
    };
    for (const preset of CAT_LAB_PRESETS) {
      counts[preset.category] += 1;
    }
    return counts;
  }, []);

  const hasSearch = searchQuery.trim().length > 0;
  const hasFilters = hasSearch || category !== 'all';

  const handleChoosePreset = (preset: LabPreset) => {
    setSelectedPresetId(preset.id);
    onSelectScene(preset.scene);
  };

  return (
    <div className="space-y-4">
      {/* Active Verb & Physics Inspector */}
      <section className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 sm:p-5 space-y-4">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400 tabular-nums">
              Tinkerdeny Verb Lab · {track} track · {CAT_LAB_PRESETS.length} scenes
            </p>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  data-testid="lab-slowmo-toggle"
                  onClick={onTogglePlaybackRate}
                  aria-pressed={playbackRate < 1}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                    playbackRate < 1
                      ? 'bg-emerald-600 border-emerald-700 text-white hover:bg-emerald-700'
                      : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  <Gauge className="w-4 h-4" />
                  <span className="tabular-nums">
                    {playbackRate < 1 ? `Slow-Mo ${playbackRate}x` : 'Slow-Mo Physics'}
                  </span>
                </button>
                {playbackRate < 1 && onChangePlaybackRate && (
                  <button
                    type="button"
                    data-testid="lab-slowmo-speed-switch"
                    onClick={() =>
                      onChangePlaybackRate(playbackRate === 0.5 ? 0.25 : 0.5)
                    }
                    title="Switch between 0.5x and 0.25x"
                    className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/45 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-xs font-bold text-emerald-900 dark:text-emerald-300 tabular-nums whitespace-nowrap transition-colors"
                  >
                    {playbackRate === 0.5 ? '0.25x' : '0.5x'}
                  </button>
                )}
              </div>

              <button
                type="button"
                data-testid="lab-professor-toggle"
                onClick={onToggleProfessor}
                aria-pressed={professorAccessories}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  professorAccessories
                    ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                    : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                }`}
              >
                <Glasses className="w-4 h-4" />
                <span>Professor Look</span>
              </button>
            </div>
          </div>

          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-[var(--text-primary)] text-balance">
              {current.keyword}
            </h1>
            <p className="text-sm text-slate-600 dark:text-[var(--text-muted)] mt-1 leading-relaxed">{current.summary}</p>
          </div>
        </div>

        {/* Live Sentence, Visual Vector Formula & 3D Physics Cue */}
        <div className="rounded-xl bg-slate-50 dark:bg-[var(--surface-subtle)] p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-[var(--text-muted)]">Matched English Example</p>
              <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-[var(--text-primary)] mt-0.5">
                {current.phrase}
              </p>
              {showRussian && (
                <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] mt-1">{current.ruPhrase}</p>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                data-testid="lab-replay-btn"
                onClick={onReplayScene}
                aria-label="Replay 3D action"
                title="Replay 3D animation"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-white dark:bg-[var(--surface-card)] border border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] transition-colors"
              >
                <Play className="w-4 h-4 fill-current text-emerald-700 dark:text-emerald-400" />
              </button>
              <button
                type="button"
                data-testid="lab-speak-btn"
                onClick={() => onSpeak(current.phrase)}
                aria-label={`Speak ${current.phrase}`}
                title="Speak sentence"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 transition-colors"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200/80 dark:border-[var(--border-hairline)] space-y-1.5">
            <p className="font-mono text-xs font-semibold text-emerald-800 dark:text-emerald-300 break-words">
              {current.vectorFormula}
            </p>
            <p className="text-xs text-slate-700 dark:text-[var(--text-secondary)] leading-relaxed">{current.physicsCue}</p>
            {showRussian && (
              <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] leading-relaxed">{current.ruPhysicsCue}</p>
            )}
          </div>

          {(contrastPreset || relatedLesson) && (
            <div className="pt-3 border-t border-slate-200/80 dark:border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2">
              {contrastPreset ? (
                <button
                  type="button"
                  data-testid="lab-contrast-flip"
                  onClick={() => handleChoosePreset(contrastPreset)}
                  className="min-h-[40px] px-3 py-2 rounded-xl bg-white dark:bg-[var(--surface-card)] border border-slate-200 dark:border-[var(--border-hairline)] hover:border-emerald-500 text-slate-800 dark:text-[var(--text-primary)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                  <span>Contrast: {contrastPreset.label}</span>
                </button>
              ) : (
                <span />
              )}

              {relatedLesson && (
                <button
                  type="button"
                  data-testid="lab-practice-lesson"
                  onClick={() => onStartLesson(relatedLesson)}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors sm:ml-auto"
                >
                  <BookOpen className="w-3.5 h-3.5 text-[#6ED3A7] shrink-0" />
                  <span>Lesson: {relatedLesson.title}</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Categorized Verb & Spatial Vector Explorer */}
      <section className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-[var(--text-primary)]">
            Verb &amp; Vector Explorer
          </h2>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-[var(--text-muted)] tabular-nums">
            <span>
              {filteredPresets.length} of {CAT_LAB_PRESETS.length} scenes
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setCategory('all');
                  setSearchQuery('');
                }}
                className="font-semibold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 whitespace-nowrap"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Segmented Bar */}
        <div
          role="tablist"
          aria-label="Filter Tinkerdeny scenes by verb category"
          className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-[var(--surface-muted)] rounded-xl"
        >
          {LAB_CATEGORY_OPTIONS.map((opt) => {
            const active = category === opt.id;
            const shortLabel =
              opt.id === 'all'
                ? 'All'
                : opt.id === 'action-verbs'
                  ? 'Actions'
                  : opt.id === 'space-vectors'
                    ? 'Space'
                    : opt.id === 'perspective'
                      ? 'Perspective'
                      : 'Senses';
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                data-testid={`lab-category-${opt.id}`}
                aria-selected={active}
                title={opt.label}
                onClick={() => setCategory(opt.id)}
                className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors tabular-nums ${
                  active
                    ? 'bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] shadow-xs'
                    : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
                }`}
              >
                {shortLabel} ({categoryCounts[opt.id]})
              </button>
            );
          })}
        </div>

        {/* Search Verbs & Vectors */}
        <div className="relative">
          <label htmlFor="lab-verb-search" className="sr-only">
            Search Tinkerdeny verbs, prepositions, or physics formulas
          </label>
          <Search
            className="w-4 h-4 text-slate-400 dark:text-[var(--text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="lab-verb-search"
            data-testid="lab-search-input"
            type="text"
            inputMode="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search verbs or vectors (e.g. pounce, raise, say, through)..."
            className="w-full min-h-[40px] pl-10 pr-10 py-2 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] focus:bg-white dark:focus:bg-[var(--surface-card)] text-xs sm:text-sm text-slate-900 dark:text-[var(--text-primary)] placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 transition-colors"
          />
          {hasSearch && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear verb search"
              className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-slate-400 dark:text-[var(--text-subtle)] hover:text-slate-800 dark:hover:text-[var(--text-primary)] hover:bg-slate-200/60 dark:hover:bg-[var(--surface-hover)]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Preset Grid */}
        {filteredPresets.length === 0 ? (
          <div className="py-6 text-center space-y-2.5 bg-slate-50 dark:bg-[var(--surface-subtle)] rounded-xl px-4">
            <p className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
              No 3D verbs match “{searchQuery}”
            </p>
            <p className="text-xs text-slate-500 dark:text-[var(--text-muted)]">
              Try another keyword or clear filters to explore all {CAT_LAB_PRESETS.length} verbs.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {category !== 'all' && hasSearch && (
                <button
                  type="button"
                  onClick={() => setCategory('all')}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-xs font-semibold transition-colors"
                >
                  Search all {CAT_LAB_PRESETS.length} verbs
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setCategory('all');
                  setSearchQuery('');
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-emerald-500 transition-colors"
              >
                Reset filters
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {filteredPresets.map((preset) => {
              const active = preset.id === current.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`lab-preset-${preset.id}`}
                  onClick={() => handleChoosePreset(preset)}
                  aria-pressed={active}
                  className={`min-h-[54px] px-3 py-2 rounded-xl border text-left transition-colors flex flex-col justify-center ${
                    active
                      ? 'bg-[#e8f8f0] dark:bg-emerald-950/45 border-emerald-500 text-slate-950 dark:text-[var(--text-primary)]'
                      : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-800 dark:text-[var(--text-primary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] hover:border-slate-300'
                  }`}
                >
                  <span
                    className={`text-[11px] font-medium truncate ${
                      active ? 'text-emerald-800 dark:text-emerald-300' : 'text-slate-500 dark:text-[var(--text-muted)]'
                    }`}
                  >
                    {preset.verbTag}
                  </span>
                  <span className="text-xs sm:text-sm font-bold truncate mt-0.5">
                    {preset.label}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
