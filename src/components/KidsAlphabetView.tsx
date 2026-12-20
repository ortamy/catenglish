import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronRight,
  Eye,
  Footprints,
  Hand,
  HelpCircle,
  RotateCcw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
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
import { WordAssemblyDeliveryStyle } from '../engine/wordAssemblyEngine';
import { StageWordAssemblyConfig } from '../three/CatStage';
import { SceneSpec, UserProgress } from '../types/learning';

type AlphabetSubMode = 'explore' | 'spell' | 'hunt';
type WordSetFilter = 'all' | 'starter' | 'explorer';

interface KidsAlphabetViewProps {
  progress: UserProgress;
  initialSubMode?: AlphabetSubMode;
  subModeNonce?: number;
  onSyncScene: (scene: SceneSpec, reactionType?: 'happy' | 'oops' | 'pet') => void;
  onSyncWordAssembly: (config: StageWordAssemblyConfig | undefined) => void;
  onReplayStage: () => void;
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
}

const TILE_ACCENT_CLASSES = [
  'border-rose-200 dark:border-rose-800/70 bg-rose-50/70 dark:bg-rose-950/40 text-rose-900 dark:text-rose-300 hover:border-rose-400',
  'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-300 hover:border-emerald-400',
  'border-sky-200 dark:border-sky-800/70 bg-sky-50/70 dark:bg-sky-950/40 text-sky-900 dark:text-sky-300 hover:border-sky-400',
  'border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 hover:border-amber-400',
  'border-violet-200 dark:border-violet-800/70 bg-violet-50/70 dark:bg-violet-950/40 text-violet-900 dark:text-violet-300 hover:border-violet-400',
];

const DEFAULT_CUBES_STAGE_SCENE: SceneSpec = {
  sceneId: 'word-blocks',
  action: 'inspectClues',
  mood: 'happy',
  accessibleText: 'Bright 3D alphabet cubes scattered around the vinyl cat.',
  caption: 'Tap any 3D letter cube to play!',
};

