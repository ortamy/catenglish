import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Compass,
  Gauge,
  HelpCircle,
  Lock,
  Minus,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Target,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  buildPuzzlePreviewScene,
  evaluatePhysicsPuzzleAttempt,
  filterPhysicsPuzzlesByLevel,
  PHYSICS_LEVEL_FILTERS,
  PHYSICS_PUZZLES,
  PhysicsLevelFilter,
  PhysicsPuzzleDefinition,
  PuzzleEvaluationResult,
} from '../engine/physicsPuzzlesEngine';
import { createStudyAttemptGate } from '../engine/studyAttemptEngine';
import { SlowMoPhysicsTelemetry } from '../engine/slowMoPhysicsEngine';
import { StagePhysicsOverride } from '../three/CatStage';
import { SceneSpec } from '../types/learning';

interface PhysicsPuzzlesViewProps {
  solvedPuzzleIds: string[];
  showRussian: boolean;
  slowMoEnabled: boolean;
  liveTelemetry: SlowMoPhysicsTelemetry | null;
  onSyncPuzzleStage: (payload: {
    scene: SceneSpec;
    physicsOverride: StagePhysicsOverride;
    replay?: boolean;
    reaction?: 'happy' | 'oops';
    autoEnableSlowMo?: boolean;
  }) => void;
  onToggleSlowMo: () => void;
  onSpeak: (text: string) => void;
  onToggleRussian: () => void;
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
}

function getInitialTunerValue(puzzle: PhysicsPuzzleDefinition): number | undefined {
  return puzzle.tunerConfig?.initialValue;
}

