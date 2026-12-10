import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  GripHorizontal,
  Lightbulb,
  ListChecks,
  LocateFixed,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { playCorrectSound, playWrongSound } from '../audio/soundEffects';
import { CURRICULUM_LESSONS } from '../data/curriculum';
import { WORD_DETECTIVE_CASES } from '../data/wordDetectiveCases';
import { useClampedCardDrag } from '../hooks/useClampedCardDrag';
import { shuffleDeterministically } from '../engine/progressEngine';
import { getLessonBridgeForDetectiveCase } from '../engine/worldBridgeEngine';
import { StageWordAssemblyConfig } from '../three/CatStage';
import type { SpeakOptions } from '../audio/ttsVoices';
import { SceneSpec, UserProgress, WordDetectiveCase } from '../types/learning';

interface SleuthpawyFullscreenShellProps {
  progress: UserProgress;
  initialCaseId?: { caseId: string; nonce: number } | null;
  stageNode: React.ReactNode;
  onSyncScene: (scene: SceneSpec, reactionType?: 'happy' | 'oops' | 'pet') => void;
  onSyncWordAssembly: (config: StageWordAssemblyConfig | undefined) => void;
  onSpeak: (text: string, options?: SpeakOptions) => void;
  onSolveCase: (caseId: string, xpReward?: number) => {
    awardedXp: number;
    alreadySolved: boolean;
    awardedCoins?: number;
    dailyGoalCoinsAwarded?: number;
  };
  onSwitchToQuickView: () => void;
  onExit: () => void;
  onPracticeLesson?: (lessonId: string) => void;
}

