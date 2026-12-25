import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Columns2,
  Gauge,
  Glasses,
  Maximize2,
  Minimize2,
  Play,
  Search,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import {
  CAT_LAB_PRESETS,
  filterLabPresets,
  LAB_CATEGORY_OPTIONS,
  type LabCategory,
  type LabPreset,
} from '../data/catLabCatalog';
import { DASHBOARD_LESSON_STUBS } from '../data/curriculumIndex';
import {
  QUIET_BOTTOM_SHEET_PRESET,
  QUIET_PANEL_PRESET,
} from '../engine/quietMotion';
import type {
  SlowMoPhysicsTelemetry,
  SlowMoPlaybackRate,
} from '../engine/slowMoPhysicsEngine';
import {
  countLabPresetsByCategory,
  resolveNextPresetForProp,
  resolvePrimaryPropForPreset,
  TINKERDENY_PROP_LABELS,
  type TinkerdenyLayoutMode,
  type TinkerdenySubMode,
} from '../engine/tinkerdenyShellEngine';
import { CatStage, type StagePhysicsOverride, type StageReactionType } from '../three/CatStage';
import type {
  AgeTrack,
  CatOutfitId,
  CatPersonaId,
  Lesson,
  SceneSpec,
} from '../types/learning';
import { ArcadeView } from './ArcadeView';
import { CatLabView } from './CatLabView';
import { PhysicsPuzzlesView } from './PhysicsPuzzlesView';

export interface TinkerdenyFullscreenShellProps {
  subMode: TinkerdenySubMode;
  onChangeSubMode: (mode: TinkerdenySubMode) => void;
  activeScene: SceneSpec;
  track: AgeTrack;
  showRussian: boolean;
  professorAccessories: boolean;
  catPersona: CatPersonaId;
  equippedOutfits: CatOutfitId[];
  reactionNonce: number;
  reactionType: StageReactionType;
  replayNonce: number;
  slowMoEnabled: boolean;
  playbackRate: SlowMoPlaybackRate;
  reducedMotion: boolean;
  staticSceneMode: boolean;
  solvedPuzzleIds: string[];
  puzzleOverride: StagePhysicsOverride | undefined;
  puzzleTelemetry: SlowMoPhysicsTelemetry | null;
  onTelemetrySample: (telemetry: SlowMoPhysicsTelemetry) => void;
  onSelectScene: (scene: SceneSpec) => void;
  onReplayScene: () => void;
  onToggleProfessor: () => void;
  onToggleSlowMo: () => void;
  onChangePlaybackRate: (rate: SlowMoPlaybackRate) => void;
  onToggleRussian: () => void;
  onSyncPuzzleStage: (payload: {
    scene: SceneSpec;
    physicsOverride: StagePhysicsOverride;
    replay?: boolean;
    reaction?: 'happy' | 'oops';
    autoEnableSlowMo?: boolean;
  }) => void;
  onSolvePuzzle: (
    puzzleId: string,
    xpReward: number
  ) => {
    awardedXp: number;
    alreadySolved: boolean;
    awardedCoins?: number;
    dailyGoalCoinsAwarded?: number;
  };
  onRecordMistake?: (payload: {
    id: string;
    lessonId: string;
    exerciseId: string;
    reviewTag: string;
    prompt: string;
    correctAnswer: string;
  }) => void;
  onSpeak: (text: string) => void;
  onCatTap: () => void;
  onStartLesson: (lesson: Lesson) => void;
  onBackToOverview: () => void;
  onBackToGames: () => void;
  onExitFullscreen: () => void;
}

const SHORT_CATEGORY_LABELS: Record<LabCategory, string> = {
  all: 'All',
  'action-verbs': 'Actions',
  'space-vectors': 'Space',
  perspective: 'Perspective',
  'senses-mind': 'Senses',
};