export const PhysicsPuzzlesView: React.FC<PhysicsPuzzlesViewProps> = ({
  solvedPuzzleIds,
  showRussian,
  slowMoEnabled,
  liveTelemetry,
  onSyncPuzzleStage,
  onToggleSlowMo,
  onSpeak,
  onToggleRussian,
  onSolvePuzzle,
  onRecordMistake,
}) => {
  const [levelFilter, setLevelFilter] = useState<PhysicsLevelFilter>('ALL');
  const filteredPuzzles = useMemo(
    () => filterPhysicsPuzzlesByLevel(levelFilter),
    [levelFilter]
  );
  const [activePuzzleId, setActivePuzzleId] = useState<string>(PHYSICS_PUZZLES[0].id);
  const puzzle = useMemo(
    () => PHYSICS_PUZZLES.find((p) => p.id === activePuzzleId) ?? PHYSICS_PUZZLES[0],
    [activePuzzleId]
  );
  const puzzleIndex = useMemo(
    () => filteredPuzzles.findIndex((p) => p.id === puzzle.id),
    [filteredPuzzles, puzzle.id]
  );

  const [tunerValue, setTunerValue] = useState<number | undefined>(() =>
    getInitialTunerValue(puzzle)
  );
  const [selectedVectorId, setSelectedVectorId] = useState<string | null>(null);
  const [selectedBoundaryId, setSelectedBoundaryId] = useState<string | null>(null);
  const [capturedTimingPercent, setCapturedTimingPercent] = useState<number | null>(null);
  const [selectedPhrase, setSelectedPhrase] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [evaluation, setEvaluation] = useState<PuzzleEvaluationResult | null>(null);
  const [awardNotice, setAwardNotice] = useState<string | null>(null);
  const autoSlowMoRef = useRef(false);
  const feedbackRef = useRef<HTMLDivElement | null>(null);
  const actionGate = useRef(createStudyAttemptGate());
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resetAttempt = () => {
    actionGate.current.release('launch');
    if (feedbackTimerRef.current !== null) clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = null;
  };
  useEffect(() => () => { if (feedbackTimerRef.current !== null) clearTimeout(feedbackTimerRef.current); }, []);

  const buildOverride = (
    targetPuzzle: PhysicsPuzzleDefinition,
    tunerVal: number | undefined,
    markerStatus: 'target' | 'hit' | 'miss'
  ): StagePhysicsOverride => {
    const paramKind = targetPuzzle.tunerConfig?.paramKind;
    return {
      arcPeakY: paramKind === 'arcPeakY' ? tunerVal : undefined,
      reachScale: paramKind === 'reachScale' ? tunerVal : undefined,
      catScaleOverride: paramKind === 'catScale' ? tunerVal : undefined,
      targetMarker: {
        x: targetPuzzle.targetMarker.x,
        y: targetPuzzle.targetMarker.y,
        z: targetPuzzle.targetMarker.z,
        status: markerStatus,
      },
      showTrajectoryPreview: true,
    };
  };

  // Sync stage cleanly when switching puzzles
  const selectPuzzle = (nextPuzzle: PhysicsPuzzleDefinition) => {
    resetAttempt();
    const initVal = getInitialTunerValue(nextPuzzle);
    setActivePuzzleId(nextPuzzle.id);
    setTunerValue(initVal);
    setSelectedVectorId(null);
    setSelectedBoundaryId(null);
    setCapturedTimingPercent(null);
    setSelectedPhrase(null);
    setShowHint(false);
    setEvaluation(null);
    setAwardNotice(null);

    let nextSlowMoArg: boolean | undefined;
    if (nextPuzzle.requiresSlowMo) {
      autoSlowMoRef.current = true;
      nextSlowMoArg = true;
    } else if (autoSlowMoRef.current) {
      autoSlowMoRef.current = false;
      nextSlowMoArg = false;
    }

    onSyncPuzzleStage({
      scene: nextPuzzle.baseScene,
      physicsOverride: buildOverride(nextPuzzle, initVal, 'target'),
      replay: true,
      autoEnableSlowMo: nextSlowMoArg,
    });
  };

  const handleSelectLevelFilter = (nextFilter: PhysicsLevelFilter) => {
    setLevelFilter(nextFilter);
    const list = filterPhysicsPuzzlesByLevel(nextFilter);
    if (list.length > 0 && !list.some((p) => p.id === puzzle.id)) {
      selectPuzzle(list[0]);
    }
  };

  // Initial mount sync to Physics Puzzles stage
  useEffect(() => {
    onSyncPuzzleStage({
      scene: puzzle.baseScene,
      physicsOverride: buildOverride(puzzle, getInitialTunerValue(puzzle), 'target'),
      replay: true,
      autoEnableSlowMo: Boolean(puzzle.requiresSlowMo),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleTunerChange = (nextVal: number) => {
    const cfg = puzzle.tunerConfig;
    if (!cfg) return;
    const clamped = Math.max(cfg.min, Math.min(cfg.max, Number(nextVal.toFixed(2))));
    if (clamped === tunerValue) return;
    resetAttempt();
    setTunerValue(clamped);
    setEvaluation(null);
    setAwardNotice(null);
    onSyncPuzzleStage({
      scene: puzzle.baseScene,
      physicsOverride: buildOverride(puzzle, clamped, 'target'),
      replay: false,
    });
  };

  const handleSelectVector = (vectorId: string) => {
    if (vectorId === selectedVectorId) return;
    resetAttempt();
    setSelectedVectorId(vectorId);
    setEvaluation(null);
    setAwardNotice(null);
    const previewScene = buildPuzzlePreviewScene(puzzle, {
      selectedPhrase,
      selectedVectorId: vectorId,
    });
    onSyncPuzzleStage({
      scene: previewScene,
      physicsOverride: buildOverride(puzzle, tunerValue, 'target'),
      replay: true,
    });
  };

  const handleSelectBoundary = (boundaryId: string) => {
    if (boundaryId === selectedBoundaryId) return;
    resetAttempt();
    setSelectedBoundaryId(boundaryId);
    setEvaluation(null);
    setAwardNotice(null);
    const previewScene = buildPuzzlePreviewScene(puzzle, {
      selectedPhrase,
      selectedBoundaryId: boundaryId,
    });
    onSyncPuzzleStage({
      scene: previewScene,
      physicsOverride: buildOverride(puzzle, tunerValue, 'target'),
      replay: true,
    });
  };

  const handleLockCurrentFrame = () => {
    const pct = liveTelemetry?.progressPercent ?? 0;
    if (pct === capturedTimingPercent) return;
    resetAttempt();
    setCapturedTimingPercent(pct);
    setEvaluation(null);
    setAwardNotice(null);
  };

  const handleLaunchTest = () => {
    if (!actionGate.current.claim('launch')) return;
    const result = evaluatePhysicsPuzzleAttempt(puzzle, {
      selectedPhrase,
      tunerValue,
      selectedVectorId,
      selectedBoundaryId,
      capturedTimingPercent,
    });
    setEvaluation(result);

    const activeScene = buildPuzzlePreviewScene(puzzle, {
      selectedPhrase,
      tunerValue,
      selectedVectorId,
      selectedBoundaryId,
      capturedTimingPercent,
    });

    if (result.passed) {
      const xpRes = onSolvePuzzle(puzzle.id, puzzle.xpReward);
      const coinsPart =
        xpRes.awardedCoins && xpRes.awardedCoins > 0
          ? ` · +${xpRes.awardedCoins} Coins` +
            (xpRes.dailyGoalCoinsAwarded && xpRes.dailyGoalCoinsAwarded > 0
              ? ` (+${xpRes.dailyGoalCoinsAwarded} Daily Goal Bonus!)`
              : '')
          : '';
      setAwardNotice(
        xpRes.alreadySolved
          ? `Already solved — mastery confirmed!${coinsPart}`
          : `+${xpRes.awardedXp} XP${coinsPart}`
      );
      onSpeak(`${puzzle.sentenceBeforeGap} ${puzzle.correctPhrase} ${puzzle.sentenceAfterGap}`);
    } else {
      setAwardNotice(null);
      if (selectedPhrase !== null) {
        onRecordMistake?.({
          id: `game:physics:${puzzle.id}`,
          lessonId: 'meowphysics',
          exerciseId: puzzle.id,
          reviewTag: 'prepositions',
          prompt: `${puzzle.sentenceBeforeGap} ___ ${puzzle.sentenceAfterGap}`.trim(),
          correctAnswer: puzzle.correctPhrase,
        });
      }
    }

    onSyncPuzzleStage({
      scene: activeScene,
      physicsOverride: buildOverride(puzzle, tunerValue, result.markerStatus),
      replay: true,
      reaction: result.passed ? 'happy' : 'oops',
    });

    feedbackTimerRef.current = setTimeout(() => {
      const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
      feedbackRef.current?.scrollIntoView({ behavior, block: 'nearest' });
      feedbackTimerRef.current = null;
    }, 50);
  };

  const handleResetPuzzle = () => {
    selectPuzzle(puzzle);
  };

  const isSolved = solvedPuzzleIds.includes(puzzle.id);
  const solvedCount = PHYSICS_PUZZLES.filter((p) => solvedPuzzleIds.includes(p.id)).length;
  const navPool = filteredPuzzles.length > 0 ? filteredPuzzles : PHYSICS_PUZZLES;
  const nextPuzzle =
    navPool[((puzzleIndex >= 0 ? puzzleIndex : 0) + 1) % navPool.length] ?? navPool[0];

  const livePercent = liveTelemetry?.progressPercent ?? 0;
  const inTimingWindow =
    puzzle.timingWindow !== undefined &&
    livePercent >= puzzle.timingWindow.minPercent &&
    livePercent <= puzzle.timingWindow.maxPercent;

  return (
    <div className="space-y-3" data-testid="physics-puzzles-view">
      {/* Top Progress & Level Selector Strip */}
      <div className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-3 sm:p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-800/70 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:text-emerald-300 tabular-nums">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span data-testid="puzzle-solved-counter">
                {solvedCount}/{PHYSICS_PUZZLES.length} Solved
              </span>
            </span>
            <span className="text-xs text-slate-500 dark:text-[var(--text-muted)] hidden sm:inline truncate">
              Tune vectors &amp; clearances to land the 3D marker
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleRussian}
            className={`min-h-[30px] px-2.5 rounded-lg border text-xs font-semibold transition-colors ${
              showRussian
                ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
            }`}
          >
            {showRussian ? 'RU On' : 'EN / RU'}
          </button>
        </div>

        {/* Compact CEFR Band Filter Strip */}
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter puzzles by CEFR level">
          {PHYSICS_LEVEL_FILTERS.map((opt) => {
            const active = levelFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                data-testid={`physics-level-${opt.id}`}
                aria-pressed={active}
                onClick={() => handleSelectLevelFilter(opt.id)}
                className={`min-h-[28px] px-2.5 py-1 rounded-lg border text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                    : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Numbered Challenge Grid */}
        <div
          className="grid grid-cols-5 sm:grid-cols-6 gap-1.5"
          role="tablist"
          aria-label="Select physics puzzle challenge"
        >
          {filteredPuzzles.map((item) => {
            const active = item.id === puzzle.id;
            const done = solvedPuzzleIds.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                data-testid={`puzzle-tab-${item.order}`}
                aria-selected={active}
                aria-label={`Puzzle ${item.order}: ${item.title} (${item.level})`}
                onClick={() => selectPuzzle(item)}
                className={`min-h-[32px] px-1.5 py-1 rounded-lg border text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors tabular-nums ${
                  active
                    ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                    : done
                      ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-200 dark:border-emerald-800/70 text-emerald-900 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
                      : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]'
                }`}
              >
                <span>#{item.order}</span>
                <span
                  className={`text-[10px] font-semibold ${
                    active ? 'text-emerald-300' : 'text-slate-500 dark:text-[var(--text-muted)]'
                  }`}
                >
                  {item.level}
                </span>
                {done && (
                  <Check
                    className={`w-3 h-3 shrink-0 ${
                      active ? 'text-emerald-300' : 'text-emerald-600'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Active Puzzle Workspace Card */}
      <div className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-3.5 sm:p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center rounded-md bg-slate-900 dark:bg-emerald-600 px-2 py-0.5 text-[11px] font-bold text-white">
                {puzzle.level}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/70 px-2 py-0.5 text-[11px] font-semibold text-sky-900 dark:text-sky-300">
                <Compass className="w-3 h-3 text-sky-700 dark:text-sky-400" />
                {puzzle.mechanicLabel}
              </span>
              <span className="inline-flex items-center rounded-md bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 px-2 py-0.5 text-[11px] font-semibold text-amber-900 dark:text-amber-300 tabular-nums">
                +{puzzle.xpReward} XP
              </span>
              {isSolved && (
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-800/70 px-2 py-0.5 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  Solved
                </span>
              )}
            </div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-[var(--text-primary)]">
              {puzzle.order}. {puzzle.title}
            </h2>
            <p className="text-sm text-slate-700 dark:text-[var(--text-secondary)] leading-relaxed">
              {showRussian ? puzzle.ruPrompt : puzzle.prompt}
            </p>
          </div>

          <button
            type="button"
            onClick={handleResetPuzzle}
            aria-label="Reset current physics puzzle"
            title="Reset puzzle"
            className="min-w-[36px] min-h-[36px] rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] inline-flex items-center justify-center shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Target Zone Summary Strip */}
        <div className="rounded-xl bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] px-3.5 py-2.5 flex items-start gap-2.5">
          <Target className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="min-w-0 text-xs">
            <p className="font-bold text-slate-900 dark:text-[var(--text-primary)]">
              Target Marker: {puzzle.targetMarker.label}
            </p>
            <p className="text-slate-600 dark:text-[var(--text-muted)] mt-0.5">{puzzle.physicsGoal}</p>
          </div>
        </div>

        {/* Mechanic Control Area */}
        {puzzle.mechanic === 'trajectory-tuner' && puzzle.tunerConfig && (
          <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="puzzle-tuner-input"
                className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]"
              >
                {puzzle.tunerConfig.label}
              </label>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-medium text-slate-500 dark:text-[var(--text-muted)]">
                  {puzzle.tunerConfig.barrierNote}
                </span>
                <span
                  data-testid="puzzle-tuner-value"
                  className="rounded-md bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-800/70 px-2 py-0.5 text-xs font-bold text-emerald-900 dark:text-emerald-300 tabular-nums"
                >
                  {(tunerValue ?? puzzle.tunerConfig.initialValue).toFixed(2)}
                  {puzzle.tunerConfig.unit}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label={`Decrease ${puzzle.tunerConfig.label}`}
                onClick={() =>
                  handleTunerChange(
                    (tunerValue ?? puzzle.tunerConfig!.initialValue) -
                      puzzle.tunerConfig!.step
                  )
                }
                className="min-w-[36px] min-h-[36px] rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center justify-center shrink-0"
              >
                <Minus className="w-4 h-4" />
              </button>

              <input
                id="puzzle-tuner-input"
                data-testid="puzzle-tuner-slider"
                type="range"
                min={puzzle.tunerConfig.min}
                max={puzzle.tunerConfig.max}
                step={puzzle.tunerConfig.step}
                value={tunerValue ?? puzzle.tunerConfig.initialValue}
                onChange={(e) => handleTunerChange(Number(e.target.value))}
                className="flex-1 h-2 accent-emerald-600 cursor-pointer"
              />

              <button
                type="button"
                aria-label={`Increase ${puzzle.tunerConfig.label}`}
                onClick={() =>
                  handleTunerChange(
                    (tunerValue ?? puzzle.tunerConfig!.initialValue) +
                      puzzle.tunerConfig!.step
                  )
                }
                className="min-w-[36px] min-h-[36px] rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center justify-center shrink-0"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {puzzle.mechanic === 'vector-choice' && puzzle.vectorOptions && (
          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">
              1. Pick 3D Movement Vector (previews live on stage)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {puzzle.vectorOptions.map((opt) => {
                const selected = selectedVectorId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`puzzle-vector-${opt.id}`}
                    aria-pressed={selected}
                    onClick={() => handleSelectVector(opt.id)}
                    className={`rounded-xl border p-3 text-left transition-colors ${
                      selected
                        ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-500 ring-1 ring-emerald-500'
                        : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                    }`}
                  >
                    <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">{opt.label}</p>
                    <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)] mt-0.5">
                      {opt.vectorSummary}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {puzzle.mechanic === 'boundary-fit' && puzzle.boundaryOptions && (
          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">
              1. Configure Stage Boundary / Focus Zone
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {puzzle.boundaryOptions.map((opt) => {
                const selected = selectedBoundaryId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`puzzle-boundary-${opt.id}`}
                    aria-pressed={selected}
                    onClick={() => handleSelectBoundary(opt.id)}
                    className={`rounded-xl border p-3 text-left transition-colors ${
                      selected
                        ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-500 ring-1 ring-emerald-500'
                        : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                    }`}
                  >
                    <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">{opt.label}</p>
                    <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)] mt-0.5">{opt.specLabel}</p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {puzzle.mechanic === 'slowmo-timing' && puzzle.timingWindow && (
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/50 dark:bg-emerald-950/35 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">
                <Gauge className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <span>Slow-Mo Frame Lock ({puzzle.timingWindow.targetBadge})</span>
              </div>
              <button
                type="button"
                onClick={onToggleSlowMo}
                className={`min-h-[30px] px-2.5 rounded-lg border text-[11px] font-semibold transition-colors ${
                  slowMoEnabled
                    ? 'bg-emerald-600 border-emerald-700 text-white'
                    : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                }`}
              >
                {slowMoEnabled ? 'Slow-Mo Active' : 'Turn On Slow-Mo'}
              </button>
            </div>

            <p className="text-xs text-slate-700 dark:text-[var(--text-secondary)]">{puzzle.timingWindow.instruction}</p>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <div className="text-xs tabular-nums space-y-0.5">
                <p className="text-slate-700 dark:text-[var(--text-secondary)]">
                  Live Stage:{' '}
                  <span
                    className={`font-bold ${
                      inTimingWindow ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-900 dark:text-[var(--text-primary)]'
                    }`}
                  >
                    {livePercent}% · {liveTelemetry?.boundaryBadge ?? 'Ready'}
                  </span>
                </p>
                <p data-testid="puzzle-locked-frame-readout" className="text-slate-600 dark:text-[var(--text-muted)]">
                  Locked Frame:{' '}
                  <span className="font-bold text-slate-900 dark:text-[var(--text-primary)]">
                    {capturedTimingPercent !== null
                      ? `${capturedTimingPercent}%`
                      : 'Not locked yet'}
                  </span>
                </p>
              </div>

              <button
                type="button"
                data-testid="puzzle-lock-frame"
                onClick={handleLockCurrentFrame}
                className="min-h-[36px] px-3 rounded-lg bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Lock className="w-3.5 h-3.5 text-emerald-300" />
                Lock Current Frame
              </button>
            </div>
          </div>
        )}

        {/* Phrase Completion Section */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">
              Complete the Spatial Phrase
            </p>
            <button
              type="button"
              onClick={() =>
                onSpeak(
                  `${puzzle.sentenceBeforeGap} ${selectedPhrase ?? '___'} ${puzzle.sentenceAfterGap}`
                )
              }
              aria-label="Listen to puzzle sentence"
              className="min-h-[30px] px-2 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-600 dark:text-[var(--text-muted)] inline-flex items-center gap-1 text-[11px] font-semibold"
            >
              <Volume2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              Listen
            </button>
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] px-3.5 py-2.5 text-sm font-medium text-slate-900 dark:text-[var(--text-primary)] leading-relaxed">
            <span>{puzzle.sentenceBeforeGap} </span>
            <span
              className={`inline-flex items-center rounded-md px-2 py-0.5 mx-0.5 text-xs font-bold border ${
                selectedPhrase
                  ? 'bg-emerald-100 dark:bg-emerald-900/50 border-emerald-300 dark:border-emerald-700/80 text-emerald-950 dark:text-emerald-300'
                  : 'bg-white dark:bg-[var(--surface-card)] border-dashed border-slate-400 text-slate-500 dark:text-[var(--text-muted)]'
              }`}
            >
              {selectedPhrase ?? '_____'}
            </span>
            <span> {puzzle.sentenceAfterGap}</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {puzzle.phraseOptions.map((option) => {
              const selected = selectedPhrase === option;
              return (
                <button
                  key={option}
                  type="button"
                  data-testid={`puzzle-phrase-${option}`}
                  aria-pressed={selected}
                  onClick={() => {
                    if (option === selectedPhrase) return;
                    resetAttempt();
                    setSelectedPhrase(option);
                    setEvaluation(null);
                    setAwardNotice(null);
                  }}
                  className={`min-h-[40px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-colors ${
                    selected
                      ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                      : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-800 dark:text-[var(--text-primary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>
        </div>

        {/* Primary Action & Hint Row */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            data-testid="puzzle-launch-test"
            disabled={evaluation !== null}
            onClick={handleLaunchTest}
            className="flex-1 min-w-[180px] min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Play className="w-4 h-4 fill-current" />
            Launch Physics Test
          </button>

          <button
            type="button"
            onClick={() => setShowHint((h) => !h)}
            aria-expanded={showHint}
            className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-700 dark:text-[var(--text-secondary)] text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <HelpCircle className="w-4 h-4 text-amber-600" />
            {showHint ? 'Hide Hint' : 'Hint'}
          </button>
        </div>

        {showHint && (
          <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 px-3.5 py-2.5 text-xs text-amber-950 dark:text-amber-300 leading-relaxed">
            {showRussian ? puzzle.ruHint : puzzle.hint}
          </div>
        )}

        {/* Evaluation Result Feedback */}
        {evaluation && (
          <div
            ref={feedbackRef}
            data-testid="puzzle-feedback"
            data-passed={evaluation.passed ? 'true' : 'false'}
            role="status" aria-live="polite"
            className={`rounded-xl border p-3.5 space-y-2 ${
              evaluation.passed
                ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-200 dark:border-emerald-800/70 text-emerald-950 dark:text-emerald-300'
                : 'bg-rose-50 dark:bg-rose-950/35 border-rose-200 dark:border-rose-800/70 text-rose-950'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2">
                {evaluation.passed ? (
                  <Sparkles className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1 text-xs">
                  <p className="font-bold">
                    {evaluation.passed ? 'Physics Target Hit!' : 'Check Physics & Phrase'}
                  </p>
                  <p>{evaluation.physicsFeedback}</p>
                  <p className="font-medium">{evaluation.phraseFeedback}</p>
                  {evaluation.passed && (
                    <p className="text-emerald-800 dark:text-emerald-300 pt-0.5">{puzzle.successPhysicsNote}</p>
                  )}
                </div>
              </div>

              {awardNotice && (
                <span className="shrink-0 rounded-md bg-white dark:bg-[var(--surface-card)] border border-emerald-200 dark:border-emerald-800/70 px-2 py-0.5 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                  {awardNotice}
                </span>
              )}
            </div>

            {evaluation.passed && (
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  data-testid="puzzle-next"
                  onClick={() => selectPuzzle(nextPuzzle)}
                  className="min-h-[36px] px-3.5 rounded-lg bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  Next Puzzle (#{nextPuzzle.order})
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