export const KidsAlphabetView: React.FC<KidsAlphabetViewProps> = ({
  progress,
  initialSubMode,
  subModeNonce,
  onSyncScene,
  onSyncWordAssembly,
  onReplayStage,
  onRecordAlphabet,
}) => {
  const [subMode, setSubMode] = useState<AlphabetSubMode>(initialSubMode ?? 'explore');

  useEffect(() => {
    if (initialSubMode) {
      setSubMode(initialSubMode);
    }
  }, [initialSubMode, subModeNonce]);

  // Explore state
  const [activeLetterChar, setActiveLetterChar] = useState<string>('A');
  const [exploreGroupIdx, setExploreGroupIdx] = useState<number>(0);
  const [exploreStageView, setExploreStageView] = useState<'cubes' | 'action'>('cubes');
  const [exploreSelectedCubeIds, setExploreSelectedCubeIds] = useState<string[]>(['letter-A']);
  const [showAllLettersMobile, setShowAllLettersMobile] = useState<boolean>(false);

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
          onSyncScene(DEFAULT_CUBES_STAGE_SCENE, 'oops');
          speakForKid(`Oops! Try ${res.expectedChar}!`);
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

  const handlePickHuntCube = useCallback(
    (blockId: string) => {
      const res = evaluateHuntCubePick(huntRound.target.letter, huntRound.blocks, blockId);
      if (res.accepted) {
        setHuntCollectedIds([blockId]);
        playCorrectSound(progress.soundEnabled);
        speakForKid(
          `Yes! ${huntRound.target.letter} is for ${huntRound.target.word}!`
        );
        const rec = onRecordAlphabet({
          letter: huntRound.target.letter,
          xpReward: 10,
        });
        setHuntFeedback({
          tone: 'good',
          message: res.feedback,
          awardedXp: rec.awardedXp,
          awardedCoins: rec.awardedCoins,
          dailyGoalCoinsAwarded: rec.dailyGoalCoinsAwarded,
        });
        onReplayStage();
      } else {
        playWrongSound(progress.soundEnabled);
        speakForKid(`That is ${res.pickedLetter}. Find ${huntRound.target.letter}!`);
        setHuntFeedback({
          tone: 'try',
          message: res.feedback,
        });
      }
    },
    [
      huntRound.blocks,
      huntRound.target.letter,
      huntRound.target.word,
      onRecordAlphabet,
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

  // Synchronize the 3D CatStage whenever Alphabet subMode, active cubes, or delivery style changes
  useEffect(() => {
    if (subMode === 'explore') {
      if (exploreStageView === 'action') {
        onSyncWordAssembly(undefined);
        onSyncScene(activeLetterMeta.actionScene, 'happy');
        return;
      }
      onSyncScene(DEFAULT_CUBES_STAGE_SCENE);
      onSyncWordAssembly({
        seed: `alphabet-explore-${exploreGroupIdx}`,
        mode: 'alphabet-explore',
        blocks: exploreBundle.blocks,
        collectedIds: exploreSelectedCubeIds,
        onSelectBlock: handleExploreCubeSelect,
        onReset: () => setExploreSelectedCubeIds([]),
      });
      return;
    }

    if (subMode === 'spell') {
      if (spellRewardSceneOpen) {
        onSyncWordAssembly(undefined);
        onSyncScene(activeWordItem.rewardScene, 'happy');
        return;
      }
      onSyncScene(DEFAULT_CUBES_STAGE_SCENE);
      onSyncWordAssembly({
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
      });
      return;
    }

    // Sound Hunt mode
    onSyncScene(DEFAULT_CUBES_STAGE_SCENE);
    onSyncWordAssembly({
      seed: huntRound.seedKey,
      mode: 'alphabet-explore',
      blocks: huntRound.blocks,
      collectedIds: huntCollectedIds,
      onSelectBlock: handlePickHuntCube,
      onReset: () => {
        setHuntCollectedIds([]);
        setHuntFeedback(null);
      },
    });
  }, [
    subMode,
    exploreStageView,
    exploreGroupIdx,
    exploreBundle.blocks,
    exploreSelectedCubeIds,
    activeLetterMeta.actionScene,
    handleExploreCubeSelect,
    spellRewardSceneOpen,
    activeWordItem,
    deliveryStyle,
    spellBundle.slotCount,
    spellBundle.blocks,
    spellCollectedIds,
    spellSequenceNonce,
    handlePickSpellCube,
    handleAutoAssembleWord,
    handleResetSpell,
    huntRound.seedKey,
    huntRound.blocks,
    huntCollectedIds,
    handlePickHuntCube,
    onSyncScene,
    onSyncWordAssembly,
  ]);

  const targetLetters = spellBundle.targetLetters;
  const isWordComplete = spellCollectedIds.length >= targetLetters.length;
  const currentWordIndex = filteredWords.findIndex((w) => w.id === activeWordItem.id);
  const nextWord =
    filteredWords[(currentWordIndex + 1) % Math.max(1, filteredWords.length)] ??
    KIDS_FIRST_WORDS[0];

  const letterProgressPercent = Math.round((learnedLetters.length / 26) * 100);

  return (
    <div className="space-y-4" data-testid="kids-alphabet-view">
      {/* Friendly Header + Mode Switcher */}
      <section className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-[var(--text-primary)]">
              Meowbloxy
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-[var(--text-muted)] mt-0.5">
              Tap 3D letter cubes so the cat leaps, pushes, and builds your first words!
            </p>
          </div>

          <div className="text-left sm:text-right shrink-0">
            <p className="font-display text-sm sm:text-base font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {learnedLetters.length}/26 letters · {spelledWords.length}/{KIDS_FIRST_WORDS.length} words
            </p>
            <div className="w-40 sm:ml-auto h-2 bg-slate-100 dark:bg-[var(--surface-muted)] rounded-full overflow-hidden mt-1.5">
              <div
                className="h-full bg-[#6ED3A7] transition-all duration-300"
                style={{ width: `${letterProgressPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Big Playful Mode Tabs */}
        <div
          role="tablist"
          aria-label="Meowbloxy activity mode"
          className="grid grid-cols-3 gap-1.5 sm:gap-2"
        >
          <button
            type="button"
            role="tab"
            data-testid="alphabet-tab-explore"
            aria-selected={subMode === 'explore'}
            onClick={() => setSubMode('explore')}
            className={`min-h-[48px] px-1.5 sm:px-3 py-2 rounded-xl border text-xs sm:text-sm font-bold transition-colors leading-tight text-center ${
              subMode === 'explore'
                ? 'bg-emerald-600 border-emerald-700 text-white shadow-xs'
                : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-white dark:hover:bg-[var(--surface-elevated)] hover:border-slate-300'
            }`}
          >
            ABC Explore
          </button>
          <button
            type="button"
            role="tab"
            data-testid="alphabet-tab-spell"
            aria-selected={subMode === 'spell'}
            onClick={() => setSubMode('spell')}
            className={`min-h-[48px] px-1.5 sm:px-3 py-2 rounded-xl border text-xs sm:text-sm font-bold transition-colors leading-tight text-center ${
              subMode === 'spell'
                ? 'bg-emerald-600 border-emerald-700 text-white shadow-xs'
                : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-white dark:hover:bg-[var(--surface-elevated)] hover:border-slate-300'
            }`}
          >
            Spell Words
          </button>
          <button
            type="button"
            role="tab"
            data-testid="alphabet-tab-hunt"
            aria-selected={subMode === 'hunt'}
            onClick={() => {
              setSubMode('hunt');
              speakForKid(`Find ${huntRound.target.spokenPhonics}`);
            }}
            className={`min-h-[48px] px-1.5 sm:px-3 py-2 rounded-xl border text-xs sm:text-sm font-bold transition-colors leading-tight text-center ${
              subMode === 'hunt'
                ? 'bg-emerald-600 border-emerald-700 text-white shadow-xs'
                : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-white dark:hover:bg-[var(--surface-elevated)] hover:border-slate-300'
            }`}
          >
            Sound Hunt
          </button>
        </div>
      </section>

      {/* MODE 1: ABC EXPLORE */}
      {subMode === 'explore' && (
        <>
          {/* Active Letter Spotlight Card */}
          <section className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 sm:p-5 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <div
                  className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-2 flex flex-col items-center justify-center shrink-0 ${
                    TILE_ACCENT_CLASSES[activeLetterMeta.colorIndex % TILE_ACCENT_CLASSES.length]
                  }`}
                >
                  <span className="font-display text-3xl sm:text-4xl font-extrabold leading-none">
                    {activeLetterMeta.letter}
                  </span>
                  <span className="text-sm sm:text-base font-bold opacity-80 leading-none mt-1">
                    {activeLetterMeta.lowercase}
                  </span>
                </div>

                <div className="min-w-0">
                  <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    {activeLetterMeta.phonicsSound}
                  </p>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-[var(--text-primary)] mt-0.5">
                    {activeLetterMeta.letter} is for {activeLetterMeta.word}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-[var(--text-muted)] mt-1 leading-relaxed">
                    {activeLetterMeta.funCue}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-1">
              <button
                type="button"
                data-testid="alphabet-hear-sound"
                onClick={() => {
                  playCubeTapPop(
                    progress.soundEnabled,
                    activeLetterMeta.letter.charCodeAt(0) % 8
                  );
                  speakForKid(activeLetterMeta.spokenPhonics);
                  if (exploreStageView === 'cubes') {
                    setExploreSelectedCubeIds([`letter-${activeLetterMeta.letter}`]);
                  }
                  onReplayStage();
                }}
                className="w-full sm:w-auto min-h-[46px] px-4 py-2.5 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <Volume2 className="w-4 h-4" />
                Hear Sound &amp; Bounce
              </button>

              <button
                type="button"
                data-testid="alphabet-toggle-action-scene"
                onClick={() =>
                  setExploreStageView((prev) => (prev === 'cubes' ? 'action' : 'cubes'))
                }
                className={`w-full sm:w-auto min-h-[46px] px-4 py-2.5 rounded-xl border font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                  exploreStageView === 'action'
                    ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                    : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-800 dark:text-[var(--text-primary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                {exploreStageView === 'action'
                  ? 'Back to 3D Cubes'
                  : `Act Out “${activeLetterMeta.word}”`}
              </button>
            </div>
          </section>

          {/* 3D Cube Group Switcher + Big A-Z Tactile Buttons */}
          <section className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-[var(--text-primary)]">
                  Pick Any Letter A–Z
                </h3>
                <p className="text-xs text-slate-500 dark:text-[var(--text-muted)]">
                  Tap a letter here or tap its bright cube directly on the 3D floor.
                </p>
              </div>
            </div>

            {/* 5 Cube Stage Groups */}
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="3D cube groups">
              {KIDS_ALPHABET_GROUPS.map((group) => {
                const active = exploreGroupIdx === group.id;
                return (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => {
                      setExploreGroupIdx(group.id);
                      setExploreStageView('cubes');
                      const first = group.letters[0];
                      setActiveLetterChar(first);
                      setExploreSelectedCubeIds([`letter-${first}`]);
                    }}
                    className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                        : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-white dark:hover:bg-[var(--surface-elevated)]'
                    }`}
                  >
                    Cubes {group.label}
                  </button>
                );
              })}
            </div>

            {/* Mobile Group Focus Bar (<sm) */}
            <div className="flex sm:hidden items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] px-3 py-2">
              <span className="text-xs font-bold text-slate-700 dark:text-[var(--text-secondary)]">
                {showAllLettersMobile
                  ? 'All 26 Letters'
                  : `Group ${KIDS_ALPHABET_GROUPS[exploreGroupIdx]?.label ?? 'A–E'}`}
              </span>
              <button
                type="button"
                data-testid="alphabet-mobile-expand-letters"
                onClick={() => setShowAllLettersMobile((v) => !v)}
                className="min-h-[38px] px-3 rounded-lg bg-white dark:bg-[var(--surface-card)] border border-slate-200 dark:border-[var(--border-hairline)] text-xs font-bold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/60"
              >
                {showAllLettersMobile
                  ? `Only ${KIDS_ALPHABET_GROUPS[exploreGroupIdx]?.label ?? 'Group'}`
                  : 'Show All 26'}
              </button>
            </div>

            {/* Tactile Letter Grid (current group on <sm by default, full A–Z when expanded or sm+) */}
            <div className="grid grid-cols-3 min-[420px]:grid-cols-5 sm:grid-cols-7 gap-2">
              {KIDS_ALPHABET_LETTERS.map((item) => {
                const isSelected = activeLetterMeta.letter === item.letter;
                const isLearned = learnedLetters.includes(item.letter);
                const onStageNow = exploreGroupIdx === item.groupIndex;
                const hideOnMobile = !showAllLettersMobile && !onStageNow;
                return (
                  <button
                    key={item.letter}
                    type="button"
                    data-testid={`alphabet-letter-${item.letter}`}
                    onClick={() => handleSelectExploreLetter(item.letter)}
                    aria-pressed={isSelected}
                    className={`relative min-h-[56px] sm:min-h-[52px] rounded-xl border-2 flex-col items-center justify-center transition-all ${
                      hideOnMobile ? 'hidden sm:flex' : 'flex'
                    } ${
                      isSelected
                        ? 'bg-emerald-600 border-emerald-700 text-white shadow-sm scale-[1.03]'
                        : onStageNow
                          ? `${TILE_ACCENT_CLASSES[item.colorIndex % TILE_ACCENT_CLASSES.length]}`
                          : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-800 dark:text-[var(--text-primary)] hover:border-slate-300 hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                    }`}
                  >
                    <span className="font-display text-lg font-extrabold leading-none">
                      {item.letter}
                      <span className="text-xs font-bold opacity-75 ml-0.5">
                        {item.lowercase}
                      </span>
                    </span>
                    <span className="text-[10px] font-medium opacity-80 mt-0.5 truncate max-w-[90%]">
                      {item.word}
                    </span>
                    {isLearned && (
                      <span
                        aria-hidden="true"
                        className={`absolute top-1 right-1 w-3.5 h-3.5 rounded-full flex items-center justify-center ${
                          isSelected ? 'bg-white dark:bg-[var(--surface-card)] text-emerald-700 dark:text-emerald-400' : 'bg-emerald-500 text-white'
                        }`}
                      >
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        </>
      )}

      {/* MODE 2: SPELL WORDS */}
      {subMode === 'spell' && (
        <>
          {/* Word Set Filter & Word Picker */}
          <section className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Word sets">
                {(
                  [
                    { id: 'all', label: 'All Words (18)' },
                    { id: 'starter', label: '3-Letter (9)' },
                    { id: 'explorer', label: '4-Letter (9)' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setWordSetFilter(opt.id)}
                    className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors whitespace-nowrap ${
                      wordSetFilter === opt.id
                        ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                        : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-white dark:hover:bg-[var(--surface-elevated)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {/* Cat Delivery Action Toggle: Carry & Leap vs Push & Slide */}
              <div
                role="group"
                aria-label="Cat cube action style"
                className="grid grid-cols-2 sm:inline-flex items-center p-1 bg-slate-100 dark:bg-[var(--surface-muted)] rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] w-full sm:w-auto"
              >
                <button
                  type="button"
                  data-testid="alphabet-delivery-carry"
                  onClick={() => {
                    setDeliveryStyle('carry');
                    if (spellCollectedIds.length > 0) {
                      setSpellSequenceNonce((n) => n + 1);
                    }
                  }}
                  aria-pressed={deliveryStyle === 'carry'}
                  className={`min-h-[40px] sm:min-h-[34px] px-2.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                    deliveryStyle === 'carry'
                      ? 'bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] shadow-xs'
                      : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Hand className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  Carry &amp; Leap
                </button>
                <button
                  type="button"
                  data-testid="alphabet-delivery-push"
                  onClick={() => {
                    setDeliveryStyle('push');
                    if (spellCollectedIds.length > 0) {
                      setSpellSequenceNonce((n) => n + 1);
                    }
                  }}
                  aria-pressed={deliveryStyle === 'push'}
                  className={`min-h-[40px] sm:min-h-[34px] px-2.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                    deliveryStyle === 'push'
                      ? 'bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] shadow-xs'
                      : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Footprints className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  Push &amp; Slide
                </button>
              </div>
            </div>

            {/* Word Chips */}
            <div className="flex flex-wrap gap-1.5">
              {filteredWords.map((w) => {
                const isActive = activeWordItem.id === w.id;
                const isDone = spelledWords.includes(w.id);
                return (
                  <button
                    key={w.id}
                    type="button"
                    data-testid={`alphabet-word-${w.word}`}
                    onClick={() => handleSelectWord(w.id)}
                    className={`min-h-[42px] sm:min-h-[38px] px-3.5 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-emerald-600 border-emerald-700 text-white'
                        : isDone
                          ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-200 dark:border-emerald-800/70 text-emerald-900 dark:text-emerald-300 hover:border-emerald-400'
                          : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-800 dark:text-[var(--text-primary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                    }`}
                  >
                    {isDone && <Check className="w-3.5 h-3.5 shrink-0" />}
                    <span>{w.word}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Word Builder Slots & Big Letter Cube Tiles */}
          <section className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 space-y-3.5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-[var(--text-primary)]">
                  Spell “{activeWordItem.word}”
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-[var(--text-muted)] mt-0.5">
                  {activeWordItem.hint}
                </p>
              </div>
              <button
                type="button"
                onClick={() => speakForKid(activeWordItem.spokenPrompt)}
                className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] hover:bg-white dark:hover:bg-[var(--surface-elevated)] text-slate-800 dark:text-[var(--text-primary)] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Volume2 className="w-4 h-4 text-emerald-600" />
                Hear Word
              </button>
            </div>

            {/* Target Word Slots */}
            <div
              className="flex flex-wrap items-center gap-2.5 py-1"
              aria-label="Target word slots"
            >
              {targetLetters.map((targetChar, idx) => {
                const filledId = spellCollectedIds[idx];
                const filledBlock = filledId
                  ? spellBundle.blocks.find((b) => b.id === filledId)
                  : undefined;
                const isNext = idx === spellCollectedIds.length;
                return (
                  <div
                    key={`${activeWordItem.id}-slot-${idx}`}
                    data-testid={`alphabet-slot-${idx}`}
                    className={`w-14 h-16 sm:w-16 sm:h-18 rounded-2xl border-2 flex flex-col items-center justify-center transition-all ${
                      filledBlock
                        ? 'bg-emerald-600 border-emerald-700 text-white shadow-xs'
                        : isNext
                          ? 'bg-amber-50/70 dark:bg-amber-950/40 border-amber-400 border-dashed text-amber-800 dark:text-amber-300'
                          : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] border-dashed text-slate-400 dark:text-[var(--text-subtle)]'
                    }`}
                  >
                    <span className="font-display text-2xl sm:text-3xl font-extrabold leading-none">
                      {filledBlock ? filledBlock.text : targetChar}
                    </span>
                    <span
                      className={`text-[10px] font-bold mt-1 ${
                        filledBlock ? 'text-emerald-100' : 'opacity-65'
                      }`}
                    >
                      {filledBlock ? 'Locked' : isNext ? 'Next' : `Slot ${idx + 1}`}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Tactile Scattered Cube Tiles */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-600 dark:text-[var(--text-muted)]">
                Tap a scattered 3D cube on the stage or tap a big tile below:
              </p>
              <div className="flex flex-wrap gap-2.5">
                {spellBundle.blocks.map((block) => {
                  const used = spellCollectedIds.includes(block.id);
                  const accent =
                    TILE_ACCENT_CLASSES[(block.colorIndex ?? 0) % TILE_ACCENT_CLASSES.length];
                  return (
                    <button
                      key={block.id}
                      type="button"
                      data-testid={`alphabet-spell-tile-${block.id}`}
                      disabled={used}
                      onClick={() => handlePickSpellCube(block.id)}
                      className={`min-w-[60px] min-h-[60px] px-3 py-2 rounded-2xl border-2 flex flex-col items-center justify-center transition-all ${
                        used
                          ? 'bg-slate-100 dark:bg-[var(--surface-muted)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-400 dark:text-[var(--text-subtle)] opacity-50 cursor-not-allowed'
                          : `${accent} shadow-xs active:scale-95`
                      }`}
                    >
                      <span className="font-display text-2xl font-extrabold leading-none">
                        {block.text}
                      </span>
                      {block.subText && (
                        <span className="text-xs font-bold opacity-75 leading-none mt-0.5">
                          {block.subText}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Action & Helper Controls */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-[var(--border-subtle)]">
              {spellCollectedIds.length > 0 && !isWordComplete && (
                <button
                  type="button"
                  onClick={() => {
                    setSpellCollectedIds((prev) => prev.slice(0, -1));
                    setSpellFeedback(null);
                  }}
                  className="flex-1 sm:flex-initial min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-700 dark:text-[var(--text-secondary)] text-xs font-bold inline-flex items-center justify-center"
                >
                  Undo
                </button>
              )}

              {spellCollectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={handleResetSpell}
                  className="flex-1 sm:flex-initial min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-700 dark:text-[var(--text-secondary)] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  Scatter Again
                </button>
              )}

              {!isWordComplete && (
                <button
                  type="button"
                  data-testid="alphabet-spell-auto"
                  onClick={handleAutoAssembleWord}
                  className="w-full sm:w-auto min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  Watch Cat Spell It
                </button>
              )}

              {isWordComplete && (
                <>
                  <button
                    type="button"
                    data-testid="alphabet-spell-replay"
                    onClick={() => {
                      setSpellRewardSceneOpen(false);
                      setSpellSequenceNonce((n) => n + 1);
                    }}
                    className="flex-1 sm:flex-initial min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-800 dark:text-[var(--text-primary)] text-xs font-bold inline-flex items-center justify-center whitespace-nowrap"
                  >
                    Replay Moves
                  </button>
                  <button
                    type="button"
                    data-testid="alphabet-spell-reward"
                    onClick={() => setSpellRewardSceneOpen((v) => !v)}
                    className={`flex-1 sm:flex-initial min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                      spellRewardSceneOpen
                        ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                        : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/60'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    {spellRewardSceneOpen ? 'Back to Cubes' : 'Watch Cat Reward'}
                  </button>
                  <button
                    type="button"
                    data-testid="alphabet-next-word"
                    onClick={() => handleSelectWord(nextWord.id)}
                    className="w-full sm:w-auto min-h-[44px] px-4 py-2 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    Next Word ({nextWord.word})
                    <ChevronRight className="w-4 h-4 shrink-0" />
                  </button>
                </>
              )}
            </div>

            {spellFeedback && (
              <div
                role="status"
                data-testid="alphabet-spell-feedback"
                className={`rounded-xl border px-4 py-3 text-xs sm:text-sm font-semibold flex items-center justify-between gap-3 ${
                  spellFeedback.tone === 'good'
                    ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-200 dark:border-emerald-800/70 text-emerald-950 dark:text-emerald-300'
                    : spellFeedback.tone === 'try'
                      ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/70 text-amber-950 dark:text-amber-300'
                      : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-800 dark:text-[var(--text-primary)]'
                }`}
              >
                <span>{spellFeedback.message}</span>
                <div className="flex items-center gap-2 shrink-0 tabular-nums">
                  {spellFeedback.awardedXp && spellFeedback.awardedXp > 0 ? (
                    <span className="font-display font-bold text-emerald-700 dark:text-emerald-400">
                      +{spellFeedback.awardedXp} XP
                    </span>
                  ) : null}
                  {spellFeedback.awardedCoins && spellFeedback.awardedCoins > 0 ? (
                    <span className="rounded-md bg-amber-100 dark:bg-amber-900/45 border border-amber-200 dark:border-amber-800/70 px-2 py-0.5 text-[11px] font-bold text-amber-900 dark:text-amber-300">
                      +{spellFeedback.awardedCoins} Coins
                      {spellFeedback.dailyGoalCoinsAwarded && spellFeedback.dailyGoalCoinsAwarded > 0
                        ? ` (incl. +${spellFeedback.dailyGoalCoinsAwarded} Goal Bonus!)`
                        : ''}
                    </span>
                  ) : null}
                </div>
              </div>
            )}
          </section>
        </>
      )}

      {/* MODE 3: SOUND HUNT */}
      {subMode === 'hunt' && (
        <section className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                Listening Challenge · Round {huntRoundNum}
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-[var(--text-primary)] mt-0.5">
                Find the {huntRound.target.phonicsSound} cube!
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-[var(--text-muted)] mt-1">
                Clue: It starts the word{' '}
                <strong className="text-slate-900 dark:text-[var(--text-primary)]">{huntRound.target.word}</strong>!
                {huntPeekLetter ? ` (Look for ${huntRound.target.letter}!)` : ''}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto shrink-0">
              <button
                type="button"
                data-testid="alphabet-hunt-hear"
                onClick={() => speakForKid(`Find ${huntRound.target.spokenPhonics}`)}
                className="w-full sm:w-auto min-h-[44px] px-4 py-2 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Volume2 className="w-4 h-4 shrink-0" />
                Hear Sound
              </button>
              <button
                type="button"
                onClick={() => setHuntPeekLetter((v) => !v)}
                className="w-full sm:w-auto min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-700 dark:text-[var(--text-secondary)] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                {huntPeekLetter ? <Eye className="w-4 h-4 shrink-0" /> : <HelpCircle className="w-4 h-4 shrink-0" />}
                {huntPeekLetter ? 'Hide Letter' : 'Show Clue'}
              </button>
            </div>
          </div>

          {/* 5 Candidate Cube Buttons */}
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
            {huntRound.blocks.map((block) => {
              const found = huntCollectedIds.includes(block.id);
              const accent =
                TILE_ACCENT_CLASSES[(block.colorIndex ?? 0) % TILE_ACCENT_CLASSES.length];
              return (
                <button
                  key={block.id}
                  type="button"
                  data-testid={`alphabet-hunt-tile-${block.text}`}
                  onClick={() => handlePickHuntCube(block.id)}
                  className={`min-h-[68px] sm:min-h-[64px] px-2 rounded-2xl border-2 flex flex-col items-center justify-center transition-all ${
                    found
                      ? 'bg-emerald-600 border-emerald-700 text-white scale-[1.03]'
                      : `${accent} shadow-xs active:scale-95`
                  }`}
                >
                  <span className="font-display text-2xl font-extrabold leading-none">
                    {block.text}
                  </span>
                  <span className="text-xs font-bold opacity-80 mt-0.5 truncate max-w-full">
                    {block.subText}
                  </span>
                </button>
              );
            })}
          </div>

          {huntFeedback && (
            <div
              role="status"
              data-testid="alphabet-hunt-feedback"
              className={`rounded-xl border px-4 py-3 text-xs sm:text-sm font-semibold flex flex-wrap items-center justify-between gap-3 ${
                huntFeedback.tone === 'good'
                  ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-200 dark:border-emerald-800/70 text-emerald-950 dark:text-emerald-300'
                  : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/70 text-amber-950 dark:text-amber-300'
              }`}
            >
              <span>{huntFeedback.message}</span>
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-between sm:justify-end shrink-0 tabular-nums">
                {huntFeedback.awardedXp && huntFeedback.awardedXp > 0 ? (
                  <span className="font-display font-bold text-emerald-700 dark:text-emerald-400">
                    +{huntFeedback.awardedXp} XP
                  </span>
                ) : null}
                {huntFeedback.awardedCoins && huntFeedback.awardedCoins > 0 ? (
                  <span className="rounded-md bg-amber-100 dark:bg-amber-900/45 border border-amber-200 dark:border-amber-800/70 px-2 py-0.5 text-[11px] font-bold text-amber-900 dark:text-amber-300">
                    +{huntFeedback.awardedCoins} Coins
                    {huntFeedback.dailyGoalCoinsAwarded && huntFeedback.dailyGoalCoinsAwarded > 0
                      ? ` (incl. +${huntFeedback.dailyGoalCoinsAwarded} Goal Bonus!)`
                      : ''}
                  </span>
                ) : null}
                {huntFeedback.tone === 'good' && (
                  <button
                    type="button"
                    data-testid="alphabet-hunt-next"
                    onClick={handleNextHuntRound}
                    className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap"
                  >
                    Next Sound
                    <ChevronRight className="w-4 h-4 shrink-0" />
                  </button>
                )}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