export const TinkerdenyFullscreenShell: React.FC<TinkerdenyFullscreenShellProps> = ({
  subMode,
  onChangeSubMode,
  activeScene,
  track,
  showRussian,
  professorAccessories,
  catPersona,
  equippedOutfits,
  reactionNonce,
  reactionType,
  replayNonce,
  slowMoEnabled,
  playbackRate,
  reducedMotion,
  staticSceneMode,
  solvedPuzzleIds,
  puzzleOverride,
  puzzleTelemetry,
  onTelemetrySample,
  onSelectScene,
  onReplayScene,
  onToggleProfessor,
  onToggleSlowMo,
  onChangePlaybackRate,
  onToggleRussian,
  onSyncPuzzleStage,
  onSolvePuzzle,
  onRecordMistake,
  onSpeak,
  onCatTap,
  onStartLesson,
  onBackToOverview,
  onBackToGames,
  onExitFullscreen,
}) => {
  const [layoutMode, setLayoutMode] = useState<TinkerdenyLayoutMode>('immersion');
  const [dockOpen, setDockOpen] = useState<boolean>(false);
  const [puzzlesDrawerOpen, setPuzzlesDrawerOpen] = useState<boolean>(true);
  const [selectedPresetId, setSelectedPresetId] = useState<string>(() => {
    const match = CAT_LAB_PRESETS.find(
      (p) =>
        p.scene.sceneId === activeScene.sceneId && p.scene.action === activeScene.action
    );
    return match?.id ?? CAT_LAB_PRESETS[0].id;
  });
  const [category, setCategory] = useState<LabCategory>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [propToast, setPropToast] = useState<string | null>(null);

  const currentPreset: LabPreset = useMemo(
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
      currentPreset.contrastId
        ? CAT_LAB_PRESETS.find((p) => p.id === currentPreset.contrastId)
        : undefined,
    [currentPreset.contrastId]
  );

  const relatedLesson = useMemo(
    () =>
      currentPreset.relatedLessonId
        ? DASHBOARD_LESSON_STUBS.find((l) => l.id === currentPreset.relatedLessonId)
        : undefined,
    [currentPreset.relatedLessonId]
  );

  const filteredPresets = useMemo(
    () =>
      filterLabPresets(CAT_LAB_PRESETS, {
        category,
        query: searchQuery,
      }),
    [category, searchQuery]
  );

  const categoryCounts = useMemo(
    () => countLabPresetsByCategory(CAT_LAB_PRESETS),
    []
  );

  const primaryPropId = useMemo(
    () => resolvePrimaryPropForPreset(currentPreset.id),
    [currentPreset.id]
  );

  useEffect(() => {
    if (!propToast) return;
    const timer = window.setTimeout(() => setPropToast(null), 1800);
    return () => window.clearTimeout(timer);
  }, [propToast]);

  const handleChoosePreset = useCallback(
    (preset: LabPreset) => {
      setSelectedPresetId(preset.id);
      onSelectScene(preset.scene);
    },
    [onSelectScene]
  );

  const handlePropTap = useCallback(
    (propId: string) => {
      if (subMode !== 'lab') return;
      const next = resolveNextPresetForProp(propId, currentPreset.id, CAT_LAB_PRESETS);
      if (!next) return;
      handleChoosePreset(next);
      setPropToast(`${TINKERDENY_PROP_LABELS[propId as keyof typeof TINKERDENY_PROP_LABELS] ?? propId} → ${next.label}`);
    },
    [currentPreset.id, handleChoosePreset, subMode]
  );

  const hasFilters = category !== 'all' || searchQuery.trim().length > 0;
  const isSplit = layoutMode === 'split';

  return (
    <div
      data-testid="tinkerdeny-fullscreen-shell"
      data-lab-submode={subMode}
      data-lab-layout={layoutMode}
      className="h-full w-full flex flex-col relative overflow-hidden bg-[#eef3f0] dark:bg-[var(--stage-backdrop)]"
    >
      {/* Unified Single-Line Shell Top Bar */}
      <header
        data-testid="active-mode-topbar"
        className="relative z-30 bg-white/95 dark:bg-[var(--surface-card)] border-b border-slate-200 dark:border-[var(--border-hairline)] px-2.5 sm:px-4 py-2 flex items-center justify-between gap-2 shrink-0"
      >
        {/* Left: Back / Breadcrumb */}
        <div className="flex items-center gap-1 min-w-0 shrink-0">
          <button
            type="button"
            data-testid="active-mode-back-overview"
            onClick={onBackToOverview}
            className="min-h-[36px] px-2 py-1 rounded-xl text-xs font-bold text-slate-800 dark:text-[var(--text-primary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Meowlab</span>
          </button>
          <span className="hidden md:inline text-slate-300 select-none shrink-0" aria-hidden="true">
            /
          </span>
          <button
            type="button"
            data-testid="active-mode-back-games"
            onClick={onBackToGames}
            className="hidden md:inline-flex min-h-[36px] px-2 py-1 rounded-xl text-xs font-semibold text-slate-500 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] items-center whitespace-nowrap shrink-0 transition-colors"
          >
            All Games
          </button>
        </div>

        {/* Center: Mode Switcher (Verb Lab / Arcade Mode / Physics Puzzles) */}
        <div
          role="tablist"
          aria-label="Meowlab workspace mode"
          className="flex items-center gap-0.5 p-1 bg-slate-100 dark:bg-[var(--surface-muted)] rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] overflow-x-auto no-scrollbar min-w-0"
        >
          <button
            type="button"
            role="tab"
            data-testid="lab-mode-explorer"
            aria-selected={subMode === 'lab'}
            onClick={() => onChangeSubMode('lab')}
            className={`min-h-[32px] px-2.5 sm:px-3 py-1 rounded-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              subMode === 'lab'
                ? 'bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] shadow-2xs'
                : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
            }`}
          >
            Verb Lab
          </button>
          <button
            type="button"
            role="tab"
            data-testid="lab-mode-arcade"
            aria-selected={subMode === 'arcade'}
            onClick={() => onChangeSubMode('arcade')}
            className={`min-h-[32px] px-2.5 sm:px-3 py-1 rounded-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              subMode === 'arcade'
                ? 'bg-slate-900 dark:bg-emerald-600 text-white shadow-2xs'
                : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
            }`}
          >
            Arcade Mode
          </button>
          <button
            type="button"
            role="tab"
            data-testid="lab-mode-puzzles"
            aria-selected={subMode === 'puzzles'}
            onClick={() => onChangeSubMode('puzzles')}
            className={`min-h-[32px] px-2.5 sm:px-3 py-1 rounded-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              subMode === 'puzzles'
                ? 'bg-emerald-600 text-white shadow-2xs'
                : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
            }`}
          >
            Meowphysics
          </button>
        </div>

        {/* Right: Split Layout Toggle + Exit */}
        <div className="flex items-center gap-1.5 shrink-0">
          {subMode !== 'arcade' && (
            <button
              type="button"
              data-testid="tinkerdeny-split-toggle"
              onClick={() =>
                setLayoutMode((prev) => (prev === 'immersion' ? 'split' : 'immersion'))
              }
              aria-pressed={isSplit}
              title={isSplit ? 'Switch to fullscreen 3D scene' : 'Switch to classic Split view'}
              className={`min-h-[36px] px-2.5 py-1 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                isSplit
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 text-emerald-900 dark:text-emerald-300'
                  : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
              }`}
            >
              {isSplit ? (
                <Maximize2 className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Columns2 className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="hidden sm:inline">{isSplit ? 'Scene' : 'Split'}</span>
            </button>
          )}

          <button
            type="button"
            data-testid="active-mode-exit-btn"
            onClick={onExitFullscreen}
            aria-label="Exit"
            className="min-h-[36px] px-2.5 sm:px-3 py-1 rounded-xl border border-slate-900 dark:border-emerald-500 bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <Minimize2 className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Exit</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      {subMode === 'arcade' ? (
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
          <div className="max-w-7xl w-full mx-auto px-3 sm:px-5 py-3 sm:py-4">
            <ArcadeView
              showRussian={showRussian}
              professorAccessories={professorAccessories}
              catPersona={catPersona}
              equippedOutfits={equippedOutfits}
              reducedMotion={reducedMotion}
              onSpeak={onSpeak}
              onCatTap={onCatTap}
            />
          </div>
        </div>
      ) : (
        /* Single persistent WebGL container shared between Verb Lab & Physics Puzzles and Immersion ↔ Split */
        <div
          className={
            isSplit
              ? 'flex-1 min-h-0 overflow-y-auto overscroll-contain'
              : 'flex-1 min-h-0 relative overflow-hidden'
          }
        >
          <div
            className={
              isSplit
                ? 'max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start'
                : 'w-full h-full relative'
            }
          >
            {/* Single CatStage Instance — NEVER remounted across subMode/layout toggles */}
            <div
              className={
                isSplit
                  ? 'lg:col-span-6 lg:sticky lg:top-4 h-[340px] sm:h-[480px] lg:h-[calc(100dvh-110px)] min-w-0'
                  : 'absolute inset-0 w-full h-full'
              }
            >
              <CatStage
                scene={activeScene}
                professorAccessories={professorAccessories}
                catPersona={catPersona}
                equippedOutfits={equippedOutfits}
                reactionNonce={reactionNonce}
                reactionType={reactionType}
                replayNonce={replayNonce}
                slowMoActive={slowMoEnabled}
                playbackRate={playbackRate}
                physicsOverride={subMode === 'puzzles' ? puzzleOverride : undefined}
                onTelemetrySample={subMode === 'puzzles' ? onTelemetrySample : undefined}
                onToggleSlowMo={onToggleSlowMo}
                onChangePlaybackRate={onChangePlaybackRate}
                reducedMotion={reducedMotion}
                staticSceneMode={staticSceneMode}
                hideTopLabel={!isSplit}
                hideBottomCaption={!isSplit && subMode === 'lab'}
                onReplay={onReplayScene}
                onCatTap={onCatTap}
                onPropTap={subMode === 'lab' ? handlePropTap : undefined}
                className={isSplit ? '' : 'rounded-none border-0'}
              />
            </div>

            {/* SPLIT MODE: Classic Side-by-Side Inspector */}
            {isSplit && (
              <div className="lg:col-span-6 min-w-0">
                {subMode === 'puzzles' ? (
                  <PhysicsPuzzlesView
                    solvedPuzzleIds={solvedPuzzleIds}
                    showRussian={showRussian}
                    slowMoEnabled={slowMoEnabled}
                    liveTelemetry={puzzleTelemetry}
                    onSyncPuzzleStage={onSyncPuzzleStage}
                    onToggleSlowMo={onToggleSlowMo}
                    onSpeak={onSpeak}
                    onToggleRussian={onToggleRussian}
                    onSolvePuzzle={onSolvePuzzle}
                    onRecordMistake={onRecordMistake}
                  />
                ) : (
                  <CatLabView
                    activeScene={activeScene}
                    track={track}
                    showRussian={showRussian}
                    professorAccessories={professorAccessories}
                    playbackRate={playbackRate}
                    onSelectScene={onSelectScene}
                    onReplayScene={onReplayScene}
                    onToggleProfessor={onToggleProfessor}
                    onTogglePlaybackRate={onToggleSlowMo}
                    onChangePlaybackRate={onChangePlaybackRate}
                    onSpeak={onSpeak}
                    onStartLesson={onStartLesson}
                  />
                )}
              </div>
            )}

            {/* IMMERSION MODE: In-World Verb Lab HUD + Collapsible Verb Dock */}
            {!isSplit && subMode === 'lab' && (
              <>
                {/* Subtle Interactive Prop Toast */}
                <AnimatePresence>
                  {propToast && (
                    <m.div
                      {...QUIET_PANEL_PRESET}
                      data-testid="tinkerdeny-prop-toast"
                      className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-20 rounded-full border border-emerald-300 bg-white/95 dark:bg-[var(--surface-card)] px-3.5 py-1.5 shadow-sm text-xs font-bold text-emerald-900 dark:text-emerald-300 inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>{propToast}</span>
                    </m.div>
                  )}
                </AnimatePresence>

                {/* Top-Left Active Verb Hint Pill (tapping prop hint) */}
                <div className="pointer-events-none absolute top-3 left-3 z-10 max-w-[min(360px,calc(100vw-160px))] hidden sm:block">
                  <div className="rounded-xl border border-slate-200/90 dark:border-[var(--border-hairline)] bg-white/90 dark:bg-[var(--stage-control-bg)] px-3 py-1.5 shadow-xs">
                    <p className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5 truncate">
                      <span>{currentPreset.verbTag}</span>
                      {primaryPropId && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-slate-600 dark:text-[var(--text-muted)]">
                            Tap {TINKERDENY_PROP_LABELS[primaryPropId]} in 3D
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                </div>

                {/* Bottom Overlay Stack: Collapsible Verb Dock + Translucent Phrase/Vector HUD */}
                <div className="pointer-events-none absolute inset-x-2.5 sm:inset-x-4 bottom-2.5 sm:bottom-3.5 z-20 flex flex-col items-center gap-2">
                  {/* Collapsible Verb Dock Drawer */}
                  <AnimatePresence>
                    {dockOpen && (
                      <m.section
                        key="verb-dock-panel"
                        data-testid="tinkerdeny-verb-dock"
                        aria-label="Verb Lab selector dock"
                        {...QUIET_BOTTOM_SHEET_PRESET}
                        className="pointer-events-auto w-full max-w-4xl rounded-2xl border border-slate-200/95 dark:border-[var(--border-hairline)] bg-white/95 dark:bg-[var(--surface-card)] shadow-xl p-3 sm:p-3.5 space-y-2.5 max-h-[46dvh] flex flex-col"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2 shrink-0">
                          <div
                            role="tablist"
                            aria-label="Filter Meowlab verbs"
                            className="flex items-center gap-0.5 p-1 bg-slate-100 dark:bg-[var(--surface-muted)] rounded-xl overflow-x-auto no-scrollbar shrink-0"
                          >
                            {LAB_CATEGORY_OPTIONS.map((opt) => {
                              const active = category === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  role="tab"
                                  data-testid={`lab-category-${opt.id}`}
                                  aria-selected={active}
                                  onClick={() => setCategory(opt.id)}
                                  className={`min-h-[30px] px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 tabular-nums transition-colors ${
                                    active
                                      ? 'bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] shadow-2xs'
                                      : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
                                  }`}
                                >
                                  {SHORT_CATEGORY_LABELS[opt.id]} ({categoryCounts[opt.id]})
                                </button>
                              );
                            })}
                          </div>

                          <div className="relative flex-1 min-w-0">
                            <Search
                              className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                              aria-hidden="true"
                            />
                            <input
                              data-testid="lab-search-input"
                              type="text"
                              inputMode="search"
                              value={searchQuery}
                              onChange={(e) => setSearchQuery(e.target.value)}
                              placeholder="Search verbs (pounce, stretch, peek out, over...)"
                              className="w-full min-h-[34px] pl-8 pr-8 py-1 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] text-xs text-slate-900 dark:text-[var(--text-primary)] placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
                            />
                            {hasFilters && (
                              <button
                                type="button"
                                onClick={() => {
                                  setCategory('all');
                                  setSearchQuery('');
                                }}
                                aria-label="Reset verb filters"
                                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md flex items-center justify-center text-slate-400 hover:text-slate-800 dark:hover:text-[var(--text-primary)]"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => setDockOpen(false)}
                            aria-label="Collapse Verb Dock"
                            className="hidden sm:flex min-w-[34px] min-h-[34px] rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-[var(--text-primary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] shrink-0"
                          >
                            <ChevronDown className="w-4 h-4" />
                          </button>
                        </div>

                        {filteredPresets.length === 0 ? (
                          <div className="py-5 text-center text-xs text-slate-500 dark:text-[var(--text-muted)]">
                            No verbs match “{searchQuery}”.
                          </div>
                        ) : (
                          <div className="overflow-y-auto overscroll-contain grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-1.5 pr-0.5">
                            {filteredPresets.map((preset) => {
                              const active = preset.id === currentPreset.id;
                              return (
                                <button
                                  key={preset.id}
                                  type="button"
                                  data-testid={`lab-preset-${preset.id}`}
                                  onClick={() => handleChoosePreset(preset)}
                                  aria-pressed={active}
                                  className={`min-h-[44px] px-2.5 py-1.5 rounded-xl border text-left transition-colors flex flex-col justify-center ${
                                    active
                                      ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-slate-950 dark:text-[var(--text-primary)]'
                                      : 'bg-slate-50/70 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-800 dark:text-[var(--text-primary)] hover:bg-white dark:hover:bg-[var(--surface-hover)] hover:border-slate-300'
                                  }`}
                                >
                                  <span className="text-[10px] font-medium text-emerald-700 dark:text-emerald-400 truncate">
                                    {preset.verbTag.split('·')[0].trim()}
                                  </span>
                                  <span className="text-xs font-bold truncate">
                                    {preset.label}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </m.section>
                    )}
                  </AnimatePresence>

                  {/* Translucent Active Verb Phrase + Vector Arrow + Action Bar */}
                  <div className="pointer-events-auto w-full max-w-4xl rounded-2xl border border-slate-200/95 dark:border-[var(--border-hairline)] bg-white/92 dark:bg-[var(--surface-card)] px-3.5 py-2.5 shadow-lg space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                          <span className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-[var(--text-primary)]">
                            {currentPreset.label}
                          </span>
                          <span className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-[var(--text-secondary)] truncate">
                            {currentPreset.phrase}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                          <span
                            data-testid="tinkerdeny-vector-formula"
                            className="font-mono text-[11px] font-bold text-emerald-800 dark:text-emerald-300"
                          >
                            {currentPreset.vectorFormula}
                          </span>
                          {showRussian && (
                            <span className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] truncate">
                              · {currentPreset.ruPhrase}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center flex-wrap gap-1.5 shrink-0">
                        <button
                          type="button"
                          data-testid="tinkerdeny-verb-dock-toggle"
                          onClick={() => setDockOpen((v) => !v)}
                          aria-expanded={dockOpen}
                          className={`min-h-[34px] px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                            dockOpen
                              ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                              : 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-400 text-emerald-900 dark:text-emerald-300 hover:bg-emerald-100'
                          }`}
                        >
                          {dockOpen ? (
                            <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>Verbs</span>
                        </button>

                        <button
                          type="button"
                          data-testid="lab-replay-btn"
                          onClick={onReplayScene}
                          aria-label="Replay 3D action"
                          className="min-h-[34px] px-2.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-slate-800 dark:text-[var(--text-primary)] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                        >
                          <Play className="w-3.5 h-3.5 fill-current text-emerald-700 dark:text-emerald-400 shrink-0" />
                          <span className="hidden sm:inline">Replay</span>
                        </button>

                        <button
                          type="button"
                          data-testid="lab-slowmo-toggle"
                          onClick={onToggleSlowMo}
                          aria-pressed={slowMoEnabled}
                          className={`min-h-[34px] px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 tabular-nums transition-colors ${
                            slowMoEnabled
                              ? 'bg-emerald-600 border-emerald-700 text-white hover:bg-emerald-700'
                              : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                          }`}
                        >
                          <Gauge className="w-3.5 h-3.5 shrink-0" />
                          <span>{slowMoEnabled ? `${playbackRate}x` : 'Slow-Mo'}</span>
                        </button>

                        {slowMoEnabled && (
                          <button
                            type="button"
                            data-testid="lab-slowmo-speed-switch"
                            onClick={() =>
                              onChangePlaybackRate(playbackRate === 0.5 ? 0.25 : 0.5)
                            }
                            className="min-h-[34px] px-2 rounded-xl border border-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-300 text-xs font-bold tabular-nums whitespace-nowrap shrink-0"
                          >
                            {playbackRate === 0.5 ? '0.25x' : '0.5x'}
                          </button>
                        )}

                        <button
                          type="button"
                          data-testid="lab-speak-btn"
                          onClick={() => onSpeak(currentPreset.phrase)}
                          aria-label={`Speak ${currentPreset.phrase}`}
                          className="min-w-[34px] min-h-[34px] rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 flex items-center justify-center shrink-0 transition-colors"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          data-testid="lab-professor-toggle"
                          onClick={onToggleProfessor}
                          aria-pressed={professorAccessories}
                          aria-label="Toggle Professor Look"
                          title="Professor Look"
                          className={`min-w-[34px] min-h-[34px] rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                            professorAccessories
                              ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                              : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-600 dark:text-[var(--text-muted)] hover:bg-slate-50'
                          }`}
                        >
                          <Glasses className="w-3.5 h-3.5" />
                        </button>

                        {contrastPreset && (
                          <button
                            type="button"
                            data-testid="lab-contrast-flip"
                            onClick={() => handleChoosePreset(contrastPreset)}
                            title={`Contrast: ${contrastPreset.label}`}
                            className="min-h-[34px] px-2.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:border-emerald-500 text-slate-800 dark:text-[var(--text-primary)] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                          >
                            <ArrowLeftRight className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                            <span className="hidden md:inline">{contrastPreset.label}</span>
                          </button>
                        )}

                        {relatedLesson && (
                          <button
                            type="button"
                            data-testid="lab-practice-lesson"
                            onClick={() => onStartLesson(relatedLesson)}
                            title={`Open lesson: ${relatedLesson.title}`}
                            className="hidden lg:inline-flex min-h-[34px] px-2.5 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 text-white text-xs font-semibold items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                          >
                            <BookOpen className="w-3.5 h-3.5 text-[#6ED3A7] shrink-0" />
                            <span>Lesson</span>
                            <ArrowRight className="w-3 h-3 shrink-0" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* IMMERSION MODE: Floating Right Drawer for Physics Puzzles */}
            {!isSplit && subMode === 'puzzles' && (
              <>
                <div className="absolute top-3 left-3 z-20 flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="tinkerdeny-puzzles-drawer-toggle"
                    onClick={() => setPuzzlesDrawerOpen((v) => !v)}
                    className="min-h-[36px] px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white/95 dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] text-xs font-bold shadow-sm inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    {puzzlesDrawerOpen ? (
                      <>
                        <X className="w-3.5 h-3.5" />
                        <span>Hide</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Puzzles</span>
                      </>
                    )}
                  </button>
                </div>

                <AnimatePresence>
                  {puzzlesDrawerOpen && (
                    <m.aside
                      key="puzzles-drawer"
                      data-testid="tinkerdeny-puzzles-drawer"
                      {...QUIET_PANEL_PRESET}
                      className="absolute top-14 right-3 bottom-3 z-20 w-[min(430px,calc(100vw-24px))] overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white/95 dark:bg-[var(--surface-card)] shadow-xl p-2.5"
                    >
                      <PhysicsPuzzlesView
                        solvedPuzzleIds={solvedPuzzleIds}
                        showRussian={showRussian}
                        slowMoEnabled={slowMoEnabled}
                        liveTelemetry={puzzleTelemetry}
                        onSyncPuzzleStage={onSyncPuzzleStage}
                        onToggleSlowMo={onToggleSlowMo}
                        onSpeak={onSpeak}
                        onToggleRussian={onToggleRussian}
                        onSolvePuzzle={onSolvePuzzle}
                        onRecordMistake={onRecordMistake}
                      />
                    </m.aside>
                  )}
                </AnimatePresence>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
