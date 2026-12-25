import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, m } from 'motion/react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Columns2,
  Copy,
  Loader2,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  playCatMeow,
  playCorrectSound,
  playWrongSound,
  stopSpeaking,
} from '../audio/soundEffects';
import {
  createInitialMeowthonState,
  createLocalPassAndPlayAdapter,
  createMeowthonPlayers,
  filterMeowthonLessonSummaries,
  getDefaultLessonIdsForPreset,
  getNextLessonIdInQueue,
  getPublicMeowthonView,
  loadMeowthonQuestionsForLessonIds,
  MEOWTHON_BLOCK_LENGTH_OPTIONS,
  MEOWTHON_LEVEL_PRESETS,
  MEOWTHON_TIMER_OPTIONS,
  MeowthonBlockLength,
  MeowthonRunState,
  MeowthonTimerSec,
  proceedFromLeaderboard,
  proceedFromReveal,
  startMeowthonBlock,
  submitMeowthonTurnAnswer,
  tickMeowthonTimer,
} from '../engine/meowthonEngine';
import { resolveEffectiveEquippedOutfits } from '../engine/catOutfitShopEngine';
import { QUIET_BOTTOM_SHEET_PRESET, QUIET_PANEL_PRESET } from '../engine/quietMotion';
import { MeowthonRoomStage } from '../three/MeowthonRoomStage';
import type { CefrLevel, UserProgress } from '../types/learning';

export interface MeowthonFullscreenShellProps {
  progress: UserProgress;
  onSpeak: (text: string) => void;
  onMeow: (mood?: 'friendly' | 'happy' | 'curious' | 'sleepy') => void;
  onAwardBlockReward: (payload: { xp: number; coins: number; scoreValue?: number }) => void;
  onRecordMistake?: (payload: {
    id: string;
    lessonId: string;
    exerciseId: string;
    reviewTag: string;
    prompt: string;
    correctAnswer: string;
  }) => void;
  onBackToGames: () => void;
  onExitFullscreen: () => void;
}