export const SleuthpawyFullscreenShell: React.FC<SleuthpawyFullscreenShellProps> = ({
  progress,
  initialCaseId,
  stageNode,
  onSyncScene,
  onSyncWordAssembly,
  onSpeak,
  onSolveCase,
  onSwitchToQuickView,
  onExit,
  onPracticeLesson,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [hintOpen, setHintOpen] = useState(true);
  const [clueCollapsed, setClueCollapsed] = useState(false);
  const [collectedBlockIds, setCollectedBlockIds] = useState<string[]>([]);
  const [fullSequenceNonce, setFullSequenceNonce] = useState(0);
  const [selectedContrast, setSelectedContrast] = useState<'A' | 'B'>('A');
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ correct: boolean; message: string } | null>(null);
  const clueCardRef = useRef<HTMLDivElement | null>(null);

  const activeCase: WordDetectiveCase =
    WORD_DETECTIVE_CASES[activeIndex] ?? WORD_DETECTIVE_CASES[0];
  const isSolved = progress.solvedDetectiveIds.includes(activeCase.id);
  const lessonBridge = useMemo(
    () => getLessonBridgeForDetectiveCase(activeCase, CURRICULUM_LESSONS),
    [activeCase]
  );

  useEffect(() => {
    if (!initialCaseId) return;
    const idx = WORD_DETECTIVE_CASES.findIndex((c) => c.id === initialCaseId.caseId);
    if (idx >= 0) {
      setActiveIndex(idx);
    }
  }, [initialCaseId]);

  const shuffledOptions = useMemo(
    () => shuffleDeterministically(activeCase.options, activeCase.id),
    [activeCase.id, activeCase.options]
  );

  const blocks = useMemo(
    () =>
      activeCase.wordBlocks.map((b, idx) => ({
        id: `fs-${activeCase.id}-${idx}`,
        text: b.text,
        kind: b.kind,
        meaning: b.meaning,
      })),
    [activeCase.id, activeCase.wordBlocks]
  );

  const roomLabel = useMemo(() => {
    if (activeCase.scene.sceneId === 'word-blocks') {
      return 'Brick Word-Block Room';
    }
    return `Mystery Room · ${activeCase.clueStrategyLabel}`;
  }, [activeCase.clueStrategyLabel, activeCase.scene.sceneId]);

  const {
    offset,
    isDragging,
    hasMoved,
    resetPosition,
    dragHandleProps,
  } = useClampedCardDrag(clueCardRef, {
    margin: 8,
    reclampKey: `${activeCase.id}-${clueCollapsed}-${hintOpen}`,
  });

  // Escape exits fullscreen and body scrolling is locked while active
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onExit();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onExit]);

  // Sync 3D stage scene whenever active mystery case changes
  useEffect(() => {
    setCollectedBlockIds([]);
    setSelectedContrast('A');
    setSelectedOption(null);
    setFeedback(null);

    if (activeCase.contrast) {
      onSyncScene(activeCase.contrast.sceneA);
    } else {
      onSyncScene(activeCase.scene);
    }
  }, [activeCase, onSyncScene]);

  // Sync interactive 3D word blocks when the active case uses word blocks
  useEffect(() => {
    const usesBlocks =
      !activeCase.contrast &&
      (activeCase.scene.sceneId === 'word-blocks' || collectedBlockIds.length > 0);
    if (!usesBlocks || blocks.length === 0) {
      onSyncWordAssembly(undefined);
      return;
    }

    onSyncWordAssembly({
      seed: `sleuthpawy-fs-${activeCase.id}`,
      mode: 'morpheme',
      blocks,
      collectedIds: collectedBlockIds,
      deliveryStyle: 'carry',
      fullSequenceNonce,
      onSelectBlock: (blockId) => {
        setCollectedBlockIds((prev) =>
          prev.includes(blockId) ? prev.filter((id) => id !== blockId) : [...prev, blockId]
        );
      },
      onAssembleAll: () => {
        setCollectedBlockIds(blocks.map((b) => b.id));
        setFullSequenceNonce((n) => n + 1);
      },
      onReset: () => {
        setCollectedBlockIds([]);
      },
    });
  }, [activeCase.contrast, activeCase.id, activeCase.scene.sceneId, blocks, collectedBlockIds, fullSequenceNonce, onSyncWordAssembly]);

  useEffect(() => {
    return () => {
      onSyncWordAssembly(undefined);
    };
  }, [onSyncWordAssembly]);

  const handleStepCase = (delta: number) => {
    const len = WORD_DETECTIVE_CASES.length;
    setActiveIndex((prev) => (prev + delta + len) % len);
  };

  const handleCheckGuess = () => {
    if (!selectedOption) return;
    const correct = selectedOption === activeCase.correctMeaning;
    if (correct) {
      playCorrectSound(progress.soundEnabled);
      const res = onSolveCase(activeCase.id, 15);
      setFeedback({
        correct: true,
        message: res.alreadySolved
          ? `Solved! ${activeCase.explanation}`
          : `Case cracked (+${res.awardedXp} XP)! ${activeCase.explanation}`,
      });
      if (activeCase.scene.sceneId === 'word-blocks' && !activeCase.contrast) {
        setCollectedBlockIds(blocks.map((b) => b.id));
        setFullSequenceNonce((n) => n + 1);
      }
      onSyncScene({ ...activeCase.scene, action: 'discover', mood: 'happy' }, 'happy');
    } else {
      playWrongSound(progress.soundEnabled);
      setFeedback({
        correct: false,
        message: 'Not quite — check the word blocks or contrast scene and try again.',
      });
      onSyncScene(activeCase.scene, 'oops');
    }
  };

  return (
    <div
      data-testid="sleuthpawy-fullscreen-shell"
      className="fixed inset-0 z-50 bg-slate-950 flex flex-col"
    >
      {/* Minimal Top HUD */}
      <header
        data-testid="sleuthpawy-fullscreen-hud"
        className="h-14 shrink-0 bg-slate-950 border-b border-slate-800 px-3 sm:px-5 flex items-center justify-between gap-2 text-white"
      >
        {/* Left: Room / Case Label + Quick Case Stepper */}
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => handleStepCase(-1)}
              aria-label="Previous mystery case"
              className="min-w-[36px] min-h-[36px] rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 inline-flex items-center justify-center"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleStepCase(1)}
              aria-label="Next mystery case"
              className="min-w-[36px] min-h-[36px] rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 inline-flex items-center justify-center"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-white truncate">
              Case {activeIndex + 1}/{WORD_DETECTIVE_CASES.length} · “{activeCase.word}”{' '}
              <span className="font-mono text-emerald-400">{activeCase.level}</span>
            </p>
            <p className="text-[11px] text-slate-400 truncate">{roomLabel}</p>
          </div>
        </div>

        {/* Right: Hint Toggle, Quick View & Exit */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="sleuthpawy-fullscreen-hint-btn"
            onClick={() => setHintOpen((v) => !v)}
            aria-pressed={hintOpen}
            className={`min-h-[38px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
              hintOpen
                ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                : 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-white'
            }`}
          >
            <Lightbulb className="w-3.5 h-3.5 shrink-0" />
            <span>{hintOpen ? 'Hide Hint' : 'Hint'}</span>
          </button>

          <button
            type="button"
            onClick={onSwitchToQuickView}
            aria-label="Open Quick Word and Case View"
            title="Quick Word & Case View"
            className="hidden sm:inline-flex min-h-[38px] px-3 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-semibold items-center gap-1.5 transition-colors"
          >
            <ListChecks className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Cases</span>
          </button>

          <button
            type="button"
            data-testid="sleuthpawy-fullscreen-exit-btn"
            onClick={onExit}
            className="min-h-[38px] px-3 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <X className="w-3.5 h-3.5 shrink-0" />
            <span>Exit</span>
          </button>
        </div>
      </header>

      {/* Main Full-Screen 3D Stage */}
      <div className="relative flex-1 min-h-0">
        {stageNode}

        {/* Floating Quick Prompt Strip when Hint Drawer is collapsed */}
        {!hintOpen && (
          <div className="pointer-events-none absolute bottom-4 left-3 right-3 flex justify-center">
            <button
              type="button"
              onClick={() => setHintOpen(true)}
              className="pointer-events-auto max-w-xl rounded-2xl bg-white/95 border border-slate-200 px-4 py-2.5 shadow-lg text-left flex items-center justify-between gap-3 hover:border-emerald-400 transition-colors"
            >
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-emerald-700">
                  Target: {activeCase.word} {isSolved ? '· Solved' : ''}
                </p>
                <p className="text-xs text-slate-800 truncate">{activeCase.sentence}</p>
              </div>
              <span className="shrink-0 text-xs font-bold text-emerald-700">
                Inspect Clue →
              </span>
            </button>
          </div>
        )}

        {/* Interactive Clue & Mystery Case Overlay (Draggable & Collapsible) */}
        {hintOpen && (
          <div
            ref={clueCardRef}
            data-testid="sleuthpawy-fullscreen-hint-panel"
            style={
              hasMoved
                ? { transform: `translate3d(${offset.x}px, ${offset.y}px, 0)` }
                : undefined
            }
            className={`absolute bottom-3 left-3 right-3 sm:left-auto sm:right-4 ${
              clueCollapsed ? 'sm:w-[340px]' : 'sm:w-[430px]'
            } max-h-[68vh] overflow-y-auto rounded-2xl border bg-white shadow-2xl z-30 ${
              isDragging
                ? 'border-emerald-400 ring-2 ring-emerald-200'
                : 'border-slate-200'
            } ${clueCollapsed ? 'p-2.5 sm:p-3' : 'p-3.5 sm:p-4 space-y-3'}`}
          >
            {/* Draggable Header Bar */}
            <div
              data-testid="sleuthpawy-fullscreen-clue-drag-handle"
              {...dragHandleProps}
              title="Drag to move clue card (double-click to reset)"
              className={`touch-none select-none cursor-grab active:cursor-grabbing flex items-start justify-between gap-2 ${
                clueCollapsed ? '' : 'pb-2 border-b border-slate-100'
              }`}
            >
              <div className="flex items-start gap-2 min-w-0">
                <GripHorizontal
                  aria-hidden="true"
                  className="w-4 h-4 text-slate-400 shrink-0 mt-0.5"
                />
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-emerald-700 truncate">
                    {activeCase.clueStrategyLabel} · {activeCase.level}
                  </p>
                  {clueCollapsed ? (
                    <p className="text-xs font-bold text-slate-900 truncate">
                      Target: {activeCase.word}
                      <span className="font-normal text-slate-500">
                        {isSolved ? ' · Solved' : ` · ${blocks.length} blocks`}
                      </span>
                    </p>
                  ) : (
                    <p className="text-sm font-bold text-slate-900 mt-0.5">
                      “{activeCase.sentence}”
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {hasMoved && (
                  <button
                    type="button"
                    data-testid="sleuthpawy-fullscreen-clue-reset-pos"
                    onClick={resetPosition}
                    aria-label="Reset clue card position"
                    title="Reset position"
                    className="min-w-[32px] min-h-[32px] rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 inline-flex items-center justify-center"
                  >
                    <LocateFixed className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onSpeak(activeCase.sentence, { role: 'detective' })}
                  aria-label="Hear sentence"
                  title="Hear sentence"
                  className="min-w-[34px] min-h-[34px] rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 inline-flex items-center justify-center shrink-0"
                >
                  <Volume2 className="w-3.5 h-3.5 text-emerald-700" />
                </button>
                <button
                  type="button"
                  data-testid="sleuthpawy-fullscreen-clue-collapse-btn"
                  onClick={() => setClueCollapsed((v) => !v)}
                  aria-expanded={!clueCollapsed}
                  aria-label={clueCollapsed ? 'Expand clue card' : 'Collapse clue card'}
                  title={clueCollapsed ? 'Expand clue' : 'Collapse clue'}
                  className="min-w-[34px] min-h-[34px] rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 inline-flex items-center justify-center shrink-0"
                >
                  {clueCollapsed ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {!clueCollapsed && (
              <>
                {/* Word-Block Clues */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-600">Word-Block Clues</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setCollectedBlockIds(blocks.map((b) => b.id));
                          setFullSequenceNonce((n) => n + 1);
                        }}
                        className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold inline-flex items-center gap-1"
                      >
                        <Sparkles className="w-3 h-3" />
                        Assemble
                      </button>
                      {collectedBlockIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setCollectedBlockIds([])}
                          className="px-2 py-1 rounded-lg border border-slate-200 text-slate-700 text-[11px] font-semibold inline-flex items-center gap-1"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Scatter
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {blocks.map((block) => {
                      const collected = collectedBlockIds.includes(block.id);
                      return (
                        <button
                          key={block.id}
                          type="button"
                          onClick={() =>
                            setCollectedBlockIds((prev) =>
                              prev.includes(block.id)
                                ? prev.filter((id) => id !== block.id)
                                : [...prev, block.id]
                            )
                          }
                          className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1 transition-colors ${
                            collected
                              ? 'bg-emerald-600 border-emerald-700 text-white'
                              : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100'
                          }`}
                        >
                          <span>{block.text}</span>
                          <span
                            className={`text-[10px] font-normal ${
                              collected ? 'text-emerald-100' : 'text-slate-500'
                            }`}
                          >
                            ({block.meaning})
                          </span>
                          {collected && <CheckCircle2 className="w-3 h-3 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Contrast toggle when case has contrast */}
                {activeCase.contrast && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedContrast('A');
                        onSyncScene(activeCase.contrast!.sceneA);
                      }}
                      className={`flex-1 py-1.5 px-2.5 rounded-lg border text-xs font-semibold ${
                        selectedContrast === 'A'
                          ? 'bg-slate-900 border-slate-900 text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      {activeCase.contrast.labelA}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedContrast('B');
                        onSyncScene(activeCase.contrast!.sceneB);
                      }}
                      className={`flex-1 py-1.5 px-2.5 rounded-lg border text-xs font-semibold ${
                        selectedContrast === 'B'
                          ? 'bg-slate-900 border-slate-900 text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      {activeCase.contrast.labelB}
                    </button>
                  </div>
                )}

                {/* Guess Options */}
                <div className="space-y-1.5">
                  {shuffledOptions.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        setSelectedOption(opt);
                        setFeedback(null);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl border text-xs font-medium transition-colors ${
                        selectedOption === opt
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold'
                          : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleCheckGuess}
                  disabled={!selectedOption}
                  className="w-full min-h-[40px] rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold transition-colors"
                >
                  {isSolved ? 'Check Guess' : 'Check Guess (+15 XP)'}
                </button>

                {feedback && (
                  <div
                    role="status"
                    className={`rounded-xl border p-2.5 text-xs font-medium space-y-1.5 ${
                      feedback.correct
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                        : 'bg-amber-50 border-amber-200 text-amber-950'
                    }`}
                  >
                    <p>{feedback.message}</p>
                    {feedback.correct && lessonBridge && onPracticeLesson && (
                      <button
                        type="button"
                        onClick={() => onPracticeLesson(lessonBridge.id)}
                        className="text-[11px] font-bold text-emerald-800 underline"
                      >
                        Practice in Lesson: {lessonBridge.title} →
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
