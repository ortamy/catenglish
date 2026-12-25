import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Columns2,
  Eye,
  Flame,
  Footprints,
  Grid3x3,
  Hand,
  HelpCircle,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Sparkles,
  Undo2,
  Volume2,
  X,
} from 'lucide-react';
import {
  playCelebrateSound,
  playCorrectSound,
  playCubePushSlide,
  playCubeTapPop,
  playWrongSound,
  speakEnglish,
  stopSpeaking,
} from '../audio/soundEffects';
import {
  KIDS_ALPHABET_GROUPS,
  KIDS_ALPHABET_LETTERS,
  KIDS_FIRST_WORDS,
} from '../data/kidsAlphabet';
import {
  buildAlphabetExploreBlocks,
  buildAlphabetHuntRound,
  buildAlphabetSpellBlocks,
  buildAutoAssembleSpellIds,
  evaluateHuntCubePick,
  evaluateSpellCubePick,
  getAlphabetGroupForLetter,
  getAlphabetLetterByChar,
  getKidsWordsBySet,
  getNextHuntTargetLetter,
} from '../engine/kidsAlphabetEngine';
import {
  formatMeowbloxyProgressBadge,
  MEOWBLOXY_DEFAULT_SCENE,
  stepHuntStreak,
  toggleMeowbloxyLayoutMode,
  type MeowbloxyLayoutMode,
  type MeowbloxySubMode,
} from '../engine/meowbloxyShellEngine';
import {
  QUIET_BOTTOM_SHEET_PRESET,
  QUIET_PANEL_PRESET,
} from '../engine/quietMotion';
import type { SlowMoPlaybackRate } from '../engine/slowMoPhysicsEngine';
import type { WordAssemblyDeliveryStyle } from '../engine/wordAssemblyEngine';
import {
  CatStage,
  type StageReactionType,
  type StageWordAssemblyConfig,
} from '../three/CatStage';
import type {
  CatOutfitId,
  CatPersonaId,
  SceneSpec,
  UserProgress,
} from '../types/learning';
import { KidsAlphabetView } from './KidsAlphabetView';

type WordSetFilter = 'all' | 'starter' | 'explorer';

