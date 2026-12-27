import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createStudyAttemptGate } from '../engine/studyAttemptEngine';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  GripHorizontal,
  Languages,
  LocateFixed,
  RotateCcw,
  Search,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { playCorrectSound, playWrongSound } from '../audio/soundEffects';
import { WORD_DETECTIVE_CASES } from '../data/wordDetectiveCases';
import { useClampedCardDrag } from '../hooks/useClampedCardDrag';
import { shuffleDeterministically } from '../engine/progressEngine';
import { analyzeUnknownWord } from '../engine/wordDetectiveEngine';
import { getLessonBridgeMetaForDetectiveCase } from '../engine/worldBridgeEngine';
import { StageWordAssemblyConfig } from '../three/CatStage';
import type { SpeakOptions } from '../audio/ttsVoices';
import {
  SceneSpec,
  UserProgress,
  WordDetectiveCase,
} from '../types/learning';
import { InteractiveText } from './InteractiveText';
import { useI18n } from '../context/I18nContext';

interface WordDetectiveViewProps {
  progress: UserProgress;
  initialCaseId?: { caseId: string; nonce: number } | null;
  onSyncScene: (scene: SceneSpec, reactionType?: 'happy' | 'oops' | 'pet') => void;
  onSyncWordAssembly?: (config: StageWordAssemblyConfig | undefined) => void;
  onSpeak: (text: string, options?: SpeakOptions) => void;
  onToggleRussian: () => void;
  onSolveCase: (caseId: string, xpReward?: number) => {
    awardedXp: number;
    alreadySolved: boolean;
    awardedCoins?: number;
    dailyGoalCoinsAwarded?: number;
  };
  onPlayFullscreen?: () => void;
  onBackToIntro?: () => void;
  onPracticeLesson?: (lessonId: string) => void;
  onRecordMistake?: (payload: {
    id: string;
    lessonId: string;
    exerciseId: string;
    reviewTag: string;
    prompt: string;
    correctAnswer: string;
  }) => void;
}

type DetectiveLevelFilter = 'all' | 'A2-B1' | 'B2' | 'C1-C2';

const SCANNER_PRESETS: { word: string; sentence: string }[] = [
  { word: 'unpredictable', sentence: 'The April weather is very unpredictable.' },
  { word: 'uncle', sentence: 'My uncle feeds the white cat.' },
  { word: 'reread', sentence: 'Please reread the short note.' },
  { word: 'brush', sentence: 'Hand me a brush so I can brush my cat.' },
  { word: 'run', sentence: 'You do not have to run fast to run a shop.' },
];