export const MeowthonFullscreenShell: React.FC<MeowthonFullscreenShellProps> = ({
  progress,
  onSpeak,
  onMeow,
  onAwardBlockReward,
  onRecordMistake,
  onBackToGames,
  onExitFullscreen,
}) => {
  const [layoutMode, setLayoutMode] = useState<'immersion' | 'split'>('immersion');
  const [localSoundEnabled, setLocalSoundEnabled] = useState(progress.soundEnabled);
  const [lessonPickerOpen, setLessonPickerOpen] = useState(false);
  const [lessonQuery, setLessonQuery] = useState('');
  const [codeCopied, setCodeCopied] = useState(false);
  const [seedCounter, setSeedCounter] = useState(1);

  const [run, setRun] = useState<MeowthonRunState>(() =>
    createInitialMeowthonState({
      seed: 1,
      playerCount: 2,
      primaryPersona: progress.activeCatPersona ?? 'classic',
      levelPreset:
        progress.preferredCefrLevel === 'B1+'
          ? 'B1'
          : progress.preferredCefrLevel === 'A2'
            ? 'A2'
            : 'A1',
      timerSec: 15,
      blockLength: 5,
    })
  );

  const equippedOutfits = useMemo(
    () => resolveEffectiveEquippedOutfits(progress),
    [progress]
  );
  const awardedSummaryKeyRef = useRef<string | null>(null);
  const recordedRevealMistakeKeyRef = useRef<string | null>(null);

  const publicView = useMemo(() => getPublicMeowthonView(run), [run]);
  const activeQuestion = run.questions[run.questionIndex];
  const activePlayer =
    run.phase === 'turn-blind' ? run.players[run.activePlayerIndex] ?? null : null;

  const filteredSummaries = useMemo(
    () =>
      filterMeowthonLessonSummaries({
        level: run.levelPreset,
        query: lessonQuery,
        limit: 40,
      }),
    [run.levelPreset, lessonQuery]
  );

  const roomAdapter = useMemo(
    () =>
      createLocalPassAndPlayAdapter(run.roomCode, (_pid, option, _rem, timedOut) => {
        setRun((prev) => submitMeowthonTurnAnswer(prev, option, { timedOut }));
      }),
    [run.roomCode]
  );

  // Award coins + XP once per completed block summary
  useEffect(() => {
    if (run.phase !== 'summary' || !run.reward) {
      awardedSummaryKeyRef.current = null;
      return;
    }
    const key = `${run.seed}:${run.lessonQueueIndex}:${run.questions.length}`;
    if (awardedSummaryKeyRef.current === key) return;
    awardedSummaryKeyRef.current = key;
    onAwardBlockReward({
      xp: run.reward.totalXp,
      coins: run.reward.totalCoins,
      scoreValue: run.players[0]?.score ?? 0,
    });
    playCorrectSound(localSoundEnabled);
  }, [run.phase, run.reward, run.seed, run.lessonQueueIndex, run.questions.length, run.players, onAwardBlockReward, localSoundEnabled]);

  // Enqueue Player 1 missed/timed-out reveal questions into Stumble Deck once per question
  useEffect(() => {
    if (run.phase !== 'reveal' || !activeQuestion || !onRecordMistake) return;
    const revealKey = `${run.seed}:${run.lessonQueueIndex}:${run.questionIndex}`;
    if (recordedRevealMistakeKeyRef.current === revealKey) return;
    const primaryPlayerId = run.players[0]?.id;
    const primaryEntry = primaryPlayerId
      ? run.lastReveal.find((entry) => entry.playerId === primaryPlayerId)
      : run.lastReveal[0];
    if (!primaryEntry || primaryEntry.isCorrect) return;
    recordedRevealMistakeKeyRef.current = revealKey;
    onRecordMistake({
      id: `game:meowthon:${activeQuestion.lessonId}:${activeQuestion.id}`,
      lessonId: activeQuestion.lessonId,
      exerciseId: activeQuestion.id,
      reviewTag: 'grammar',
      prompt: activeQuestion.prompt || activeQuestion.spokenSentence,
      correctAnswer: activeQuestion.correctAnswer,
    });
  }, [
    run.phase,
    run.seed,
    run.lessonQueueIndex,
    run.questionIndex,
    run.players,
    run.lastReveal,
    activeQuestion,
    onRecordMistake,
  ]);

  // Countdown tick pauses automatically when browser tab is hidden
  useEffect(() => {
    if (run.phase !== 'turn-blind') return;
    let lastTs = performance.now();
    const id = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) {
        lastTs = performance.now();
        return;
      }
      const now = performance.now();
      const dt = Math.min(0.25, (now - lastTs) / 1000);
      lastTs = now;
      setRun((prev) => tickMeowthonTimer(prev, dt));
    }, 100);
    return () => window.clearInterval(id);
  }, [run.phase]);

  // Clean up speech on unmount or OS fullscreen exit
  useEffect(() => {
    const onFullscreenChange = () => {
      if (typeof document !== 'undefined' && !document.fullscreenElement) {
        stopSpeaking();
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      stopSpeaking();
    };
  }, []);

  const handleExit = useCallback(() => {
    stopSpeaking();
    onExitFullscreen();
  }, [onExitFullscreen]);

  // Keyboard shortcuts: Escape closes picker/split then exits; 1-4 answer in blind turn
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        if (lessonPickerOpen) {
          setLessonPickerOpen(false);
        } else if (layoutMode === 'split') {
          setLayoutMode('immersion');
        } else {
          handleExit();
        }
        return;
      }
      if (run.phase === 'turn-blind' && activeQuestion) {
        const idx = ['1', '2', '3', '4'].indexOf(e.key);
        if (idx >= 0 && activeQuestion.options[idx]) {
          e.preventDefault();
          roomAdapter.submitAnswer(
            activePlayer?.id ?? '',
            activeQuestion.options[idx],
            run.turnRemainingSec,
            false
          );
          playCatMeow(localSoundEnabled, 'curious');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    lessonPickerOpen,
    layoutMode,
    handleExit,
    run.phase,
    run.turnRemainingSec,
    activeQuestion,
    activePlayer,
    roomAdapter,
    localSoundEnabled,
  ]);

  const handleSelectLevelPreset = useCallback((level: 'ALL' | CefrLevel) => {
    setRun((prev) => ({
      ...prev,
      levelPreset: level,
      selectedLessonIds: getDefaultLessonIdsForPreset(level, 3),
    }));
  }, []);

  const handleToggleLesson = useCallback((lessonId: string) => {
    setRun((prev) => {
      const exists = prev.selectedLessonIds.includes(lessonId);
      if (exists && prev.selectedLessonIds.length <= 1) return prev;
      return {
        ...prev,
        selectedLessonIds: exists
          ? prev.selectedLessonIds.filter((id) => id !== lessonId)
          : [...prev.selectedLessonIds, lessonId].slice(0, 6),
      };
    });
  }, []);

  const handleLaunchBlock = useCallback(
    async (targetLessonId?: string, nextQueueIndex = 0) => {
      const nextSeed = seedCounter + 1;
      setSeedCounter(nextSeed);
      awardedSummaryKeyRef.current = null;
      recordedRevealMistakeKeyRef.current = null;
      setRun((prev) => ({ ...prev, phase: 'loading', errorMessage: null, seed: nextSeed }));
      try {
        const { questions } = await loadMeowthonQuestionsForLessonIds(run.selectedLessonIds, {
          blockLength: run.blockLength,
          seed: nextSeed,
          targetLessonId,
        });
        setRun((prev) => startMeowthonBlock(prev, questions, nextQueueIndex));
        playCatMeow(localSoundEnabled, 'happy');
      } catch {
        setRun((prev) => ({
          ...prev,
          phase: 'error',
          errorMessage: 'Could not load lesson questions. Please retry.',
        }));
      }
    },
    [run.selectedLessonIds, run.blockLength, seedCounter, localSoundEnabled]
  );

  const handleNextLesson = useCallback(() => {
    const { nextLessonId, nextQueueIndex } = getNextLessonIdInQueue(run);
    void handleLaunchBlock(nextLessonId ?? undefined, nextQueueIndex);
  }, [run, handleLaunchBlock]);

  const handleCopyCode = useCallback(() => {
    try {
      void navigator.clipboard?.writeText(run.roomCode);
      setCodeCopied(true);
      window.setTimeout(() => setCodeCopied(false), 1600);
    } catch {
      // Ignore clipboard failures in restricted iframes
    }
  }, [run.roomCode]);

  const handleSelectOption = useCallback(
    (option: string) => {
      if (run.phase !== 'turn-blind' || !activePlayer) return;
      roomAdapter.submitAnswer(activePlayer.id, option, run.turnRemainingSec, false);
      onMeow('curious');
    },
    [run.phase, run.turnRemainingSec, activePlayer, roomAdapter, onMeow]
  );

  const boardMeta = useMemo(() => {
    if (run.phase === 'lobby' || run.phase === 'loading') {
      return {
        title: `Meowthon · ${run.levelPreset}`,
        subtitle: `${run.selectedLessonIds.length} lessons · ${run.timerSec}s · ${run.players.length} cats`,
        progressLabel: 'LOBBY',
      };
    }
    if (run.phase === 'turn-blind') {
      return {
        title: activePlayer ? `${activePlayer.name}'s Turn` : 'Blind Round',
        subtitle: 'Answers hidden until every cat locks in',
        progressLabel: `Q${run.questionIndex + 1}/${run.questions.length}`,
      };
    }
    if (run.phase === 'reveal') {
      return {
        title: `Answer: ${activeQuestion?.correctAnswer ?? ''}`,
        subtitle: activeQuestion?.lessonTitle ?? 'Reveal',
        progressLabel: 'REVEAL',
      };
    }
    if (run.phase === 'leaderboard') {
      const top = run.summaryRows[0];
      return {
        title: top ? `Leader: ${top.name}` : 'Standings',
        subtitle: top ? `${top.score} pts · ${top.accuracyPct}% acc` : '',
        progressLabel: `Q${run.questionIndex + 1}/${run.questions.length}`,
      };
    }
    return {
      title: 'Block Complete',
      subtitle: run.reward ? `+${run.reward.totalCoins} coins · +${run.reward.totalXp} XP` : 'Finished',
      progressLabel: 'DONE',
    };
  }, [run, activePlayer, activeQuestion]);

  const timerRatio = run.timerSec > 0 ? Math.max(0, Math.min(1, run.turnRemainingSec / run.timerSec)) : 0;

  return (
    <MotionConfig reducedMotion="user">
      <div
        data-testid="meowthon-fullscreen-shell"
        className="fixed inset-0 z-50 flex flex-col bg-[var(--stage-backdrop)] text-[var(--text-primary)] overflow-hidden"
      >
        {/* Compact Roblox-pill HUD (strictly zero backdrop-blur) */}
        <header
          data-testid="active-mode-topbar"
          className="shrink-0 z-20 flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2 bg-[var(--surface-card)] border-b border-[var(--border-hairline)]"
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={handleExit}
              className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-sunken)] hover:bg-[var(--surface-elevated)] text-xs font-extrabold"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back
            </button>
            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                onBackToGames();
              }}
              className="hidden sm:inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-full border border-[var(--border-hairline)] text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Games
            </button>
            <span className="text-sm font-black tracking-tight truncate px-1">Meowthon</span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto max-w-full">
            <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 tabular-nums px-2.5 py-1 rounded-full bg-[var(--surface-sunken)] border border-[var(--border-hairline)] text-xs font-black">
              <Users className="w-3.5 h-3.5 text-emerald-600" />
              {run.players.length}
            </span>
            {run.phase === 'turn-blind' && (
              <span
                className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 tabular-nums px-2.5 py-1 rounded-full border text-xs font-black ${
                  timerRatio <= 0.35
                    ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-200'
                    : 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                {Math.ceil(run.turnRemainingSec)}s
              </span>
            )}
            <button
              type="button"
              onClick={handleCopyCode}
              title={roomAdapter.getShareLabel()}
              className="hidden md:inline-flex items-center gap-1 whitespace-nowrap shrink-0 tabular-nums px-2.5 py-1 rounded-full bg-[var(--surface-sunken)] border border-[var(--border-hairline)] text-xs font-extrabold text-[var(--text-secondary)]"
            >
              {codeCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {run.roomCode}
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setLocalSoundEnabled((v) => !v)}
              aria-label={localSoundEnabled ? 'Mute' : 'Sound'}
              className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-sunken)] text-[var(--text-secondary)]"
            >
              {localSoundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              type="button"
              data-testid="meowthon-split-toggle"
              onClick={() => setLayoutMode((m) => (m === 'split' ? 'immersion' : 'split'))}
              aria-pressed={layoutMode === 'split'}
              className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-full border text-xs font-extrabold ${
                layoutMode === 'split'
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : 'border-[var(--border-hairline)] bg-[var(--surface-sunken)]'
              }`}
            >
              <Columns2 className="w-3.5 h-3.5" />
              {layoutMode === 'split' ? 'Room' : 'Split'}
            </button>
            <button
              type="button"
              data-testid="active-mode-exit-btn"
              onClick={handleExit}
              className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-sunken)] hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-extrabold"
            >
              <X className="w-3.5 h-3.5" />
              Exit
            </button>
          </div>
        </header>

        {/* Single Persistent 3D Room Stage across Immersion & Split */}
        <div
          className={`flex-1 min-h-0 relative grid ${
            layoutMode === 'split' ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1'
          }`}
        >
          <div
            className={`relative min-h-0 ${
              layoutMode === 'split' ? 'lg:col-span-8 h-[46vh] lg:h-full' : 'h-full w-full'
            }`}
          >
            <MeowthonRoomStage
              phase={run.phase}
              roomCode={run.roomCode}
              boardTitle={boardMeta.title}
              boardSubtitle={boardMeta.subtitle}
              questionProgressLabel={boardMeta.progressLabel}
              players={publicView.players}
              activePlayerId={publicView.activePlayerId}
              equippedOutfits={equippedOutfits}
              reactionNonce={run.lastReactionNonce}
              reactionMap={run.lastReactionMap}
              reducedMotion={progress.reducedMotion}
              staticSceneMode={progress.staticSceneMode}
            />

            {/* Floating Bottom Action Dock */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 p-2.5 sm:p-4 flex justify-center">
              <AnimatePresence mode="wait">
                {run.phase === 'lobby' && (
                  <m.div
                    key="mw-lobby"
                    {...QUIET_BOTTOM_SHEET_PRESET}
                    className="pointer-events-auto w-full max-w-2xl rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] shadow-xl p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h1 className="text-lg font-black tracking-tight">Meowthon Lobby</h1>
                        <p className="text-xs text-[var(--text-muted)]">
                          Blind answers → simultaneous Reveal → coins with co-op bonus.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setLessonPickerOpen((v) => !v)}
                        className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-3 py-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-sunken)] text-xs font-extrabold"
                      >
                        <Search className="w-3.5 h-3.5" />
                        Lessons ({run.selectedLessonIds.length})
                      </button>
                    </div>

                    {/* Compact Controls Row */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      <div className="rounded-xl bg-[var(--surface-sunken)] border border-[var(--border-hairline)] p-2 space-y-1">
                        <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">
                          Players
                        </div>
                        <div className="flex gap-1">
                          {[2, 3, 4].map((cnt) => (
                            <button
                              key={cnt}
                              type="button"
                              onClick={() =>
                                setRun((prev) => ({
                                  ...prev,
                                  players: createMeowthonPlayers(
                                    cnt,
                                    progress.activeCatPersona ?? 'classic'
                                  ),
                                }))
                              }
                              className={`flex-1 py-1 rounded-lg font-black tabular-nums ${
                                run.players.length === cnt
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-[var(--surface-card)] border border-[var(--border-hairline)]'
                              }`}
                            >
                              {cnt}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-xl bg-[var(--surface-sunken)] border border-[var(--border-hairline)] p-2 space-y-1">
                        <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">
                          Level
                        </div>
                        <select
                          aria-label="Level preset"
                          value={run.levelPreset}
                          onChange={(e) => handleSelectLevelPreset(e.target.value as 'ALL' | CefrLevel)}
                          className="w-full py-1 px-1.5 rounded-lg bg-[var(--surface-card)] border border-[var(--border-hairline)] font-black text-xs"
                        >
                          {MEOWTHON_LEVEL_PRESETS.map((lvl) => (
                            <option key={lvl} value={lvl}>
                              {lvl === 'ALL' ? 'All' : lvl}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="rounded-xl bg-[var(--surface-sunken)] border border-[var(--border-hairline)] p-2 space-y-1">
                        <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">
                          Timer
                        </div>
                        <div className="flex gap-1">
                          {MEOWTHON_TIMER_OPTIONS.map((sec: MeowthonTimerSec) => (
                            <button
                              key={sec}
                              type="button"
                              onClick={() => setRun((prev) => ({ ...prev, timerSec: sec, turnRemainingSec: sec }))}
                              className={`flex-1 py-1 rounded-lg font-black tabular-nums ${
                                run.timerSec === sec
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-[var(--surface-card)] border border-[var(--border-hairline)]'
                              }`}
                            >
                              {sec}s
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-xl bg-[var(--surface-sunken)] border border-[var(--border-hairline)] p-2 space-y-1">
                        <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">
                          Length
                        </div>
                        <div className="flex gap-1">
                          {MEOWTHON_BLOCK_LENGTH_OPTIONS.map((len: MeowthonBlockLength) => (
                            <button
                              key={len}
                              type="button"
                              onClick={() => setRun((prev) => ({ ...prev, blockLength: len }))}
                              className={`flex-1 py-1 rounded-lg font-black tabular-nums ${
                                run.blockLength === len
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-[var(--surface-card)] border border-[var(--border-hairline)]'
                              }`}
                            >
                              {len}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Collapsible Lesson Multi-Select */}
                    <AnimatePresence>
                      {lessonPickerOpen && (
                        <m.div
                          key="mw-lesson-picker"
                          {...QUIET_PANEL_PRESET}
                          className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-sunken)] p-2.5 space-y-2 max-h-44 overflow-y-auto"
                        >
                          <input
                            type="text"
                            value={lessonQuery}
                            onChange={(e) => setLessonQuery(e.target.value)}
                            placeholder="Filter lessons..."
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] text-xs font-medium"
                          />
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            {filteredSummaries.map((s) => {
                              const checked = run.selectedLessonIds.includes(s.id);
                              return (
                                <button
                                  key={s.id}
                                  type="button"
                                  onClick={() => handleToggleLesson(s.id)}
                                  className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-left text-[11px] font-bold ${
                                    checked
                                      ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200'
                                      : 'border-[var(--border-hairline)] bg-[var(--surface-card)]'
                                  }`}
                                >
                                  <span className="truncate">{s.title}</span>
                                  <span className="shrink-0 tabular-nums text-[10px] opacity-75">
                                    {s.estimatedLevel}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </m.div>
                      )}
                    </AnimatePresence>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span className="text-[11px] font-bold text-[var(--text-muted)]">
                        {roomAdapter.getShareLabel()}
                      </span>
                      <button
                        type="button"
                        data-testid="meowthon-start-btn"
                        onClick={() => void handleLaunchBlock(undefined, 0)}
                        className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 px-5 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-black shadow-sm"
                      >
                        <Play className="w-4 h-4" />
                        Start
                      </button>
                    </div>
                  </m.div>
                )}

                {run.phase === 'loading' && (
                  <m.div
                    key="mw-loading"
                    {...QUIET_BOTTOM_SHEET_PRESET}
                    className="pointer-events-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-6 py-4 inline-flex items-center gap-2 text-sm font-extrabold shadow-xl"
                  >
                    <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                    Loading lessons...
                  </m.div>
                )}

                {run.phase === 'error' && (
                  <m.div
                    key="mw-error"
                    {...QUIET_BOTTOM_SHEET_PRESET}
                    className="pointer-events-auto max-w-md rounded-2xl border border-rose-300 bg-[var(--surface-card)] p-4 space-y-2 text-center shadow-xl"
                  >
                    <p className="text-sm font-extrabold text-rose-700 dark:text-rose-300">
                      {run.errorMessage ?? 'Could not start block.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setRun((prev) => ({ ...prev, phase: 'lobby' }))}
                      className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-emerald-600 text-white text-xs font-black"
                    >
                      Back
                    </button>
                  </m.div>
                )}

                {run.phase === 'turn-blind' && activeQuestion && activePlayer && (
                  <m.div
                    key={`mw-q-${run.questionIndex}-${activePlayer.id}`}
                    {...QUIET_BOTTOM_SHEET_PRESET}
                    className="pointer-events-auto w-full max-w-2xl rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] shadow-xl p-3.5 sm:p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-sunken)] text-xs font-black">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: activePlayer.accentHex }}
                        />
                        {activePlayer.name} · Hidden Pick
                      </span>
                      <span className="text-xs font-bold text-[var(--text-muted)] tabular-nums">
                        Q{run.questionIndex + 1}/{run.questions.length} · {run.turnRemainingSec.toFixed(1)}s
                      </span>
                    </div>

                    <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-100 ${
                          timerRatio <= 0.35 ? 'bg-rose-500' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.round(timerRatio * 100)}%` }}
                      />
                    </div>

                    <p className="text-xs sm:text-sm font-extrabold leading-snug">
                      {activeQuestion.prompt}
                    </p>
                    {activeQuestion.displaySentence && (
                      <p className="text-xs font-semibold text-[var(--text-secondary)] rounded-lg bg-[var(--surface-sunken)] border border-[var(--border-hairline)] px-2.5 py-1.5">
                        {activeQuestion.displaySentence}
                      </p>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      {publicView.options.map((opt, idx) => (
                        <button
                          key={`${activeQuestion.id}-${idx}-${opt}`}
                          type="button"
                          data-testid={`meowthon-option-${idx}`}
                          onClick={() => handleSelectOption(opt)}
                          className="flex items-center gap-2 text-left px-3 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-sunken)] hover:border-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors"
                        >
                          <span className="w-5 h-5 rounded-md bg-[var(--surface-card)] border border-[var(--border-hairline)] text-[10px] font-black inline-flex items-center justify-center shrink-0 tabular-nums">
                            {idx + 1}
                          </span>
                          <span className="text-xs sm:text-sm font-extrabold truncate">{opt}</span>
                        </button>
                      ))}
                    </div>
                  </m.div>
                )}

                {run.phase === 'reveal' && activeQuestion && (
                  <m.div
                    key={`mw-reveal-${run.questionIndex}`}
                    {...QUIET_BOTTOM_SHEET_PRESET}
                    className="pointer-events-auto w-full max-w-2xl rounded-2xl border border-emerald-300 dark:border-emerald-800 bg-[var(--surface-card)] shadow-xl p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-xs font-black text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="w-4 h-4" />
                        Reveal · {activeQuestion.correctAnswer}
                      </span>
                      <button
                        type="button"
                        onClick={() => onSpeak(activeQuestion.spokenSentence)}
                        aria-label="Speak"
                        className="w-7 h-7 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-sunken)] inline-flex items-center justify-center"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {progress.showRussian && activeQuestion.ruExplanation
                        ? activeQuestion.ruExplanation
                        : activeQuestion.explanation}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {run.lastReveal.map((entry) => (
                        <div
                          key={entry.playerId}
                          className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 text-xs ${
                            entry.isCorrect
                              ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40'
                              : 'border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-black truncate">{entry.playerName}</div>
                            <div className="text-[11px] opacity-80 truncate">
                              {entry.timedOut ? 'Time out' : entry.selectedOption ?? '—'}
                            </div>
                          </div>
                          <span className="font-black tabular-nums shrink-0">
                            +{entry.pointsGained}
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        data-testid="meowthon-to-leaderboard-btn"
                        onClick={() => setRun((prev) => proceedFromReveal(prev))}
                        className="px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black"
                      >
                        Scores
                      </button>
                    </div>
                  </m.div>
                )}

                {run.phase === 'leaderboard' && (
                  <m.div
                    key={`mw-lb-${run.questionIndex}`}
                    {...QUIET_BOTTOM_SHEET_PRESET}
                    className="pointer-events-auto w-full max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] shadow-xl p-4 space-y-3"
                  >
                    <div className="flex items-center gap-1.5 text-sm font-black">
                      <Trophy className="w-4 h-4 text-amber-500" />
                      Standings
                    </div>
                    <div className="space-y-1.5">
                      {run.summaryRows.map((row) => (
                        <div
                          key={row.id}
                          className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-sunken)] px-3 py-2 flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="font-black">
                            #{row.rank} {row.name}
                          </span>
                          <span className="tabular-nums font-extrabold text-emerald-700 dark:text-emerald-300">
                            {row.score} pts · {row.accuracyPct}%
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        data-testid="meowthon-next-step-btn"
                        onClick={() => setRun((prev) => proceedFromLeaderboard(prev))}
                        className="px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black"
                      >
                        Next
                      </button>
                    </div>
                  </m.div>
                )}

                {run.phase === 'summary' && run.reward && (
                  <m.div
                    key="mw-summary"
                    {...QUIET_BOTTOM_SHEET_PRESET}
                    className="pointer-events-auto w-full max-w-xl rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] shadow-xl p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-lg font-black flex items-center gap-1.5">
                        <Trophy className="w-5 h-5 text-amber-500" />
                        Block Summary
                      </h2>
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 tabular-nums px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-xs font-black text-amber-800 dark:text-amber-200">
                          <Coins className="w-3.5 h-3.5" />+{run.reward.totalCoins}
                        </span>
                        <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 tabular-nums px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs font-black text-emerald-800 dark:text-emerald-200">
                          <Sparkles className="w-3.5 h-3.5" />+{run.reward.totalXp} XP
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      {run.summaryRows.map((row) => (
                        <div
                          key={row.id}
                          className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-sunken)] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <span className="font-black">
                            #{row.rank} {row.name}
                          </span>
                          <span className="tabular-nums text-[var(--text-secondary)] font-bold">
                            {row.score} pts · {row.accuracyPct}% · {row.avgSpeedSec}s · streak{' '}
                            {row.bestStreak}
                          </span>
                        </div>
                      ))}
                    </div>

                    <p className="text-[11px] font-medium text-[var(--text-muted)]">
                      Includes +{run.reward.coopBonusCoins} co-op coins bonus for playing together.
                    </p>

                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setRun((prev) => ({ ...prev, phase: 'lobby' }))}
                        className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-sunken)] text-xs font-black"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Lobby
                      </button>
                      <button
                        type="button"
                        data-testid="meowthon-next-lesson-btn"
                        onClick={handleNextLesson}
                        className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black"
                      >
                        Next Lesson
                      </button>
                    </div>
                  </m.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Optional Zero-WebGL Split Ledger Panel */}
          {layoutMode === 'split' && (
            <aside className="lg:col-span-4 min-h-0 h-[46vh] lg:h-full overflow-y-auto bg-[var(--surface-card)] border-t lg:border-t-0 lg:border-l border-[var(--border-hairline)] p-4 space-y-3">
              <div className="text-sm font-black">Room Players</div>
              <div className="space-y-2">
                {publicView.players.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-sunken)] p-3 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: p.accentHex }}
                      />
                      <span className="font-black truncate">{p.name}</span>
                    </div>
                    <span className="tabular-nums font-bold text-[var(--text-secondary)]">
                      {run.phase === 'turn-blind'
                        ? p.answered
                          ? 'Locked'
                          : 'Waiting'
                        : `${p.score} pts`}
                    </span>
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-sunken)] p-3 text-[11px] text-[var(--text-muted)] space-y-1">
                <div className="font-black text-[var(--text-primary)]">
                  Queue ({run.selectedLessonIds.length} lessons)
                </div>
                <div>Room code: {run.roomCode}</div>
                <div>Timer: {run.timerSec}s · Block: {run.blockLength} questions</div>
              </div>
            </aside>
          )}
        </div>
      </div>
    </MotionConfig>
  );
};