export interface MeowbloxyFullscreenShellProps {
  progress: UserProgress;
  subMode: MeowbloxySubMode;
  onChangeSubMode: (mode: MeowbloxySubMode) => void;
  activeScene: SceneSpec;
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
  onSyncScene: (scene: SceneSpec, reactionType?: 'happy' | 'oops' | 'pet') => void;
  onReplayStage: () => void;
  onToggleSlowMo: () => void;
  onChangePlaybackRate: (rate: SlowMoPlaybackRate) => void;
  onMeow: () => void;
  onCatTap: () => void;
  onRecordAlphabet: (payload: {
    letter?: string;
    wordId?: string;
    xpReward?: number;
  }) => {
    awardedXp: number;
    alreadyRecorded: boolean;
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
  onBackToOverview: () => void;
  onBackToGames: () => void;
  onExitFullscreen: () => void;
}

const TILE_ACCENT_CLASSES = [
  'border-rose-200 dark:border-rose-800/70 bg-rose-50/90 dark:bg-rose-950/45 text-rose-900 dark:text-rose-200 hover:border-rose-400',
  'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/90 dark:bg-emerald-950/45 text-emerald-900 dark:text-emerald-200 hover:border-emerald-400',
  'border-sky-200 dark:border-sky-800/70 bg-sky-50/90 dark:bg-sky-950/45 text-sky-900 dark:text-sky-200 hover:border-sky-400',
  'border-amber-200 dark:border-amber-800/70 bg-amber-50/90 dark:bg-amber-950/45 text-amber-900 dark:text-amber-200 hover:border-amber-400',
  'border-violet-200 dark:border-violet-800/70 bg-violet-50/90 dark:bg-violet-950/45 text-violet-900 dark:text-violet-200 hover:border-violet-400',
] as const;

export const MeowbloxyFullscreenShell: React.FC<MeowbloxyFullscreenShellProps> = ({
  progress,
  subMode,
  onChangeSubMode,
  activeScene,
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
  onSyncScene,
  onReplayStage,
  onToggleSlowMo,
  onChangePlaybackRate,
  onMeow,
  onCatTap,
  onRecordAlphabet,
  onRecordMistake,
  onBackToOverview,
  onBackToGames,
  onExitFullscreen,
}) => {
  const [layoutMode, setLayoutMode] = useState<MeowbloxyLayoutMode>('immersion');
  const [lettersDrawerOpen, setLettersDrawerOpen] = useState(false);
  const [wordsDrawerOpen, setWordsDrawerOpen] = useState(false);
  const [splitNonce, setSplitNonce] = useState(0);
  const [splitWordAssembly, setSplitWordAssembly] = useState<
    StageWordAssemblyConfig | undefined
  >(undefined);

  // Explore state
  const [activeLetterChar, setActiveLetterChar] = useState<string>('A');
  const [exploreGroupIdx, setExploreGroupIdx] = useState<number>(0);
  const [exploreStageView, setExploreStageView] = useState<'cubes' | 'action'>('cubes');
  const [exploreSelectedCubeIds, setExploreSelectedCubeIds] = useState<string[]>(['letter-A']);

  // Spell Words state
  const [wordSetFilter, setWordSetFilter] = useState<WordSetFilter>('all');
  const [activeWordId, setActiveWordId] = useState<string>(KIDS_FIRST_WORDS[0].id);
  const [deliveryStyle, setDeliveryStyle] = useState<WordAssemblyDeliveryStyle>(
    KIDS_FIRST_WORDS[0].defaultDelivery
  );
  const [spellCollectedIds, setSpellCollectedIds] = useState<string[]>([]);
  const [spellSequenceNonce, setSpellSequenceNonce] = useState<number>(0);
  const [spellRewardSceneOpen, setSpellRewardSceneOpen] = useState<boolean>(false);
  const [spellFeedback, setSpellFeedback] = useState<{
    tone: 'neutral' | 'good' | 'try';
    message: string;
    awardedXp?: number;
    awardedCoins?: number;
    dailyGoalCoinsAwarded?: number;
  } | null>(null);

  // Sound Hunt state
  const [huntTargetChar, setHuntTargetChar] = useState<string>('C');
  const [huntRoundNum, setHuntRoundNum] = useState<number>(1);
  const [huntCollectedIds, setHuntCollectedIds] = useState<string[]>([]);
  const [huntPeekLetter, setHuntPeekLetter] = useState<boolean>(false);
  const [huntStreak, setHuntStreak] = useState<number>(0);
  const [huntFeedback, setHuntFeedback] = useState<{
    tone: 'good' | 'try';
    message: string;
    awardedXp?: number;
    awardedCoins?: number;
    dailyGoalCoinsAwarded?: number;
  } | null>(null);

  const learnedLetters = progress.kidsAlphabetLetters ?? [];
  const spelledWords = progress.kidsAlphabetWords ?? [];

  const activeLetterMeta = useMemo(
    () => getAlphabetLetterByChar(activeLetterChar),
    [activeLetterChar]
  );

  const exploreBundle = useMemo(
    () => buildAlphabetExploreBlocks(exploreGroupIdx),
    [exploreGroupIdx]
  );

  const filteredWords = useMemo(
    () => getKidsWordsBySet(wordSetFilter),
    [wordSetFilter]
  );

  const activeWordItem = useMemo(
    () =>
      filteredWords.find((w) => w.id === activeWordId) ??
      filteredWords[0] ??
      KIDS_FIRST_WORDS[0],
    [filteredWords, activeWordId]
  );

  const spellBundle = useMemo(
    () => buildAlphabetSpellBlocks(activeWordItem),
    [activeWordItem]
  );

  const huntRound = useMemo(
    () => buildAlphabetHuntRound(huntTargetChar, huntRoundNum),
    [huntTargetChar, huntRoundNum]
  );

  const speakForKid = useCallback(
    (text: string) => {
      speakEnglish(text, progress.voiceEnabled, 0.88, 1.08, { role: 'kid' });
    },
    [progress.voiceEnabled]
  );

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const handleSwitchMode = useCallback(
    (nextMode: MeowbloxySubMode) => {
      setLettersDrawerOpen(false);
      setWordsDrawerOpen(false);
      onChangeSubMode(nextMode);
      setSplitNonce((n) => n + 1);
    },
    [onChangeSubMode]
  );

  const handleSelectExploreLetter = useCallback(
    (letterChar: string, fromCubeTap = false) => {
      const meta = getAlphabetLetterByChar(letterChar);
      const group = getAlphabetGroupForLetter(meta.letter);
      setActiveLetterChar(meta.letter);
      setExploreGroupIdx(group.id);
      setExploreStageView('cubes');
      setExploreSelectedCubeIds([`letter-${meta.letter}`]);

      playCubeTapPop(progress.soundEnabled, meta.letter.charCodeAt(0) % 8);
      speakForKid(meta.spokenPhonics);
      onRecordAlphabet({ letter: meta.letter, xpReward: 10 });

      if (fromCubeTap || activeLetterChar === meta.letter) {
        onReplayStage();
      }
    },
    [activeLetterChar, onRecordAlphabet, onReplayStage, progress.soundEnabled, speakForKid]
  );

  const handleExploreCubeSelect = useCallback(
    (blockId: string) => {
      const pickedChar = blockId.replace('letter-', '');
      handleSelectExploreLetter(pickedChar, true);
    },
    [handleSelectExploreLetter]
  );

  const handleSelectWord = useCallback((wordId: string) => {
    const next = KIDS_FIRST_WORDS.find((w) => w.id === wordId) ?? KIDS_FIRST_WORDS[0];
    setActiveWordId(next.id);
    setDeliveryStyle(next.defaultDelivery);
    setSpellCollectedIds([]);
    setSpellRewardSceneOpen(false);
    setSpellFeedback(null);
    setWordsDrawerOpen(false);
  }, []);

  const handlePickSpellCube = useCallback(
    (blockId: string) => {
      if (spellRewardSceneOpen) {
        setSpellRewardSceneOpen(false);
      }
      const res = evaluateSpellCubePick(
        activeWordItem.word,
        spellCollectedIds,
        spellBundle.blocks,
        blockId
      );

      if (!res.accepted) {
        if (!res.alreadyPicked) {
          playWrongSound(progress.soundEnabled);
          onSyncScene(MEOWBLOXY_DEFAULT_SCENE, 'oops');
          speakForKid(`Oops! Try ${res.expectedChar}!`);
          onRecordMistake?.({
            id: `game:alphabet:spell:${activeWordItem.id}`,
            lessonId: 'build-a-sentence',
            exerciseId: `alphabet-spell-${activeWordItem.id}`,
            reviewTag: 'phonics-spelling',
            prompt: `Spell the picture word: ${activeWordItem.hint || activeWordItem.word}`,
            correctAnswer: activeWordItem.word,
          });
        }
        setSpellFeedback({
          tone: 'try',
          message: res.feedback,
        });
        return;
      }

      if (deliveryStyle === 'push') {
        playCubePushSlide(progress.soundEnabled);
      } else {
        playCubeTapPop(progress.soundEnabled, res.nextCollectedIds.length - 1);
      }
      setSpellCollectedIds(res.nextCollectedIds);

      if (res.isComplete) {
        playCorrectSound(progress.soundEnabled);
        speakForKid(activeWordItem.spokenComplete);
        const rec = onRecordAlphabet({
          wordId: activeWordItem.id,
          xpReward: 15,
        });
        setSpellFeedback({
          tone: 'good',
          message: activeWordItem.celebrationCue,
          awardedXp: rec.awardedXp,
          awardedCoins: rec.awardedCoins,
          dailyGoalCoinsAwarded: rec.dailyGoalCoinsAwarded,
        });
      } else {
        const meta = getAlphabetLetterByChar(res.matchedChar);
        speakForKid(meta.letter);
        setSpellFeedback({
          tone: 'neutral',
          message: res.feedback,
        });
      }
    },
    [
      activeWordItem,
      deliveryStyle,
      onRecordAlphabet,
      onRecordMistake,
      onSyncScene,
      progress.soundEnabled,
      speakForKid,
      spellBundle.blocks,
      spellCollectedIds,
      spellRewardSceneOpen,
    ]
  );

  const handleAutoAssembleWord = useCallback(() => {
    setSpellRewardSceneOpen(false);
    const fullIds = buildAutoAssembleSpellIds(
      activeWordItem.word,
      spellBundle.blocks,
      spellCollectedIds
    );
    setSpellCollectedIds(fullIds);
    setSpellSequenceNonce((n) => n + 1);
    playCorrectSound(progress.soundEnabled);
    speakForKid(activeWordItem.spokenComplete);
    const rec = onRecordAlphabet({
      wordId: activeWordItem.id,
      xpReward: 15,
    });
    setSpellFeedback({
      tone: 'good',
      message: activeWordItem.celebrationCue,
      awardedXp: rec.awardedXp,
      awardedCoins: rec.awardedCoins,
      dailyGoalCoinsAwarded: rec.dailyGoalCoinsAwarded,
    });
  }, [
    activeWordItem,
    onRecordAlphabet,
    progress.soundEnabled,
    speakForKid,
    spellBundle.blocks,
    spellCollectedIds,
  ]);

  const handleResetSpell = useCallback(() => {
    setSpellRewardSceneOpen(false);
    setSpellCollectedIds([]);
    setSpellFeedback(null);
  }, []);

  const handleUndoSpell = useCallback(() => {
    setSpellRewardSceneOpen(false);
    setSpellCollectedIds((prev) => prev.slice(0, -1));
    setSpellFeedback(null);
  }, []);

  const handleNextWord = useCallback(() => {
    const idx = filteredWords.findIndex((w) => w.id === activeWordItem.id);
    const next = filteredWords[(idx + 1) % filteredWords.length] ?? KIDS_FIRST_WORDS[0];
    handleSelectWord(next.id);
  }, [activeWordItem.id, filteredWords, handleSelectWord]);

  const handlePickHuntCube = useCallback(
    (blockId: string) => {
      const res = evaluateHuntCubePick(huntRound.target.letter, huntRound.blocks, blockId);
      const nextStreak = stepHuntStreak(huntStreak, res.accepted);
      setHuntStreak(nextStreak);
      if (res.accepted) {
        setHuntCollectedIds([blockId]);
        const isMilestone = nextStreak > 0 && (nextStreak === 3 || nextStreak % 5 === 0);
        if (isMilestone) {
          playCelebrateSound(progress.soundEnabled);
        } else {
          playCorrectSound(progress.soundEnabled);
        }
        speakForKid(
          `Yes! ${huntRound.target.letter} is for ${huntRound.target.word}!`
        );
        const rec = onRecordAlphabet({
          letter: huntRound.target.letter,
          xpReward: isMilestone ? 15 : 10,
        });
        setHuntFeedback({
          tone: 'good',
          message: isMilestone ? `${nextStreak}-streak! ${res.feedback}` : res.feedback,
          awardedXp: rec.awardedXp,
          awardedCoins: rec.awardedCoins,
          dailyGoalCoinsAwarded: rec.dailyGoalCoinsAwarded,
        });
        onReplayStage();
      } else {
        playWrongSound(progress.soundEnabled);
        speakForKid(`That is ${res.pickedLetter}. Find ${huntRound.target.letter}!`);
        onRecordMistake?.({
          id: `game:alphabet:hunt:${huntRound.target.letter}`,
          lessonId: 'build-a-sentence',
          exerciseId: `alphabet-hunt-${huntRound.target.letter}`,
          reviewTag: 'phonics-sounds',
          prompt: `Sound Hunt: find the "${huntRound.target.phonicsSound}" letter cube`,
          correctAnswer: `${huntRound.target.letter} (${huntRound.target.word})`,
        });
        setHuntFeedback({
          tone: 'try',
          message: res.feedback,
        });
      }
    },
    [
      huntRound.blocks,
      huntRound.target.letter,
      huntRound.target.phonicsSound,
      huntRound.target.word,
      huntStreak,
      onRecordAlphabet,
      onRecordMistake,
      onReplayStage,
      progress.soundEnabled,
      speakForKid,
    ]
  );

  const handleNextHuntRound = useCallback(() => {
    const nextTarget = getNextHuntTargetLetter(
      huntTargetChar,
      learnedLetters,
      huntRoundNum + 1
    );
    setHuntTargetChar(nextTarget.letter);
    setHuntRoundNum((r) => r + 1);
    setHuntCollectedIds([]);
    setHuntPeekLetter(false);
    setHuntFeedback(null);
    speakForKid(`Find ${nextTarget.spokenPhonics}`);
  }, [huntRoundNum, huntTargetChar, learnedLetters, speakForKid]);

  const isSplit = layoutMode === 'split';

  // Compute immersion-mode CatStage wordAssembly directly without effect bounce
  const immersionWordAssembly = useMemo<StageWordAssemblyConfig | undefined>(() => {
    if (subMode === 'explore') {
      if (exploreStageView === 'action') return undefined;
      return {
        seed: `alphabet-explore-${exploreGroupIdx}`,
        mode: 'alphabet-explore',
        blocks: exploreBundle.blocks,
        collectedIds: exploreSelectedCubeIds,
        onSelectBlock: handleExploreCubeSelect,
        onReset: () => setExploreSelectedCubeIds([]),
      };
    }

    if (subMode === 'spell') {
      if (spellRewardSceneOpen) return undefined;
      return {
        seed: `alphabet-spell-${activeWordItem.id}`,
        mode: 'alphabet-spell',
        deliveryStyle,
        slotCount: spellBundle.slotCount,
        blocks: spellBundle.blocks,
        collectedIds: spellCollectedIds,
        fullSequenceNonce: spellSequenceNonce,
        onSelectBlock: handlePickSpellCube,
        onAssembleAll: handleAutoAssembleWord,
        onReset: handleResetSpell,
      };
    }

    return {
      seed: huntRound.seedKey,
      mode: 'alphabet-explore',
      blocks: huntRound.blocks,
      collectedIds: huntCollectedIds,
      onSelectBlock: handlePickHuntCube,
      onReset: () => {
        setHuntCollectedIds([]);
        setHuntFeedback(null);
      },
    };
  }, [
    activeWordItem.id,
    deliveryStyle,
    exploreBundle.blocks,
    exploreGroupIdx,
    exploreSelectedCubeIds,
    exploreStageView,
    handleAutoAssembleWord,
    handleExploreCubeSelect,
    handlePickHuntCube,
    handlePickSpellCube,
    handleResetSpell,
    huntCollectedIds,
    huntRound.blocks,
    huntRound.seedKey,
    spellBundle.blocks,
    spellBundle.slotCount,
    spellCollectedIds,
    spellRewardSceneOpen,
    spellSequenceNonce,
    subMode,
  ]);

  // Keep stage SceneSpec synced in immersion mode
  useEffect(() => {
    if (isSplit) return;
    if (subMode === 'explore' && exploreStageView === 'action') {
      onSyncScene(activeLetterMeta.actionScene, 'happy');
      return;
    }
    if (subMode === 'spell' && spellRewardSceneOpen) {
      onSyncScene(activeWordItem.rewardScene, 'happy');
      return;
    }
    onSyncScene(MEOWBLOXY_DEFAULT_SCENE);
  }, [
    activeLetterMeta.actionScene,
    activeWordItem.rewardScene,
    exploreStageView,
    isSplit,
    onSyncScene,
    spellRewardSceneOpen,
    subMode,
  ]);

  const activeWordAssembly = isSplit ? splitWordAssembly : immersionWordAssembly;
  const spellIsComplete = spellCollectedIds.length >= spellBundle.slotCount;
  const progressBadge = formatMeowbloxyProgressBadge(
    learnedLetters.length,
    KIDS_ALPHABET_LETTERS.length,
    spelledWords.length,
    KIDS_FIRST_WORDS.length
  );

  return (
    <div
      data-testid="meowbloxy-fullscreen-shell"
      data-alphabet-submode={subMode}
      data-alphabet-layout={layoutMode}
      className="h-full w-full flex flex-col relative overflow-hidden bg-[#f4f1ea] dark:bg-[var(--stage-backdrop)]"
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
            <span className="hidden sm:inline">Meowbloxy</span>
          </button>
          <span
            className="hidden md:inline text-slate-300 select-none shrink-0"
            aria-hidden="true"
          >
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

        {/* Center: Mode Switcher (ABC Explore / Spell Words / Sound Hunt) */}
        <div
          role="tablist"
          aria-label="Meowbloxy playroom mode"
          className="flex items-center gap-0.5 p-1 bg-slate-100 dark:bg-[var(--surface-muted)] rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] overflow-x-auto no-scrollbar min-w-0"
        >
          <button
            type="button"
            role="tab"
            data-testid="alphabet-tab-explore"
            aria-selected={subMode === 'explore'}
            onClick={() => handleSwitchMode('explore')}
            className={`min-h-[32px] px-2.5 sm:px-3 py-1 rounded-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              subMode === 'explore'
                ? 'bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] shadow-2xs'
                : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
            }`}
          >
            ABC Explore
          </button>
          <button
            type="button"
            role="tab"
            data-testid="alphabet-tab-spell"
            aria-selected={subMode === 'spell'}
            onClick={() => handleSwitchMode('spell')}
            className={`min-h-[32px] px-2.5 sm:px-3 py-1 rounded-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              subMode === 'spell'
                ? 'bg-emerald-600 text-white shadow-2xs'
                : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
            }`}
          >
            Spell Words
          </button>
          <button
            type="button"
            role="tab"
            data-testid="alphabet-tab-hunt"
            aria-selected={subMode === 'hunt'}
            onClick={() => handleSwitchMode('hunt')}
            className={`min-h-[32px] px-2.5 sm:px-3 py-1 rounded-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              subMode === 'hunt'
                ? 'bg-amber-500 text-slate-950 shadow-2xs'
                : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
            }`}
          >
            Sound Hunt
          </button>
        </div>

        {/* Right: Progress + Split Toggle + Exit */}
        <div className="flex items-center gap-1.5 shrink-0">
          <span
            data-testid="meowbloxy-progress-badge"
            className="hidden lg:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] text-[11px] font-bold text-slate-700 dark:text-[var(--text-secondary)] tabular-nums whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3 h-3 text-amber-500 shrink-0" />
            <span>{progressBadge}</span>
          </span>

          <button
            type="button"
            data-testid="meowbloxy-split-toggle"
            onClick={() => setLayoutMode((prev) => toggleMeowbloxyLayoutMode(prev))}
            aria-pressed={isSplit}
            title={isSplit ? 'Switch to fullscreen 3D playroom' : 'Switch to Split view'}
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

      {/* Single Persistent WebGL Container Shared Across Modes and Immersion ↔ Split */}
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
          {/* Single CatStage Instance — NEVER remounted across subMode or layout toggles */}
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
              wordAssembly={activeWordAssembly}
              onToggleSlowMo={onToggleSlowMo}
              onChangePlaybackRate={onChangePlaybackRate}
              onMeow={onMeow}
              reducedMotion={reducedMotion}
              staticSceneMode={staticSceneMode}
              hideTopLabel={!isSplit}
              hideBottomCaption={!isSplit}
              onReplay={onReplayStage}
              onCatTap={onCatTap}
              className={isSplit ? '' : 'rounded-none border-0'}
            />
          </div>

          {/* SPLIT MODE: Classic Side-by-Side Breakdown */}
          {isSplit && (
            <div className="lg:col-span-6 min-w-0">
              <KidsAlphabetView
                progress={progress}
                initialSubMode={subMode}
                subModeNonce={splitNonce}
                onSyncScene={onSyncScene}
                onSyncWordAssembly={setSplitWordAssembly}
                onReplayStage={onReplayStage}
                onRecordAlphabet={onRecordAlphabet}
              />
            </div>
          )}

          {/* IMMERSION MODE: Translucent In-World Playroom Controls */}
          {!isSplit && subMode === 'explore' && (
            <div className="pointer-events-none absolute inset-x-2.5 sm:inset-x-4 bottom-2.5 sm:bottom-3.5 z-20 flex flex-col items-center gap-2">
              {/* Collapsible A–Z Grid Drawer */}
              <AnimatePresence>
                {lettersDrawerOpen && (
                  <m.section
                    key="letters-drawer"
                    data-testid="meowbloxy-letters-drawer"
                    aria-label="A to Z letter grid"
                    {...QUIET_BOTTOM_SHEET_PRESET}
                    className="pointer-events-auto w-full max-w-4xl rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white/95 dark:bg-[var(--surface-card)] shadow-xl p-3 sm:p-3.5 space-y-2.5 max-h-[44dvh] flex flex-col"
                  >
                    <div className="flex items-center justify-between gap-2 shrink-0">
                      <span className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">
                        A–Z Cubes ({learnedLetters.length}/{KIDS_ALPHABET_LETTERS.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => setLettersDrawerOpen(false)}
                        aria-label="Close A to Z drawer"
                        className="w-8 h-8 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-[var(--text-primary)] hover:bg-slate-100"
                      >
                        <ChevronDown className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="overflow-y-auto overscroll-contain grid grid-cols-6 sm:grid-cols-9 md:grid-cols-13 gap-1.5 pr-0.5">
                      {KIDS_ALPHABET_LETTERS.map((item) => {
                        const selected = item.letter === activeLetterMeta.letter;
                        const learned = learnedLetters.includes(item.letter);
                        return (
                          <button
                            key={item.letter}
                            type="button"
                            data-testid={`alphabet-letter-${item.letter}`}
                            onClick={() => handleSelectExploreLetter(item.letter)}
                            className={`relative min-h-[42px] rounded-xl border text-center transition-colors flex flex-col items-center justify-center ${
                              selected
                                ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                                : TILE_ACCENT_CLASSES[item.colorIndex % TILE_ACCENT_CLASSES.length]
                            }`}
                          >
                            <span className="text-sm font-black leading-none">
                              {item.letter}
                            </span>
                            <span
                              className={`text-[10px] leading-none mt-0.5 ${
                                selected ? 'text-slate-300' : 'opacity-70'
                              }`}
                            >
                              {item.lowercase}
                            </span>
                            {learned && (
                              <span
                                className={`absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full ${
                                  selected ? 'bg-emerald-300' : 'bg-emerald-500'
                                }`}
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </m.section>
                )}
              </AnimatePresence>

              {/* Compact ABC Explore Spotlight Card */}
              <div className="pointer-events-auto w-full max-w-4xl rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white/95 dark:bg-[var(--surface-card)] px-3.5 py-2.5 shadow-lg space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-12 h-12 rounded-2xl border-2 flex flex-col items-center justify-center shrink-0 ${
                        TILE_ACCENT_CLASSES[
                          activeLetterMeta.colorIndex % TILE_ACCENT_CLASSES.length
                        ]
                      }`}
                    >
                      <span className="text-xl font-black leading-none">
                        {activeLetterMeta.letter}
                      </span>
                      <span className="text-[10px] font-bold opacity-75 leading-none">
                        {activeLetterMeta.lowercase}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <span className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-[var(--text-primary)]">
                          {activeLetterMeta.letter} is for {activeLetterMeta.word}
                        </span>
                        <span className="font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                          {activeLetterMeta.phonicsSound}
                        </span>
                      </div>
                      <p className="text-[11px] sm:text-xs text-slate-600 dark:text-[var(--text-muted)] truncate">
                        {activeLetterMeta.funCue}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center flex-wrap gap-1.5 shrink-0">
                    <button
                      type="button"
                      data-testid="alphabet-hear-sound"
                      onClick={() => handleSelectExploreLetter(activeLetterMeta.letter, true)}
                      className="min-h-[36px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                    >
                      <Volume2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Hear Sound &amp; Bounce</span>
                    </button>

                    <button
                      type="button"
                      data-testid="alphabet-toggle-action-scene"
                      onClick={() =>
                        setExploreStageView((v) => (v === 'cubes' ? 'action' : 'cubes'))
                      }
                      aria-pressed={exploreStageView === 'action'}
                      className={`min-h-[36px] px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                        exploreStageView === 'action'
                          ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                          : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-800 dark:text-[var(--text-primary)] hover:bg-slate-50'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>{exploreStageView === 'action' ? 'Cubes' : 'Act Out'}</span>
                    </button>

                    <button
                      type="button"
                      data-testid="meowbloxy-letters-drawer-toggle"
                      onClick={() => setLettersDrawerOpen((v) => !v)}
                      aria-expanded={lettersDrawerOpen}
                      className={`min-h-[36px] px-2.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                        lettersDrawerOpen
                          ? 'bg-amber-100 dark:bg-amber-950/60 border-amber-400 text-amber-900 dark:text-amber-200'
                          : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-800 dark:text-[var(--text-primary)] hover:bg-slate-100'
                      }`}
                    >
                      <Grid3x3 className="w-3.5 h-3.5 shrink-0" />
                      <span>A–Z</span>
                      {lettersDrawerOpen ? (
                        <ChevronDown className="w-3 h-3 shrink-0" />
                      ) : (
                        <ChevronUp className="w-3 h-3 shrink-0" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Cube Group Switcher */}
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pt-0.5">
                  {KIDS_ALPHABET_GROUPS.map((group) => {
                    const active = exploreGroupIdx === group.id;
                    return (
                      <button
                        key={group.id}
                        type="button"
                        data-testid={`alphabet-group-${group.id}`}
                        onClick={() => {
                          setExploreGroupIdx(group.id);
                          setExploreStageView('cubes');
                          const first = group.letters[0];
                          setActiveLetterChar(first);
                          setExploreSelectedCubeIds([`letter-${first}`]);
                        }}
                        className={`min-h-[28px] px-2.5 rounded-lg border text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                          active
                            ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                            : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900'
                        }`}
                      >
                        {group.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {!isSplit && subMode === 'spell' && (
            <div className="pointer-events-none absolute inset-x-2.5 sm:inset-x-4 bottom-2.5 sm:bottom-3.5 z-20 flex flex-col items-center gap-2">
              {/* Collapsible Words Picker Drawer */}
              <AnimatePresence>
                {wordsDrawerOpen && (
                  <m.section
                    key="words-drawer"
                    data-testid="meowbloxy-words-drawer"
                    aria-label="Spell words picker"
                    {...QUIET_BOTTOM_SHEET_PRESET}
                    className="pointer-events-auto w-full max-w-4xl rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white/95 dark:bg-[var(--surface-card)] shadow-xl p-3 space-y-2.5 max-h-[42dvh] flex flex-col"
                  >
                    <div className="flex items-center justify-between gap-2 shrink-0">
                      <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-[var(--surface-muted)] rounded-xl">
                        {(
                          [
                            { id: 'all', label: 'All' },
                            { id: 'starter', label: 'Starter' },
                            { id: 'explorer', label: 'Explorer' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setWordSetFilter(opt.id)}
                            className={`min-h-[28px] px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors ${
                              wordSetFilter === opt.id
                                ? 'bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] shadow-2xs'
                                : 'text-slate-600 dark:text-[var(--text-muted)]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => setWordsDrawerOpen(false)}
                        aria-label="Close word picker"
                        className="w-8 h-8 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] flex items-center justify-center text-slate-500 hover:bg-slate-100"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="overflow-y-auto overscroll-contain grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                      {filteredWords.map((w) => {
                        const active = w.id === activeWordItem.id;
                        const done = spelledWords.includes(w.id);
                        return (
                          <button
                            key={w.id}
                            type="button"
                            data-testid={`alphabet-word-${w.id}`}
                            onClick={() => handleSelectWord(w.id)}
                            className={`min-h-[38px] px-2 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap transition-colors ${
                              active
                                ? 'bg-emerald-600 border-emerald-700 text-white'
                                : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-800 dark:text-[var(--text-primary)] hover:border-emerald-400'
                            }`}
                          >
                            <span>{w.word}</span>
                            {done && <Check className="w-3 h-3 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </m.section>
                )}
              </AnimatePresence>

              {/* Compact Spell Words Builder HUD */}
              <div className="pointer-events-auto w-full max-w-4xl rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white/95 dark:bg-[var(--surface-card)] px-3.5 py-2.5 shadow-lg space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0 flex-wrap">
                    <span className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-[var(--text-primary)] whitespace-nowrap">
                      Spell “{activeWordItem.word}”
                    </span>
                    <div className="flex items-center gap-1" aria-label="Word slots">
                      {spellBundle.targetLetters.map((char, idx) => {
                        const filledId = spellCollectedIds[idx];
                        return (
                          <span
                            key={`${activeWordItem.id}-slot-${idx}`}
                            className={`w-7 h-7 rounded-lg border text-xs font-black inline-flex items-center justify-center tabular-nums ${
                              filledId
                                ? 'bg-emerald-600 border-emerald-700 text-white'
                                : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-dashed border-slate-300 dark:border-slate-600 text-slate-400'
                            }`}
                          >
                            {filledId ? char : '_'}
                          </span>
                        );
                      })}
                    </div>
                    <span className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] truncate hidden md:inline">
                      {activeWordItem.hint}
                    </span>
                  </div>

                  {/* Delivery toggle + Words drawer */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      data-testid="alphabet-delivery-carry"
                      onClick={() => setDeliveryStyle('carry')}
                      aria-pressed={deliveryStyle === 'carry'}
                      className={`min-h-[30px] px-2 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                        deliveryStyle === 'carry'
                          ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                          : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-600 dark:text-[var(--text-muted)]'
                      }`}
                    >
                      <Hand className="w-3 h-3 shrink-0" />
                      <span>Carry</span>
                    </button>
                    <button
                      type="button"
                      data-testid="alphabet-delivery-push"
                      onClick={() => setDeliveryStyle('push')}
                      aria-pressed={deliveryStyle === 'push'}
                      className={`min-h-[30px] px-2 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                        deliveryStyle === 'push'
                          ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                          : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-600 dark:text-[var(--text-muted)]'
                      }`}
                    >
                      <Footprints className="w-3 h-3 shrink-0" />
                      <span>Push</span>
                    </button>
                    <button
                      type="button"
                      data-testid="meowbloxy-words-drawer-toggle"
                      onClick={() => setWordsDrawerOpen((v) => !v)}
                      aria-expanded={wordsDrawerOpen}
                      className="min-h-[30px] px-2.5 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] text-[11px] font-bold text-slate-800 dark:text-[var(--text-primary)] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                    >
                      <span>Words</span>
                      {wordsDrawerOpen ? (
                        <ChevronDown className="w-3 h-3" />
                      ) : (
                        <ChevronUp className="w-3 h-3" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Cube tiles + quick controls */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {spellBundle.blocks.map((block) => {
                      const picked = spellCollectedIds.includes(block.id);
                      return (
                        <button
                          key={block.id}
                          type="button"
                          data-testid={`alphabet-spell-tile-${block.id}`}
                          disabled={picked}
                          onClick={() => handlePickSpellCube(block.id)}
                          className={`min-w-[40px] min-h-[38px] px-2 rounded-xl border-2 text-sm font-black transition-colors ${
                            picked
                              ? 'opacity-45 border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-[#1a232b] text-slate-400 dark:text-slate-500 cursor-default'
                              : TILE_ACCENT_CLASSES[
                                  (block.colorIndex ?? 0) % TILE_ACCENT_CLASSES.length
                                ]
                          }`}
                        >
                          {block.text}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                    <button
                      type="button"
                      data-testid="alphabet-spell-auto"
                      onClick={handleAutoAssembleWord}
                      className="min-h-[34px] px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                    >
                      <Play className="w-3 h-3 fill-current shrink-0" />
                      <span>Auto</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleUndoSpell}
                      disabled={spellCollectedIds.length === 0}
                      aria-label="Undo last cube"
                      className="min-h-[34px] px-2 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] disabled:opacity-40 text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center gap-1 text-xs font-semibold shrink-0"
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleResetSpell}
                      aria-label="Scatter cubes again"
                      className="min-h-[34px] px-2 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center gap-1 text-xs font-semibold shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      data-testid="alphabet-spell-reward"
                      onClick={() => setSpellRewardSceneOpen((v) => !v)}
                      className={`min-h-[34px] px-2.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                        spellRewardSceneOpen
                          ? 'bg-amber-500 border-amber-600 text-slate-950'
                          : spellIsComplete
                            ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-400 text-amber-900 dark:text-amber-200'
                            : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)]'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>{spellRewardSceneOpen ? 'Track' : 'Reward'}</span>
                    </button>
                    <button
                      type="button"
                      data-testid="alphabet-spell-next"
                      onClick={handleNextWord}
                      className="min-h-[34px] px-2.5 rounded-xl bg-slate-900 dark:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                    >
                      <span>Next</span>
                      <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                    </button>
                  </div>
                </div>

                <AnimatePresence>
                  {spellFeedback && (
                    <m.div
                      key={spellFeedback.message}
                      {...QUIET_PANEL_PRESET}
                      className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold flex flex-wrap items-center gap-2 ${
                        spellFeedback.tone === 'good'
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800/60'
                          : spellFeedback.tone === 'try'
                            ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-900 dark:text-rose-200 border border-rose-200 dark:border-rose-800/60'
                            : 'bg-slate-50 dark:bg-[var(--surface-subtle)] text-slate-700 dark:text-[var(--text-secondary)] border border-slate-200 dark:border-[var(--border-hairline)]'
                      }`}
                    >
                      <span>{spellFeedback.message}</span>
                      {spellFeedback.awardedXp ? (
                        <span className="font-mono text-[11px] font-bold">
                          +{spellFeedback.awardedXp} XP
                        </span>
                      ) : null}
                      {spellFeedback.awardedCoins ? (
                        <span className="font-mono text-[11px] font-bold text-amber-700 dark:text-amber-300">
                          +{spellFeedback.awardedCoins} Coins
                        </span>
                      ) : null}
                    </m.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          )}

          {!isSplit && subMode === 'hunt' && (
            <>
              {/* Top-left Round & Streak Counter */}
              <div className="absolute top-3 left-3 z-20 flex items-center gap-1.5">
                <div
                  data-testid="meowbloxy-hunt-streak"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 dark:border-amber-700/70 bg-white/95 dark:bg-[var(--surface-card)] px-3 py-1.5 text-xs font-bold text-amber-900 dark:text-amber-200 shadow-sm tabular-nums whitespace-nowrap"
                >
                  <Flame className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>Streak {huntStreak}</span>
                  <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-slate-600 dark:text-[var(--text-muted)]">
                    R{huntRoundNum}
                  </span>
                </div>
              </div>

              {/* Compact Sound Hunt Bottom HUD */}
              <div className="pointer-events-none absolute inset-x-2.5 sm:inset-x-4 bottom-2.5 sm:bottom-3.5 z-20 flex flex-col items-center">
                <div className="pointer-events-auto w-full max-w-4xl rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white/95 dark:bg-[var(--surface-card)] px-3.5 py-2.5 shadow-lg space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-[var(--text-primary)]">
                        Find the{' '}
                        <span className="font-mono text-amber-700 dark:text-amber-300">
                          {huntRound.target.phonicsSound}
                        </span>{' '}
                        cube!
                      </p>
                      {huntPeekLetter && (
                        <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                          Clue: {huntRound.target.letter} is for {huntRound.target.word}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                      <button
                        type="button"
                        data-testid="alphabet-hunt-hear"
                        onClick={() => speakForKid(`Find ${huntRound.target.spokenPhonics}`)}
                        className="min-h-[34px] px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                      >
                        <Volume2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Hear Sound</span>
                      </button>

                      <button
                        type="button"
                        data-testid="alphabet-hunt-clue"
                        onClick={() => setHuntPeekLetter((v) => !v)}
                        aria-pressed={huntPeekLetter}
                        className="min-h-[34px] px-2.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] text-slate-800 dark:text-[var(--text-primary)] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                      >
                        {huntPeekLetter ? (
                          <Eye className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{huntPeekLetter ? 'Hide' : 'Clue'}</span>
                      </button>

                      <button
                        type="button"
                        data-testid="alphabet-hunt-next"
                        onClick={handleNextHuntRound}
                        className="min-h-[34px] px-3 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                      >
                        <span>Next</span>
                        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    {huntRound.blocks.map((block) => {
                      const picked = huntCollectedIds.includes(block.id);
                      return (
                        <button
                          key={block.id}
                          type="button"
                          data-testid={`alphabet-hunt-tile-${block.text}`}
                          onClick={() => handlePickHuntCube(block.id)}
                          className={`min-w-[44px] min-h-[40px] px-2.5 rounded-xl border-2 text-sm font-black transition-colors ${
                            picked
                              ? 'bg-emerald-600 border-emerald-700 text-white'
                              : TILE_ACCENT_CLASSES[
                                  (block.colorIndex ?? 0) % TILE_ACCENT_CLASSES.length
                                ]
                          }`}
                        >
                          {block.text}
                        </button>
                      );
                    })}
                  </div>

                  <AnimatePresence>
                    {huntFeedback && (
                      <m.div
                        key={`${huntRoundNum}-${huntFeedback.message}`}
                        {...QUIET_PANEL_PRESET}
                        className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold flex flex-wrap items-center gap-2 ${
                          huntFeedback.tone === 'good'
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800/60'
                            : 'bg-rose-50 dark:bg-rose-950/50 text-rose-900 dark:text-rose-200 border border-rose-200 dark:border-rose-800/60'
                        }`}
                      >
                        <span>{huntFeedback.message}</span>
                        {huntFeedback.awardedXp ? (
                          <span className="font-mono text-[11px] font-bold">
                            +{huntFeedback.awardedXp} XP
                          </span>
                        ) : null}
                        {huntFeedback.awardedCoins ? (
                          <span className="font-mono text-[11px] font-bold text-amber-700 dark:text-amber-300">
                            +{huntFeedback.awardedCoins} Coins
                          </span>
                        ) : null}
                      </m.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