export const WordDetectiveView: React.FC<WordDetectiveViewProps> = ({
  progress,
  initialCaseId,
  onSyncScene,
  onSyncWordAssembly,
  onSpeak,
  onToggleRussian,
  onSolveCase,
  onPlayFullscreen,
  onBackToIntro,
  onPracticeLesson,
  onRecordMistake,
}) => {
  const { locale, scaffolding, t } = useI18n();
  const showRuNotes = Boolean(progress.showRussian) && !scaffolding.englishImmersionOnly;
  const [levelFilter, setLevelFilter] = useState<DetectiveLevelFilter>('all');
  const [activeCaseId, setActiveCaseId] = useState<string>(WORD_DETECTIVE_CASES[0].id);
  const [selectedContrast, setSelectedContrast] = useState<'A' | 'B'>('A');
  const [inspectedBlockIndex, setInspectedBlockIndex] = useState<number | null>(null);
  const [stageSource, setStageSource] = useState<'case' | 'scanner'>('case');
  const [blocksStageActive, setBlocksStageActive] = useState<boolean>(
    () => !WORD_DETECTIVE_CASES[0].contrast && WORD_DETECTIVE_CASES[0].scene.sceneId === 'word-blocks'
  );
  const [collectedBlockIds, setCollectedBlockIds] = useState<string[]>([]);
  const [fullSequenceNonce, setFullSequenceNonce] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const actionGate = useRef(createStudyAttemptGate());
  const [caseFeedback, setCaseFeedback] = useState<{
    correct: boolean;
    message: string;
    awardedXp: number;
  } | null>(null);
  const [dictionaryOpen, setDictionaryOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [casePickerOpen, setCasePickerOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [clueCollapsed, setClueCollapsed] = useState(false);
  const clueCardRef = useRef<HTMLDivElement | null>(null);

  // Interactive Custom Word Scanner state
  const [scanWord, setScanWord] = useState('unpredictable');
  const [scanSentence, setScanSentence] = useState('The April weather is very unpredictable.');

  const filteredCases = useMemo(() => {
    if (levelFilter === 'A2-B1') {
      return WORD_DETECTIVE_CASES.filter((c) => c.level === 'A2' || c.level === 'B1');
    }
    if (levelFilter === 'B2') {
      return WORD_DETECTIVE_CASES.filter((c) => c.level === 'B2');
    }
    if (levelFilter === 'C1-C2') {
      return WORD_DETECTIVE_CASES.filter((c) => c.level === 'C1' || c.level === 'C2');
    }
    return WORD_DETECTIVE_CASES;
  }, [levelFilter]);

  const activeCase: WordDetectiveCase = useMemo(
    () =>
      filteredCases.find((c) => c.id === activeCaseId) ??
      filteredCases[0] ??
      WORD_DETECTIVE_CASES[0],
    [filteredCases, activeCaseId]
  );

  const shuffledOptions = useMemo(
    () => shuffleDeterministically(activeCase.options, activeCase.id),
    [activeCase.id, activeCase.options]
  );

  const scannerReport = useMemo(
    () => analyzeUnknownWord(scanWord, scanSentence),
    [scanWord, scanSentence]
  );

  const isCaseSolved = progress.solvedDetectiveIds.includes(activeCase.id);
  const lessonBridge = useMemo(
    () => getLessonBridgeMetaForDetectiveCase(activeCase),
    [activeCase]
  );
  const detectiveSourceContext = useMemo(
    () => ({
      originMode: 'detective' as const,
      originLabel: `Meowsleuth · "${activeCase.word}"`,
      originDetail: `${activeCase.clueStrategyLabel} · ${activeCase.level}`,
      visualTag: `${activeCase.clueStrategyLabel} · ${activeCase.word}`,
      caseId: activeCase.id,
      ruContext: activeCase.sentenceRu,
      wordBlocks: activeCase.wordBlocks.map((b) => b.text),
      sceneOverride: activeCase.contrast
        ? selectedContrast === 'A'
          ? activeCase.contrast.sceneA
          : activeCase.contrast.sceneB
        : activeCase.scene,
    }),
    [activeCase, selectedContrast]
  );

  useEffect(() => {
    if (!initialCaseId) return;
    setLevelFilter('all');
    setActiveCaseId(initialCaseId.caseId);
  }, [initialCaseId]);

  const {
    offset: clueOffset,
    isDragging: isClueDragging,
    hasMoved: hasClueMoved,
    resetPosition: resetCluePosition,
    dragHandleProps: clueDragHandleProps,
  } = useClampedCardDrag(clueCardRef, {
    margin: 8,
    reclampKey: `${activeCase.id}-${clueCollapsed}`,
  });

  const activeAssemblyBlocks = useMemo(() => {
    if (stageSource === 'scanner' && scannerReport.cleanWord) {
      const parts =
        scannerReport.parts.length > 0
          ? scannerReport.parts
          : [
              {
                text: scannerReport.cleanWord,
                kind: 'root' as const,
                meaning: 'base word',
              },
            ];
      return parts.map((p, idx) => ({
        id: `scan-${scannerReport.cleanWord}-${idx}`,
        text: p.text,
        kind: p.kind,
        meaning: p.meaning,
      }));
    }
    return activeCase.wordBlocks.map((b, idx) => ({
      id: `case-${activeCase.id}-${idx}`,
      text: b.text,
      kind: b.kind,
      meaning: b.meaning,
    }));
  }, [activeCase.id, activeCase.wordBlocks, scannerReport.cleanWord, scannerReport.parts, stageSource]);

  // Sync the 3D scene whenever the active mystery case changes
  useEffect(() => {
    actionGate.current.reset();
    const defaultBlocksMode = !activeCase.contrast && activeCase.scene.sceneId === 'word-blocks';
    setSelectedContrast('A');
    setInspectedBlockIndex(null);
    setStageSource('case');
    setBlocksStageActive(defaultBlocksMode);
    setCollectedBlockIds([]);
    setSelectedOption(null);
    setCaseFeedback(null);
    setDictionaryOpen(false);

    if (activeCase.contrast) {
      onSyncScene(activeCase.contrast.sceneA);
    } else {
      onSyncScene(activeCase.scene);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCase.id]);

  // Clear 3D word assembly overlay when leaving Sleuthpawy
  useEffect(() => {
    return () => {
      onSyncWordAssembly?.(undefined);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Push live 3D scattered blocks config to CatStage whenever active
  useEffect(() => {
    if (!onSyncWordAssembly) return;
    if (!blocksStageActive) {
      onSyncWordAssembly(undefined);
      return;
    }
    const seed =
      stageSource === 'scanner' && scannerReport.cleanWord
        ? `scan:${scannerReport.cleanWord}`
        : `case:${activeCase.id}`;

    onSyncWordAssembly({
      seed,
      mode: 'morpheme',
      blocks: activeAssemblyBlocks,
      collectedIds: collectedBlockIds,
      fullSequenceNonce,
      onSelectBlock: (blockId) => {
        const blockIdx = activeAssemblyBlocks.findIndex((b) => b.id === blockId);
        setCollectedBlockIds((prev) => {
          if (prev.includes(blockId)) {
            return prev.filter((id) => id !== blockId);
          }
          if (stageSource === 'case' && blockIdx >= 0) {
            setInspectedBlockIndex(blockIdx);
          }
          return [...prev, blockId];
        });
      },
      onAssembleAll: () => {
        setCollectedBlockIds(activeAssemblyBlocks.map((b) => b.id));
        if (stageSource === 'case' && activeAssemblyBlocks.length > 0) {
          setInspectedBlockIndex(activeAssemblyBlocks.length - 1);
        }
        setFullSequenceNonce((n) => n + 1);
      },
      onReset: () => {
        setCollectedBlockIds([]);
        setInspectedBlockIndex(null);
      },
    });
  }, [
    activeAssemblyBlocks,
    activeCase.id,
    blocksStageActive,
    collectedBlockIds,
    fullSequenceNonce,
    onSyncWordAssembly,
    scannerReport.cleanWord,
    stageSource,
  ]);

  const handleSelectCase = (caseItem: WordDetectiveCase) => {
    setActiveCaseId(caseItem.id);
    setCasePickerOpen(false);
  };

  const activeCaseIndex = Math.max(
    0,
    filteredCases.findIndex((c) => c.id === activeCase.id)
  );
  const handleStepCase = (delta: number) => {
    if (filteredCases.length === 0) return;
    const nextIdx = (activeCaseIndex + delta + filteredCases.length) % filteredCases.length;
    setActiveCaseId(filteredCases[nextIdx].id);
  };

  const handleSwitchContrast = (side: 'A' | 'B') => {
    if (!activeCase.contrast) return;
    setBlocksStageActive(false);
    setSelectedContrast(side);
    onSyncScene(side === 'A' ? activeCase.contrast.sceneA : activeCase.contrast.sceneB);
  };

  const handleCheckGuess = () => {
    if (!selectedOption || !actionGate.current.claim('guess')) return;
    const isCorrect = selectedOption === activeCase.correctMeaning;
    if (isCorrect) {
      playCorrectSound(progress.soundEnabled);
      const {
        awardedXp,
        alreadySolved,
        awardedCoins = 0,
        dailyGoalCoinsAwarded = 0,
      } = onSolveCase(activeCase.id, 15);
      const coinsText =
        awardedCoins > 0
          ? ` · +${awardedCoins} Coins` +
            (dailyGoalCoinsAwarded > 0 ? ` (+${dailyGoalCoinsAwarded} Daily Goal Bonus!)` : '')
          : '';
      setDictionaryOpen(true);
      setCaseFeedback({
        correct: true,
        awardedXp,
        message: alreadySolved
          ? `Spot on!${coinsText} ${activeCase.explanation}`
          : `Case solved (+${awardedXp} XP${coinsText})! ${activeCase.explanation}`,
      });
      if (activeCase.scene.sceneId === 'word-blocks' && !activeCase.contrast) {
        setStageSource('case');
        setBlocksStageActive(true);
        setCollectedBlockIds(activeCase.wordBlocks.map((_, idx) => `case-${activeCase.id}-${idx}`));
        setFullSequenceNonce((n) => n + 1);
      }
      onSyncScene(
        {
          ...activeCase.scene,
          action: 'discover',
          mood: 'happy',
        },
        'happy'
      );
    } else {
      playWrongSound(progress.soundEnabled);
      onRecordMistake?.({
        id: `game:detective:${activeCase.id}`,
        lessonId: lessonBridge?.id ?? 'word-parts-noun-suffixes',
        exerciseId: `detective-${activeCase.id}`,
        reviewTag: activeCase.clueStrategyLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        prompt: `What does "${activeCase.word}" mean in "${activeCase.sentence}"?`,
        correctAnswer: activeCase.correctMeaning,
      });
      setCaseFeedback({
        correct: false,
        awardedXp: 0,
        message: 'Not quite — inspect the word blocks or surrounding context words, then try again.',
      });
      onSyncScene(activeCase.scene, 'oops');
    }
  };

  const handleInspectWordBlock = (idx: number) => {
    const targetId = `case-${activeCase.id}-${idx}`;
    setStageSource('case');
    setBlocksStageActive(true);
    setInspectedBlockIndex(idx);
    setCollectedBlockIds((prev) =>
      prev.includes(targetId) ? prev.filter((id) => id !== targetId) : [...prev, targetId]
    );
    onSyncScene({
      sceneId: 'word-blocks',
      action: 'inspectClues',
      mood: 'curious',
      wordBlocksLabels: activeCase.wordBlocks.map((b) => b.text),
      accessibleText: `Cat detective collecting scattered word block ${activeCase.wordBlocks[idx]?.text}.`,
      caption: `${activeCase.wordBlocks.map((b) => b.text).join(' + ')}`,
    });
  };

  const handleAssembleCaseWord = () => {
    setStageSource('case');
    setBlocksStageActive(true);
    setCollectedBlockIds(activeCase.wordBlocks.map((_, idx) => `case-${activeCase.id}-${idx}`));
    if (activeCase.wordBlocks.length > 0) {
      setInspectedBlockIndex(activeCase.wordBlocks.length - 1);
    }
    setFullSequenceNonce((n) => n + 1);
    onSyncScene({
      sceneId: 'word-blocks',
      action: 'inspectClues',
      mood: 'happy',
      wordBlocksLabels: activeCase.wordBlocks.map((b) => b.text),
      accessibleText: `Cat assembling ${activeCase.word} from scattered 3D blocks.`,
      caption: `${activeCase.wordBlocks.map((b) => b.text).join(' + ')} → ${activeCase.word}`,
    });
  };

  const handleResetCaseBlocks = () => {
    setStageSource('case');
    setBlocksStageActive(true);
    setCollectedBlockIds([]);
    setInspectedBlockIndex(null);
  };

  const handlePreviewScannedWord = () => {
    if (!scannerReport.cleanWord) return;
    const labels =
      scannerReport.parts.length > 0
        ? scannerReport.parts.map((p) => p.text)
        : [scannerReport.cleanWord];
    setStageSource('scanner');
    setBlocksStageActive(true);
    setCollectedBlockIds([]);
    onSyncScene({
      sceneId: 'word-blocks',
      action: 'inspectClues',
      mood: 'curious',
      wordBlocksLabels: labels,
      accessibleText: `Cat preparing to collect scattered blocks ${labels.join(' and ')}.`,
      caption: `${scannerReport.cleanWord} -> ${labels.join(' + ')}`,
    });
  };

  return (
    <div className="space-y-5" data-testid="word-detective-view">
      {/* 1. Compact Header + Collapsible 3-Clue Detective Strategy Guide */}
      <section className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-3.5 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2.5">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {progress.solvedDetectiveIds.length}/{WORD_DETECTIVE_CASES.length} cases solved
            </p>
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-[var(--text-primary)] mt-0.5">
              Meowsleuth
            </h1>
            <p className="hidden sm:block text-xs text-slate-600 dark:text-[var(--text-muted)] mt-0.5">
              Spot word parts, sentence role, and context clues to decode unfamiliar words.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {onBackToIntro && (
              <button
                type="button"
                data-testid="detective-back-intro-btn"
                onClick={onBackToIntro}
                className="min-h-[40px] sm:min-h-[36px] px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center gap-1 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Intro</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setGuideOpen((v) => !v)}
              aria-expanded={guideOpen}
              className="min-h-[40px] sm:min-h-[36px] px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center gap-1 transition-colors"
            >
              <span>{guideOpen ? 'Hide guide' : '3-Clue Guide'}</span>
              {guideOpen ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={onToggleRussian}
              aria-pressed={showRuNotes}
              className={`min-h-[40px] sm:min-h-[36px] px-2.5 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                showRuNotes
                  ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-500 text-emerald-900 dark:text-emerald-300'
                  : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
              }`}
            >
              <Languages className="w-3.5 h-3.5" />
              RU {showRuNotes ? t('common.on') : t('common.off')}
            </button>
          </div>
        </div>

        {guideOpen && (
          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-[var(--border-subtle)]">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] p-3">
                <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">1. Word Parts</p>
                <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)] mt-0.5">un- + happy · re- + read</p>
                <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)] mt-1 leading-snug">
                  Prefixes &amp; suffixes narrow down the core idea.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] p-3">
                <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">2. How It’s Used</p>
                <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)] mt-0.5">a brush → to brush</p>
                <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)] mt-1 leading-snug">
                  Object Packaging [a] vs. Launch Vector [to →] in the Domino Chain.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] p-3">
                <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">3. Context</p>
                <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)] mt-0.5">run fast ≠ run a shop</p>
                <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)] mt-1 leading-snug">
                  One spelling can shift meaning completely by topic.
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-[#e8f8f0] dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-800/70 px-3.5 py-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
              <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">
                Spot clues → Guess → Check a dictionary
              </p>
              <p className="text-[11px] font-medium text-slate-600 dark:text-[var(--text-muted)]">
                Clues help. They do not explain every word.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* 2. Interactive Mystery Case Lab */}
      <section className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-3.5 sm:p-5 space-y-3.5 sm:space-y-4">
        {/* Mobile Compact Case Stepper & Drawer Trigger */}
        <div className="flex lg:hidden items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleStepCase(-1)}
              aria-label="Previous mystery case"
              className="min-w-[40px] min-h-[40px] rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center justify-center"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 text-xs font-bold text-slate-700 dark:text-[var(--text-secondary)] tabular-nums">
              Case {activeCaseIndex + 1}/{filteredCases.length}
            </span>
            <button
              type="button"
              onClick={() => handleStepCase(1)}
              aria-label="Next mystery case"
              className="min-w-[40px] min-h-[40px] rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center justify-center"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            data-testid="detective-case-drawer-toggle"
            onClick={() => setCasePickerOpen((v) => !v)}
            aria-expanded={casePickerOpen}
            className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs font-semibold text-slate-800 dark:text-[var(--text-primary)] inline-flex items-center gap-1.5"
          >
            <span>{casePickerOpen ? 'Close Cases' : `Cases (${filteredCases.length})`}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${casePickerOpen ? 'rotate-180' : ''}`}
            />
          </button>
        </div>

        {/* Full Case Filter & Case Chips (collapsible drawer on <lg, always visible on lg+) */}
        <div className={`${casePickerOpen ? 'block' : 'hidden lg:block'} space-y-3`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-[var(--text-primary)]">
              Mystery Cases
            </h2>
            <div
              role="tablist"
              aria-label="Filter Meowsleuth cases by level"
              className="flex flex-wrap items-center gap-1 bg-slate-100 dark:bg-[var(--surface-muted)] p-1 rounded-xl"
            >
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'A2-B1', label: 'A2–B1' },
                  { id: 'B2', label: 'B2' },
                  { id: 'C1-C2', label: 'C1–C2' },
                ] as { id: DetectiveLevelFilter; label: string }[]
              ).map((tab) => {
                const active = levelFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setLevelFilter(tab.id);
                      const nextList =
                        tab.id === 'A2-B1'
                          ? WORD_DETECTIVE_CASES.filter((c) => c.level === 'A2' || c.level === 'B1')
                          : tab.id === 'B2'
                            ? WORD_DETECTIVE_CASES.filter((c) => c.level === 'B2')
                            : tab.id === 'C1-C2'
                              ? WORD_DETECTIVE_CASES.filter((c) => c.level === 'C1' || c.level === 'C2')
                              : WORD_DETECTIVE_CASES;
                      if (nextList.length > 0 && !nextList.some((c) => c.id === activeCaseId)) {
                        setActiveCaseId(nextList[0].id);
                      }
                    }}
                    className={`min-h-[38px] lg:min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] shadow-xs'
                        : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Case Selection Strip */}
          <div className="flex flex-wrap gap-1.5 max-h-44 lg:max-h-none overflow-y-auto pr-1">
            {filteredCases.map((item) => {
              const active = item.id === activeCase.id;
              const solved = progress.solvedDetectiveIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectCase(item)}
                  className={`min-h-[40px] lg:min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 transition-colors ${
                    active
                      ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                      : solved
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/70 text-emerald-950 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/60'
                        : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  {solved && (
                    <CheckCircle2
                      className={`w-3.5 h-3.5 shrink-0 ${
                        active ? 'text-[#6ED3A7]' : 'text-emerald-600'
                      }`}
                    />
                  )}
                  <span>{item.word}</span>
                  <span
                    className={`text-[10px] font-bold ${
                      active ? 'text-emerald-300' : 'text-slate-400 dark:text-[var(--text-subtle)]'
                    }`}
                  >
                    {item.level}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Case Card (Collapsible & Draggable) */}
        <div
          ref={clueCardRef}
          data-testid="detective-clue-card"
          style={
            hasClueMoved
              ? { transform: `translate3d(${clueOffset.x}px, ${clueOffset.y}px, 0)` }
              : undefined
          }
          className={`rounded-2xl border bg-slate-50/95 dark:bg-[var(--surface-subtle)] p-3.5 sm:p-4 transition-shadow ${
            isClueDragging
              ? 'border-emerald-400 shadow-2xl z-40 relative'
              : hasClueMoved
                ? 'border-emerald-300 dark:border-emerald-700/80 shadow-xl z-40 relative'
                : 'border-slate-200 dark:border-[var(--border-hairline)]'
          } ${clueCollapsed ? 'space-y-0' : 'space-y-4'}`}
        >
          <div
            data-testid="detective-clue-drag-handle"
            {...clueDragHandleProps}
            title="Drag to move clue card (double-click to reset)"
            className="touch-none select-none cursor-grab active:cursor-grabbing flex items-start justify-between gap-2.5"
          >
            <div className="flex items-start gap-2 min-w-0">
              <GripHorizontal
                aria-hidden="true"
                className="w-4 h-4 text-slate-400 dark:text-[var(--text-subtle)] shrink-0 mt-1"
              />
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 truncate">
                  {activeCase.clueStrategyLabel} · {activeCase.level}
                </p>
                <h3 className="font-display text-base sm:text-xl font-bold text-slate-900 dark:text-[var(--text-primary)] mt-0.5 truncate">
                  Target:{' '}
                  <span className="underline decoration-emerald-400 decoration-2 underline-offset-4">
                    {activeCase.word}
                  </span>
                  {clueCollapsed && (
                    <span className="ml-2 text-xs font-semibold text-slate-500 dark:text-[var(--text-muted)] no-underline">
                      {isCaseSolved
                        ? '· Solved'
                        : `· ${activeCase.wordBlocks.length} blocks`}
                    </span>
                  )}
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {hasClueMoved && (
                <button
                  type="button"
                  data-testid="detective-clue-reset-pos"
                  onClick={resetCluePosition}
                  aria-label="Reset clue card position"
                  title="Reset position"
                  className="min-w-[36px] min-h-[36px] rounded-xl bg-white dark:bg-[var(--surface-card)] border border-slate-200 dark:border-[var(--border-hairline)] text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] inline-flex items-center justify-center"
                >
                  <LocateFixed className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => onSpeak(activeCase.sentence)}
                className="shrink-0 min-h-[38px] sm:min-h-[36px] px-2.5 sm:px-3 rounded-xl bg-white dark:bg-[var(--surface-card)] border border-slate-200 dark:border-[var(--border-hairline)] text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] inline-flex items-center gap-1.5"
              >
                <Volume2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                <span className="hidden sm:inline">{t('common.listen')}</span>
                <span className="sm:hidden">{t('common.listen')}</span>
              </button>

              <button
                type="button"
                data-testid="detective-clue-collapse-btn"
                onClick={() => setClueCollapsed((v) => !v)}
                aria-expanded={!clueCollapsed}
                aria-label={clueCollapsed ? 'Expand clue card' : 'Collapse clue card'}
                title={clueCollapsed ? 'Expand clue' : 'Collapse clue'}
                className="min-w-[38px] min-h-[38px] sm:min-w-[36px] sm:min-h-[36px] rounded-xl bg-white dark:bg-[var(--surface-card)] border border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] inline-flex items-center justify-center"
              >
                {clueCollapsed ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronUp className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {!clueCollapsed && (
            <>

          {locale !== 'en' && (
            <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)]">
              {t('lesson.englishImmersionNotice')}
            </p>
          )}

          <div className="bg-white dark:bg-[var(--surface-card)] rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] p-3.5 space-y-1.5">
            <p className="text-sm sm:text-base font-medium text-slate-900 dark:text-[var(--text-primary)] leading-relaxed">
              <InteractiveText
                as="span"
                text={activeCase.sentence}
                sentenceRu={activeCase.sentenceRu}
                highlightTerms={[activeCase.word]}
                track={progress.track}
                sourceContext={detectiveSourceContext}
                onSpeak={onSpeak}
              />
            </p>
            {showRuNotes && (
              <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] pt-1 border-t border-slate-100 dark:border-[var(--border-subtle)]">
                {activeCase.sentenceRu}
              </p>
            )}
          </div>

          {/* Clue Step A: Interactive 3D Scattered Word-Part Blocks */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-slate-700 dark:text-[var(--text-secondary)]">
                Collect 3D blocks or tap a part:
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  data-testid="detective-assemble-word"
                  onClick={handleAssembleCaseWord}
                  className="min-h-[38px] sm:min-h-[30px] px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                >
                  <Sparkles className="w-3 h-3" />
                  Assemble in 3D
                </button>
                {blocksStageActive && stageSource === 'case' && collectedBlockIds.length > 0 && (
                  <button
                    type="button"
                    data-testid="detective-reset-blocks"
                    onClick={handleResetCaseBlocks}
                    className="min-h-[38px] sm:min-h-[30px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-700 dark:text-[var(--text-secondary)] text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Scatter
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activeCase.wordBlocks.map((block, idx) => {
                const blockId = `case-${activeCase.id}-${idx}`;
                const collected =
                  blocksStageActive &&
                  stageSource === 'case' &&
                  collectedBlockIds.includes(blockId);
                const selected = inspectedBlockIndex === idx || collected;
                return (
                  <React.Fragment key={block.text + idx}>
                    {idx > 0 && (
                      <span className="text-xs font-bold text-slate-400 dark:text-[var(--text-subtle)]" aria-hidden="true">
                        +
                      </span>
                    )}
                    <button
                      type="button"
                      data-testid={`detective-block-btn-${idx}`}
                      onClick={() => handleInspectWordBlock(idx)}
                      aria-pressed={collected}
                      className={`min-h-[42px] sm:min-h-[38px] px-3.5 py-1.5 rounded-xl border text-xs font-bold transition-colors inline-flex items-center gap-1.5 ${
                        collected
                          ? 'bg-emerald-600 border-emerald-700 text-white'
                          : selected
                            ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                            : block.kind === 'prefix'
                              ? 'bg-[#e8f8f0] dark:bg-emerald-950/45 border-[#6ED3A7] text-slate-900 dark:text-[var(--text-primary)] hover:bg-[#d5f2e4] dark:hover:bg-emerald-900/55'
                              : block.kind === 'suffix'
                                ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700/70 text-slate-900 dark:text-[var(--text-primary)] hover:bg-amber-100 dark:hover:bg-amber-900/60'
                                : 'bg-white dark:bg-[var(--surface-card)] border-slate-300 dark:border-[var(--border-strong)] text-slate-900 dark:text-[var(--text-primary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]'
                      }`}
                    >
                      <span>{block.text}</span>
                      {collected && (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-100" />
                      )}
                    </button>
                  </React.Fragment>
                );
              })}
            </div>
            {inspectedBlockIndex !== null && activeCase.wordBlocks[inspectedBlockIndex] && (
              <p className="text-xs text-slate-700 dark:text-[var(--text-secondary)] bg-white dark:bg-[var(--surface-card)] rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] px-3 py-2">
                <span className="font-bold text-emerald-800 dark:text-emerald-300">
                  {activeCase.wordBlocks[inspectedBlockIndex].text}
                </span>{' '}
                (
                {activeCase.wordBlocks[inspectedBlockIndex].kind === 'prefix'
                  ? 'prefix cap'
                  : activeCase.wordBlocks[inspectedBlockIndex].kind === 'suffix'
                    ? 'suffix container'
                    : 'core anchor'}
                ):{' '}
                <InteractiveText
                  as="span"
                  text={activeCase.wordBlocks[inspectedBlockIndex].meaning}
                  track={progress.track}
                  onSpeak={onSpeak}
                />
              </p>
            )}
          </div>

          {/* Clue Step B: Live 3D Role/Context Contrast Toggle when available */}
          {activeCase.contrast && (
            <div className="bg-white dark:bg-[var(--surface-card)] rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800 dark:text-[var(--text-primary)]">
                  Compare Meaning &amp; Scene Live:
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleSwitchContrast('A')}
                    className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                      selectedContrast === 'A'
                        ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                        : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]'
                    }`}
                  >
                    {activeCase.contrast.labelA}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchContrast('B')}
                    className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                      selectedContrast === 'B'
                        ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                        : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]'
                    }`}
                  >
                    {activeCase.contrast.labelB}
                  </button>
                </div>
              </div>
              <div className="text-xs text-slate-700 dark:text-[var(--text-secondary)] flex items-center justify-between gap-2">
                <div>
                  <p className="font-bold text-slate-900 dark:text-[var(--text-primary)]">
                    “
                    <InteractiveText
                      as="span"
                      text={
                        selectedContrast === 'A'
                          ? activeCase.contrast.sentenceA
                          : activeCase.contrast.sentenceB
                      }
                      highlightTerms={[activeCase.word]}
                      track={progress.track}
                      onSpeak={onSpeak}
                    />
                    ”
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] mt-0.5">
                    <InteractiveText
                      as="span"
                      text={
                        selectedContrast === 'A'
                          ? activeCase.contrast.roleA
                          : activeCase.contrast.roleB
                      }
                      track={progress.track}
                      onSpeak={onSpeak}
                    />
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Speak contrast example"
                  onClick={() =>
                    onSpeak(
                      selectedContrast === 'A'
                        ? activeCase.contrast!.sentenceA
                        : activeCase.contrast!.sentenceB
                    )
                  }
                  className="shrink-0 min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Clue Step C: Guess the Meaning */}
          <div className="space-y-2.5 pt-1">
            <p className="text-xs font-bold text-slate-800 dark:text-[var(--text-primary)]">
              Guess: What does “{activeCase.word}” mean in this sentence?
            </p>
            <div className="space-y-1.5">
              {shuffledOptions.map((opt) => {
                const picked = selectedOption === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      if (opt === selectedOption) return;
                      actionGate.current.release('guess');
                      setSelectedOption(opt);
                      setCaseFeedback(null);
                    }}
                    aria-pressed={picked}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-medium transition-colors ${
                      picked
                        ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-500 text-emerald-950 dark:text-emerald-300 font-semibold'
                        : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-800 dark:text-[var(--text-primary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDictionaryOpen((v) => !v)}
                className="w-full sm:w-auto min-h-[42px] sm:min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5"
              >
                <BookOpen className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                {dictionaryOpen ? t('detective.hideDictionary') : t('detective.checkDictionary')}
              </button>

              <button
                type="button"
                onClick={handleCheckGuess}
                disabled={!selectedOption || caseFeedback !== null}
                className="w-full sm:w-auto min-h-[44px] px-5 py-2 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                {isCaseSolved ? t('detective.checkGuess') : t('detective.checkGuessXp')}
              </button>
            </div>

            {caseFeedback && (
              <div role="status" aria-live="polite"
                className={`rounded-xl border p-3 text-xs leading-relaxed ${
                  caseFeedback.correct
                    ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-200 dark:border-emerald-800/70 text-emerald-950 dark:text-emerald-300'
                    : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/70 text-amber-950 dark:text-amber-300'
                }`}
              >
                <p className="font-semibold">
                  <InteractiveText
                    as="span"
                    text={caseFeedback.message}
                    track={progress.track}
                    onSpeak={onSpeak}
                  />
                </p>
                {caseFeedback.correct && showRuNotes && (
                  <p className="mt-1 text-emerald-900 dark:text-emerald-300">{activeCase.ruExplanation}</p>
                )}
              </div>
            )}
          </div>

          {/* Unlocked Dictionary Verification Card */}
          {dictionaryOpen && (
            <div
              data-testid="detective-dictionary-card"
              className="rounded-xl bg-white dark:bg-[var(--surface-card)] border border-emerald-200 dark:border-emerald-800/70 p-4 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-display text-base font-bold text-slate-900 dark:text-[var(--text-primary)]">
                    {activeCase.word}
                  </span>
                  <span className="ml-2 text-xs text-slate-500 dark:text-[var(--text-muted)] font-mono">
                    {activeCase.phonetic}
                  </span>
                  <span className="ml-2 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                    {activeCase.partOfSpeech}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSpeak(activeCase.word, { role: 'detective', isSingleWord: true })}
                    aria-label={`Pronounce ${activeCase.word}`}
                    className="min-h-[38px] sm:min-h-[32px] px-2.5 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center gap-1"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                    {t('common.speak')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDictionaryOpen(false)}
                    aria-label="Close dictionary card"
                    className="min-w-[38px] min-h-[38px] sm:min-w-[32px] sm:min-h-[32px] rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] text-slate-500 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] inline-flex items-center justify-center"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-slate-800 dark:text-[var(--text-primary)] leading-relaxed">
                <InteractiveText
                  as="span"
                  text={activeCase.dictionaryDefinition}
                  track={progress.track}
                  onSpeak={onSpeak}
                />
              </p>
              {showRuNotes && (
                <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  RU: {activeCase.ruTranslation}
                </p>
              )}
              {(activeCase.physicsCue || activeCase.vectorFormula || activeCase.contrastPair) && (
                <div className="rounded-lg bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] px-3 py-2 text-xs space-y-1.5">
                  {activeCase.physicsCue && (
                    <div>
                      <p className="text-slate-800 dark:text-[var(--text-primary)] leading-relaxed">
                        <span className="font-bold text-emerald-700 dark:text-emerald-400 mr-1.5">3D Physics Cue:</span>
                        <InteractiveText
                          as="span"
                          text={activeCase.physicsCue}
                          track={progress.track}
                          onSpeak={onSpeak}
                        />
                      </p>
                      {showRuNotes && activeCase.ruPhysicsCue && (
                        <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] italic mt-0.5">
                          {activeCase.ruPhysicsCue}
                        </p>
                      )}
                    </div>
                  )}
                  {activeCase.vectorFormula && (
                    <p className="font-mono text-[11px] font-semibold text-slate-900 dark:text-[var(--text-primary)] bg-white dark:bg-[var(--surface-card)] border border-slate-200 dark:border-[var(--border-hairline)] rounded-md px-2 py-0.5 inline-block">
                      {activeCase.vectorFormula}
                    </p>
                  )}
                  {activeCase.contrastPair && (
                    <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)]">
                      <span className="font-semibold text-slate-800 dark:text-[var(--text-primary)]">Contrast: </span>
                      <InteractiveText
                        as="span"
                        text={activeCase.contrastPair}
                        track={progress.track}
                        onSpeak={onSpeak}
                      />
                    </p>
                  )}
                </div>
              )}
              <p className="text-[11px] text-amber-900 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-lg px-2.5 py-1.5 flex items-start gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
                <InteractiveText
                  as="span"
                  text={activeCase.cautionNote}
                  track={progress.track}
                  sourceContext={detectiveSourceContext}
                  onSpeak={onSpeak}
                />
              </p>

              {lessonBridge && onPracticeLesson && (
                <div className="pt-1 flex justify-end">
                  <button
                    type="button"
                    data-testid="detective-practice-lesson-btn"
                    onClick={() => onPracticeLesson(lessonBridge.id)}
                    className="min-h-[36px] px-3 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/40 hover:bg-emerald-100/70 dark:hover:bg-emerald-900/60 text-emerald-950 dark:text-emerald-300 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    <span>
                      Practice in 3D Lesson: {lessonBridge.title} ({lessonBridge.estimatedLevel})
                    </span>
                  </button>
                </div>
              )}
            </div>
          )}
            </>
          )}
        </div>
      </section>

      {/* 3. Try Your Own Word — Interactive Clue Scanner (Accordion on <lg) */}
      <section className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            data-testid="detective-scanner-toggle"
            onClick={() => setScannerOpen((v) => !v)}
            aria-expanded={scannerOpen}
            className="lg:pointer-events-none flex-1 min-w-0 text-left flex items-center justify-between gap-2 min-h-[40px]"
          >
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-[var(--text-primary)] flex items-center gap-2">
                <Search className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                {t('detective.scannerTitle')}
              </h2>
              <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] mt-0.5 truncate sm:whitespace-normal">
                {t('detective.scannerSubtitle')}
              </p>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-slate-500 dark:text-[var(--text-muted)] shrink-0 lg:hidden transition-transform ${
                scannerOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {scannerReport.cleanWord && (
            <button
              type="button"
              onClick={handlePreviewScannedWord}
              className="hidden lg:inline-flex shrink-0 min-h-[36px] px-3 rounded-xl bg-[#e8f8f0] dark:bg-emerald-950/45 hover:bg-[#d5f2e4] dark:hover:bg-emerald-900/55 text-emerald-950 dark:text-emerald-300 text-xs font-semibold transition-colors items-center"
            >
              {t('detective.showOn3d')}
            </button>
          )}
        </div>

        <div className={`${scannerOpen ? 'block' : 'hidden lg:block'} space-y-3.5 pt-1`}>
          {scannerReport.cleanWord && (
            <button
              type="button"
              onClick={handlePreviewScannedWord}
              className="lg:hidden w-full min-h-[42px] px-3 rounded-xl bg-[#e8f8f0] dark:bg-emerald-950/45 hover:bg-[#d5f2e4] dark:hover:bg-emerald-900/55 text-emerald-950 dark:text-emerald-300 text-xs font-semibold transition-colors inline-flex items-center justify-center"
            >
              {t('detective.showOn3d')} · “{scannerReport.cleanWord}”
            </button>
          )}

          {/* Quick Preset Chips */}
          <div className="flex flex-wrap gap-1.5">
            {SCANNER_PRESETS.map((preset) => (
              <button
                key={preset.word}
                type="button"
                onClick={() => {
                  setScanWord(preset.word);
                  setScanSentence(preset.sentence);
                }}
                className={`min-h-[38px] lg:min-h-[30px] px-2.5 py-1 rounded-lg text-xs lg:text-[11px] font-semibold border transition-colors ${
                  scanWord.trim().toLowerCase() === preset.word
                    ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                    : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]'
                }`}
              >
                {preset.word}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
            <div className="sm:col-span-2">
              <label htmlFor="scanner-word-input" className="block text-[11px] font-bold text-slate-700 dark:text-[var(--text-secondary)] mb-1">
                {t('detective.targetWord')}
              </label>
              <input
                id="scanner-word-input"
                type="text"
                value={scanWord}
                onChange={(e) => setScanWord(e.target.value)}
                placeholder="e.g. unhappy, uncle, brush"
                className="w-full min-h-[42px] sm:min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] text-sm font-semibold text-slate-900 dark:text-[var(--text-primary)] focus:outline-2 focus:outline-emerald-600 focus:bg-white dark:focus:bg-[var(--surface-card)]"
              />
            </div>
            <div className="sm:col-span-3">
              <label htmlFor="scanner-sentence-input" className="block text-[11px] font-bold text-slate-700 dark:text-[var(--text-secondary)] mb-1">
                {t('detective.contextSentence')}
              </label>
              <input
                id="scanner-sentence-input"
                type="text"
                value={scanSentence}
                onChange={(e) => setScanSentence(e.target.value)}
                placeholder="e.g. This is a brush. / I brush my cat."
                className="w-full min-h-[42px] sm:min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] text-sm text-slate-900 dark:text-[var(--text-primary)] focus:outline-2 focus:outline-emerald-600 focus:bg-white dark:focus:bg-[var(--surface-card)]"
              />
            </div>
          </div>

        {/* Scanner Report Card */}
        {scannerReport.cleanWord && (
          <div
            data-testid="word-scanner-report"
            className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] p-3.5 space-y-2.5"
          >
            <div className="flex flex-wrap items-center gap-2">
              {scannerReport.parts.map((part, idx) => (
                <React.Fragment key={part.text + idx}>
                  {idx > 0 && <span className="text-xs font-bold text-slate-400 dark:text-[var(--text-subtle)]">+</span>}
                  <div
                    className={`px-2.5 py-1 rounded-lg border text-xs ${
                      part.kind === 'root'
                        ? 'bg-white dark:bg-[var(--surface-card)] border-slate-300 dark:border-[var(--border-strong)] text-slate-900 dark:text-[var(--text-primary)]'
                        : 'bg-[#e8f8f0] dark:bg-emerald-950/45 border-[#6ED3A7] text-slate-900 dark:text-[var(--text-primary)]'
                    }`}
                  >
                    <span className="font-bold">{part.text}</span>
                    <span className="text-[11px] text-slate-600 dark:text-[var(--text-muted)] ml-1.5">({part.meaning})</span>
                  </div>
                </React.Fragment>
              ))}
            </div>

            {scannerReport.falseClueWarning && (
              <div
                data-testid="false-clue-warning"
                className="rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 px-3 py-2 text-xs text-amber-950 dark:text-amber-300 flex items-start gap-2"
              >
                <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                <span>{scannerReport.falseClueWarning}</span>
              </div>
            )}

            <div className="text-xs text-slate-700 dark:text-[var(--text-secondary)] space-y-1">
              <p>
                <span className="font-bold text-slate-900 dark:text-[var(--text-primary)]">{t('detective.howUsed')}</span>{' '}
                {scannerReport.roleClue}
              </p>
              {scannerReport.possiblePos.length > 0 && (
                <p>
                  <span className="font-bold text-slate-900 dark:text-[var(--text-primary)]">{t('detective.likelyRoles')}</span>{' '}
                  {scannerReport.possiblePos.join(' · ')}
                </p>
              )}
              {scannerReport.polysemyNote && (
                <p>
                  <span className="font-bold text-slate-900 dark:text-[var(--text-primary)]">{t('detective.contextWatch')}</span>{' '}
                  {scannerReport.polysemyNote}
                </p>
              )}
              <p className="text-[11px] text-emerald-800 dark:text-emerald-300 font-semibold pt-0.5">
                {scannerReport.strategySummary}
              </p>
            </div>
          </div>
        )}
        </div>
      </section>
    </div>
  );
};
